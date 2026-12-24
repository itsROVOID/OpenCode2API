import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import type { Metrics } from "../telemetry/metrics.js";
import type { Logger } from "../telemetry/logger.js";
import type { UpstreamAttemptRecord } from "../types/inference.js";
import {
  CandidateCircuitBreaker,
  MAX_BOUNDED_WAIT_MS,
  MAX_COOLDOWN_MS,
  MAX_HOP_TRIES,
  UnlimitedGuard,
  computeJitteredWaitMs,
  isQuotaWall,
  parseRateLimitDelayMs,
  peekErrorBody,
  type BreakerFailureSnapshot,
} from "../unlimited/index.js";
import { ANONYMOUS_CREDENTIAL, type UpstreamResponse } from "./upstream-client.js";
import { isDirectRoute, type ProxyPool, type ProxyRoute } from "./proxy-pool.js";
import {
  anonymousUpstreams,
  buildAttemptRecord,
  sendRequest,
  shapeBody,
  unavailableProxyOutcome,
  type AttemptOutcome,
  type UpstreamLanes,
} from "./attempt-helpers.js";

// Every candidate is an OpenCode lane: the Kono gateway fallback was removed
// from the chain, so a request no longer falls back to a second provider.
type AnonCandidate = { kind: "opencode"; id: string; baseURL: string };

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function buildCooldownResponse(
  retryAfterSec: number,
  failure?: BreakerFailureSnapshot,
): UpstreamResponse {
  // Replay the upstream quota body when the breaker cached one. A synthetic
  // "cooldown active" message hides whether the upstream free quota, an API
  // key, or a network fault caused the failure and makes recovery opaque.
  const isQuotaBody =
    /FreeUsageLimitError|GoUsageLimitError|rate_limit_error/i.test(failure?.body ?? "");
  if (
    failure !== undefined &&
    failure.body.trim() !== "" &&
    (failure.status === 429 || isQuotaBody)
  ) {
    const bytes = new TextEncoder().encode(failure.body);
    const trimmed = failure.body.trimStart();
    const contentType =
      trimmed.startsWith("{") || trimmed.startsWith("[")
        ? "application/json"
        : "text/plain; charset=utf-8";
    return {
      status: 429,
      headers: new Headers({
        "Content-Type": contentType,
        "Retry-After": String(retryAfterSec),
      }),
      stream: {
        async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
          yield bytes;
        },
      },
    };
  }
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      error: {
        message: "Upstream rate limit cooldown active. Retry later.",
        type: "rate_limit_error",
      },
    }),
  );
  return {
    status: 429,
    headers: new Headers({
      "Content-Type": "application/json",
      "Retry-After": String(retryAfterSec),
    }),
    stream: {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        yield bytes;
      },
    },
  };
}

// attemptOpenCodeAnonymous performs one anonymous attempt against an OpenCode lane.
export async function attemptOpenCodeAnonymous(
  metrics: Metrics,
  timeoutSeconds: number,
  baseURL: string,
  protocol: Protocol,
  body: string,
  ids: RequestIDs,
  requestID: string,
  model: string,
  edge: string,
  proxy?: ProxyRoute,
): Promise<AttemptOutcome> {
  const shaped = shapeBody(body, protocol, baseURL);
  const started = Date.now();
  let response: UpstreamResponse | undefined;
  let error: Error | undefined;
  try {
    response = await sendRequest(
      baseURL,
      protocol,
      shaped.shaped ? shaped.body : body,
      ids,
      ANONYMOUS_CREDENTIAL,
      timeoutSeconds,
      edge,
      proxy,
    );
  } catch (caught) {
    error = caught instanceof Error ? caught : new Error(String(caught));
  }
  const durationMs = Date.now() - started;
  const status = response?.status ?? 0;
  const record = buildAttemptRecord(metrics, {
    requestID,
    model,
    tier: "zen",
    attempt: 1,
    keyID: "anonymous",
    channel: "anonymous",
    anonymous: true,
    proxyNode: proxy?.label ?? edge,
    status,
    durationMs,
    error,
  });
  return {
    response,
    error,
    attempts: 1,
    records: [record],
    alias: shaped.alias,
    shaped: shaped.shaped,
  };
}

export type AnonymousAttempt = typeof attemptOpenCodeAnonymous;

const DEFAULT_PROXY_QUOTA_COOLDOWN_MS = 60_000;
const DEFAULT_PROXY_TRANSPORT_COOLDOWN_MS = 30_000;

// runAnonymousLane walks ordered OpenCode anonymous candidates across any
// protocol with circuit-breaker ordering and guard edge rotation.
export async function runAnonymousLane(params: {
  guard: UnlimitedGuard;
  breaker: CandidateCircuitBreaker;
  upstream: UpstreamLanes;
  metrics: Metrics;
  logger?: Logger | undefined;
  timeoutSeconds: number;
  protocol: Protocol;
  body: string;
  ids: RequestIDs;
  requestID: string;
  model: string;
  proxies: ProxyPool;
  attempt?: AnonymousAttempt | undefined;
}): Promise<AttemptOutcome> {
  const records: UpstreamAttemptRecord[] = [];
  const unavailable = unavailableProxyOutcome(params.proxies);
  if (unavailable !== undefined) {
    return unavailable;
  }
  const attempt = params.attempt ?? attemptOpenCodeAnonymous;
  if (
    params.proxies.usableCount() === 0 &&
    !params.proxies.allowsDirect()
  ) {
    const cooldownMs = params.proxies.earliestCooldownRemainingMs();
    if (cooldownMs > 0) {
      return {
        response: buildCooldownResponse(
          Math.max(1, Math.ceil(cooldownMs / 1000)),
        ),
        error: undefined,
        attempts: 0,
        records: [],
        alias: "",
        shaped: false,
      };
    }
  }
  const rawCandidates: AnonCandidate[] = anonymousUpstreams(
    params.upstream,
  ).map((baseURL) => ({
    kind: "opencode" as const,
    id: `opencode:${baseURL}|${params.model}`,
    baseURL,
  }));

  let ready = rawCandidates.filter((c) => !params.breaker.isCooling(c.id));
  if (ready.length === 0) {
    const earliest = params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id);
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      const retryAfterSec = Math.max(1, Math.ceil(earliest / 1000));
      const cooling = [...rawCandidates].sort(
        (a, b) => params.breaker.remainingMs(a.id) - params.breaker.remainingMs(b.id),
      )[0];
      const failure =
        cooling !== undefined ? params.breaker.failureSnapshot(cooling.id) : undefined;
      params.logger?.warn("anonymous lane cooldown active", "upstream", {
        event: "anonymous_lane_cooldown",
        request_id: params.requestID,
        model: params.model,
        retry_after_s: retryAfterSec,
        candidates: rawCandidates.length,
        upstream_status: failure?.status ?? 0,
        upstream_kind: failure?.body
          ? (/FreeUsageLimitError|GoUsageLimitError|rate_limit_error/.exec(failure.body)?.[0] ?? "unknown")
          : "unknown",
      });
      return {
        response: buildCooldownResponse(retryAfterSec, failure),
        error: undefined,
        attempts: 0,
        records: [],
        alias: "",
        shaped: false,
      };
    }
    if (earliest > 0) {
      const waitMs = computeJitteredWaitMs(earliest);
      if (waitMs > 0) await sleep(waitMs);
    }
    ready = rawCandidates.filter((c) => !params.breaker.isCooling(c.id));
    if (ready.length === 0 && rawCandidates.length > 0) {
      const probe = params.breaker.order(rawCandidates, (c) => c.id)[0];
      if (probe !== undefined) ready = [probe];
    }
  }

  const attemptList = ready.slice(0, MAX_HOP_TRIES);
  const maxHops = attemptList.length > 0 ? MAX_HOP_TRIES - 1 : 0;
  let attempts = 0;
  let nonQuotaRotations = 0;
  const failedCandidates = new Set<string>();

  const guarded = await params.guard.executeWithGuard(async (lane, hopAttempt) => {
    const activeIDs = hopAttempt === 1 ? params.ids : lane.ids;
    const candidate =
      attemptList.length > 0
        ? attemptList[(hopAttempt - 1) % attemptList.length]
        : undefined;
    if (candidate === undefined) {
      return {
        status: 502,
        bodyPreview: "",
        value: {
          response: undefined,
          error: new Error("no anonymous lanes"),
          attempts: 0,
          records: [],
          alias: "",
          shaped: false,
        },
      };
    }
    const route = params.proxies.next();
    const result = await attempt(
      params.metrics,
      params.timeoutSeconds,
      candidate.baseURL,
      params.protocol,
      params.body,
      activeIDs,
      params.requestID,
      params.model,
      lane.edge,
      route,
    );
    attempts += result.attempts;
    records.push(...result.records);

    if (result.response !== undefined && result.response.status < 300) {
      params.breaker.recordSuccess(candidate.id, result.response.headers);
      return { status: result.response.status, bodyPreview: "", value: result };
    }

    const peeked =
      result.response !== undefined ? await peekErrorBody(result.response.stream) : undefined;
    const errorBody = peeked?.text ?? "";
    const updatedResult =
      result.response !== undefined && peeked !== undefined
        ? { ...result, response: { ...result.response, stream: peeked.stream } }
        : result;
    const status = updatedResult.response?.status ?? 0;
    const quotaHit = isQuotaWall(status, errorBody);
    const proxyRoute = route !== undefined && !isDirectRoute(route) ? route : undefined;
    const shouldCooldown =
      quotaHit ||
      status === 401 ||
      status === 403 ||
      status === 404 ||
      status >= 500 ||
      status === 0;
    let recordedCooldownMs = 0;
    const proxyQuotaFailure = quotaHit && proxyRoute !== undefined;
    const proxyTransportFailure = !quotaHit && status === 0 && proxyRoute !== undefined;
    const proxyScopedFailure = proxyQuotaFailure || proxyTransportFailure;
    if (
      shouldCooldown &&
      (proxyScopedFailure || !failedCandidates.has(candidate.id))
    ) {
      if (proxyQuotaFailure) {
        // Free-proxy quota walls are keyed to the proxy's egress IP, not to the
        // shared anonymous candidate. Cool only this route so rotation can move
        // on to another working proxy instead of stalling the whole lane.
        const requestedMs = parseRateLimitDelayMs(
          updatedResult.response?.headers,
          errorBody,
        );
        recordedCooldownMs = Math.min(
          Math.max(requestedMs || DEFAULT_PROXY_QUOTA_COOLDOWN_MS, 1_000),
          MAX_COOLDOWN_MS,
        );
        params.proxies.markQuotaBurned(proxyRoute, recordedCooldownMs);
      } else if (proxyTransportFailure) {
        // Proxy connect timeouts, resets, and tunnel failures belong to the
        // proxy route rather than the shared upstream candidate.
        recordedCooldownMs = DEFAULT_PROXY_TRANSPORT_COOLDOWN_MS;
        params.proxies.markQuotaBurned(proxyRoute, recordedCooldownMs);
      } else {
        failedCandidates.add(candidate.id);
        params.breaker.recordFailure(candidate.id, status, updatedResult.response?.headers, errorBody);
        recordedCooldownMs = params.breaker.remainingMs(candidate.id);
      }
    }
    params.logger?.warn("anonymous upstream attempt failed", "upstream", {
      event: "anonymous_attempt_failed",
      request_id: params.requestID,
      attempt: hopAttempt,
      model: params.model,
      candidate: candidate.baseURL,
      edge: lane.edge,
      proxy: route?.label ?? "",
      status,
      quota_wall: quotaHit,
      retry_after_ms: parseRateLimitDelayMs(
        updatedResult.response?.headers,
        errorBody,
      ),
      cooldown_ms: recordedCooldownMs,
      error: updatedResult.error?.message,
      body_preview: errorBody.replace(/\s+/g, " ").slice(0, 300),
    });
    if (proxyScopedFailure) {
      const exhausted =
        params.proxies.usableCount() === 0 && !params.proxies.allowsDirect();
      if (exhausted) {
        // End the guard loop without signalling another hop: every available
        // proxy has been cooled for this request.
        return {
          status: 503,
          bodyPreview: "",
          value: updatedResult,
        };
      }
    }
    // Only a quota wall warrants burning the current edge. Non-quota retryable
    // errors (e.g. 400 context length) may rotate through each candidate once
    // without burning pool prefixes; proxy transport failures rotate while
    // healthy proxy routes remain (bounded by maxHops).
    let rotateNonQuota = false;
    if (!quotaHit && !proxyTransportFailure && (shouldCooldown || status === 400)) {
      nonQuotaRotations += 1;
      rotateNonQuota = nonQuotaRotations < Math.max(1, attemptList.length);
    }
    const hop = quotaHit || proxyTransportFailure || rotateNonQuota;
    return {
      status: hop ? 429 : status,
      bodyPreview: hop ? (quotaHit ? errorBody || "QuotaExceeded" : errorBody) : errorBody,
      burnEdge: quotaHit,
      value: updatedResult,
    };
  }, maxHops);

  const final = guarded.value;
  let finalResponse = final.response;
  if (finalResponse !== undefined && finalResponse.status === 429 && !finalResponse.headers.has("retry-after")) {
    const retryMs = Math.max(
      params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id),
      params.proxies.earliestCooldownRemainingMs(),
    );
    if (retryMs > 0) {
      const headers = new Headers(finalResponse.headers);
      headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1000))));
      finalResponse = { ...finalResponse, headers };
    }
  }
  return {
    response: finalResponse,
    error: finalResponse !== undefined && finalResponse.status < 300 ? undefined : final.error,
    attempts,
    records,
    alias: final.alias,
    shaped: final.shaped,
    upstreamProtocol: final.upstreamProtocol ?? params.protocol,
  };
}
