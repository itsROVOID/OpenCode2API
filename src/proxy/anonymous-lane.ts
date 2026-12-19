import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import type { Metrics } from "../telemetry/metrics.js";
import type { UpstreamAttemptRecord } from "../types/inference.js";
import {
  CandidateCircuitBreaker,
  MAX_BOUNDED_WAIT_MS,
  MAX_HOP_TRIES,
  UnlimitedGuard,
  computeJitteredWaitMs,
  isQuotaWall,
  kiloFallbackChain,
  peekErrorBody,
} from "../unlimited/index.js";
import { ANONYMOUS_CREDENTIAL, type UpstreamResponse } from "./upstream-client.js";
import {
  anonymousUpstreams,
  attemptKiloAnonymous,
  buildAttemptRecord,
  sendRequest,
  shapeBody,
  type AttemptOutcome,
  type UpstreamLanes,
} from "./attempt-helpers.js";

type AnonCandidate =
  | { kind: "opencode"; id: string; baseURL: string }
  | { kind: "kilo"; id: string; kiloModel: string };

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function buildCooldownResponse(retryAfterSec: number): UpstreamResponse {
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
    proxyNode: edge,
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

// runAnonymousLane walks ordered OpenCode and Kilo anonymous candidates across
// any protocol with circuit-breaker ordering and guard edge rotation.
export async function runAnonymousLane(params: {
  guard: UnlimitedGuard;
  breaker: CandidateCircuitBreaker;
  upstream: UpstreamLanes;
  metrics: Metrics;
  timeoutSeconds: number;
  protocol: Protocol;
  body: string;
  ids: RequestIDs;
  requestID: string;
  model: string;
}): Promise<AttemptOutcome> {
  const records: UpstreamAttemptRecord[] = [];
  const rawCandidates: AnonCandidate[] = [
    ...anonymousUpstreams(params.upstream).map((baseURL) => ({
      kind: "opencode" as const,
      id: `opencode:${baseURL}|${params.model}`,
      baseURL,
    })),
    ...kiloFallbackChain(params.model).map((kiloModel) => ({
      kind: "kilo" as const,
      id: `kilo:${kiloModel}`,
      kiloModel,
    })),
  ];

  let ready = rawCandidates.filter((c) => !params.breaker.isCooling(c.id));
  if (ready.length === 0) {
    const earliest = params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id);
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      return {
        response: buildCooldownResponse(Math.max(1, Math.ceil(earliest / 1000))),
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
  const maxHops = Math.max(0, attemptList.length - 1);
  let attempts = 0;

  const guarded = await params.guard.executeWithGuard(async (lane, hopAttempt) => {
    const activeIDs = hopAttempt === 1 ? params.ids : lane.ids;
    const candidate = attemptList[hopAttempt - 1];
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
    const result =
      candidate.kind === "opencode"
        ? await attemptOpenCodeAnonymous(
            params.metrics,
            params.timeoutSeconds,
            candidate.baseURL,
            params.protocol,
            params.body,
            activeIDs,
            params.requestID,
            params.model,
            lane.edge,
          )
        : await attemptKiloAnonymous(
            params.metrics,
            params.timeoutSeconds,
            params.protocol,
            params.body,
            params.requestID,
            params.model,
            candidate.kiloModel,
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
    const shouldCooldown =
      quotaHit || status === 401 || status === 403 || status === 404 || status >= 500 || status === 0;
    const shouldRotate = shouldCooldown || status === 400;
    if (shouldCooldown) {
      params.breaker.recordFailure(candidate.id, status, updatedResult.response?.headers, errorBody);
    }
    return {
      status: shouldRotate ? 429 : status,
      bodyPreview: shouldRotate ? errorBody || "QuotaExceeded" : errorBody,
      burnEdge: candidate.kind === "opencode",
      value: updatedResult,
    };
  }, maxHops);

  const final = guarded.value;
  let finalResponse = final.response;
  if (finalResponse !== undefined && finalResponse.status === 429 && !finalResponse.headers.has("retry-after")) {
    const retryMs = params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id);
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
    upstreamProtocol: final.upstreamProtocol,
  };
}
