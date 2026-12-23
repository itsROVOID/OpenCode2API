import type { Protocol } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import { isV1Upstream } from "../protocol/lanes.js";
import { buildUpstreamRequest } from "../protocol/upstream-request.js";
import { prepareAnonymousBody } from "../protocol/tools.js";
import { V1_BASE } from "../config/defaults.js";
import type { Logger } from "../telemetry/logger.js";
import type { Metrics } from "../telemetry/metrics.js";
import type { UpstreamAttemptRecord } from "../types/inference.js";
import { keyDisplayId } from "../config/secrets.js";
import { buildEdgeFetchInit } from "../unlimited/lane.js";
import { parseRateLimitDelayMs } from "../unlimited/index.js";
import { sendHttpsWithOpenCodeCiphers } from "./node-https.js";
import {
  isDirectRoute,
  type ProxyPool,
  type ProxyRoute,
} from "./proxy-pool.js";
import {
  type UpstreamResponse,
} from "./upstream-client.js";

// AttemptOutcome is the result of one upstream attempt.
export interface AttemptOutcome {
  response: UpstreamResponse | undefined;
  error: Error | undefined;
  attempts: number;
  records: UpstreamAttemptRecord[];
  // alias is the tool name the v1 lane aliased, which the response restores.
  alias: string;
  // shaped reports whether the body was force streamed upstream, so the
  // gateway collapses the events back for a non-streaming client.
  shaped: boolean;
  // upstreamProtocol records the actual wire protocol the winning lane spoke,
  // which can differ from route.protocol when a candidate is reshaped.
  upstreamProtocol?: Protocol | undefined;
}

// buildProxyUnavailableResponse is the fail-closed response when egress through
// a proxy is required but no working route exists. It never falls back to the
// host's own egress address.
export function buildProxyUnavailableResponse(reason: string): UpstreamResponse {
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      error: {
        message: reason,
        type: "proxy_unavailable",
      },
    }),
  );
  return {
    status: 503,
    headers: new Headers({ "Content-Type": "application/json" }),
    stream: {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        yield bytes;
      },
    },
  };
}

// unavailableProxyOutcome returns a fail-closed outcome when the proxy pool is
// required to carry egress but holds no route.
export function unavailableProxyOutcome(
  pool: ProxyPool,
): AttemptOutcome | undefined {
  const reason = pool.unavailableReason();
  if (reason === undefined) {
    return undefined;
  }
  return {
    response: buildProxyUnavailableResponse(reason),
    error: undefined,
    attempts: 0,
    records: [],
    alias: "",
    shaped: false,
  };
}

// AttemptPools are the key pools of the two tiers.
export interface AttemptPools {
  zen: KeyPoolLike;
  go: KeyPoolLike;
}

// KeyPoolLike is the part of the key pool the runner uses.
export interface KeyPoolLike {
  isEmpty(): boolean;
  cursorFor(affinity: string): KeyCursorLike;
  markSuccess(node: KeyNodeLike): void;
  markCooldown(node: KeyNodeLike, delayMs: number, now?: number): void;
  markFailure(
    node: KeyNodeLike,
    status: number,
    retryAfter: number,
    cooldownSeconds: number,
  ): void;
}

// KeyNodeLike is the part of a key node the runner uses.
export interface KeyNodeLike {
  key: string;
  failures: number;
  cooldownUntil: number;
}

// KeyCursorLike is the part of a key cursor the runner uses.
export interface KeyCursorLike {
  next(): KeyNodeLike | undefined;
}

// The upstream base URLs of the two tiers and the anonymous lane.
export interface UpstreamLanes {
  zen: string;
  go: string;
  anonymous: string;
}

const EMPTY_STREAM: AsyncIterable<Uint8Array> = {
  async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
    // empty
  },
};

function bodyStreamOf(body: ReadableStream<Uint8Array> | null): AsyncIterable<Uint8Array> {
  return body === null ? EMPTY_STREAM : (body as unknown as AsyncIterable<Uint8Array>);
}

// sendRequest performs one upstream request and returns the response.
export async function sendRequest(
  baseURL: string,
  protocol: Protocol,
  body: string,
  ids: RequestIDs,
  key: string,
  timeoutSeconds: number,
  edge = "",
  proxy?: ProxyRoute,
): Promise<UpstreamResponse> {
  const request = buildUpstreamRequest(baseURL, protocol, body, ids, key);
  const controller = new AbortController();
  const timer = setTimeout(
    () => {
      controller.abort();
    },
    timeoutSeconds * 1000,
  );
  try {
    // The OpenCode free-tier gate fingerprints the TLS cipher list. Node's
    // global fetch cannot set per-request ciphers, so use node:https with the
    // official CLI list. A patched global fetch (tests, custom transports) is
    // still honoured as-is for direct calls, but a configured proxy route is
    // fail-closed and must never silently fall back to the host's egress IP.
    const proxyActive = proxy !== undefined && !isDirectRoute(proxy);
    if (proxyActive && !request.url.startsWith("https://")) {
      throw new Error("proxy egress requires an https upstream URL");
    }
    if (
      request.url.startsWith("https://") &&
      (globalThis.fetch === NATIVE_FETCH || proxyActive)
    ) {
      return await sendHttpsWithOpenCodeCiphers(
        request.url,
        request.headers,
        request.body,
        controller.signal,
        edge,
        undefined,
        proxy,
      );
    }
    const init = buildEdgeFetchInit(
      {
        method: "POST",
        headers: request.headers,
        body: request.body,
        signal: controller.signal,
      },
      edge,
    );
    const response = await fetch(request.url, init);
    return {
      status: response.status,
      headers: response.headers,
      stream: bodyStreamOf(response.body),
    };
  } finally {
    clearTimeout(timer);
  }
}

const NATIVE_FETCH = globalThis.fetch;

// shapeBody applies the upstream gate's request shaping to a body. The v1 lane
// needs a read tool and the v2 lane the core tools.
export function shapeBody(
  body: string,
  protocol: Protocol,
  baseURL: string,
): { body: string; alias: string; shaped: boolean } {
  return prepareAnonymousBody(body, protocol, isV1Upstream(baseURL));
}

// anonymousUpstreams lists the lanes the anonymous phase tries, in order. The
// v2 /inference lane comes first, followed by the v1 /zen lane.
export function anonymousUpstreams(lanes: UpstreamLanes): string[] {
  const v1 = V1_BASE.replace(/\/+$/, "");
  const primary = lanes.anonymous.replace(/\/+$/, "");
  if (primary === "" || primary.toLowerCase() === v1.toLowerCase()) {
    return [v1];
  }
  return [primary, v1];
}

// outcomeFor classifies the result of one attempt.
export function outcomeFor(status: number, error: Error | undefined): string {
  if (error !== undefined) {
    return "transport_error";
  }
  if (status >= 200 && status < 300) {
    return "success";
  }
  if (status === 401 || status === 403) {
    return "rejected";
  }
  if (status === 429) {
    return "quota_or_rate_limit";
  }
  if (status >= 500) {
    return "upstream_error";
  }
  return "request_error";
}

// parseRetryAfterHeader reads rate-limit delay headers and optional body text.
export function parseRetryAfterHeader(
  headers: Headers | undefined,
  bodyText = "",
): number {
  return parseRateLimitDelayMs(headers, bodyText);
}

// keyDisplayOf returns the display id of a key.
export function keyDisplayOf(key: string): string {
  return keyDisplayId(key);
}

// buildAttemptRecord builds and records one UpstreamAttemptRecord.
export function buildAttemptRecord(
  metrics: Metrics,
  params: {
    requestID: string;
    model: string;
    tier: "zen" | "go";
    attempt: number;
    keyID: string;
    channel: "key" | "anonymous";
    anonymous: boolean;
    proxyNode?: string;
    status: number;
    durationMs: number;
    error: Error | undefined;
  },
): UpstreamAttemptRecord {
  const success =
    params.error === undefined && params.status >= 200 && params.status < 300;
  const record: UpstreamAttemptRecord = {
    time: new Date().toISOString(),
    request_id: params.requestID,
    model: params.model,
    tier: params.tier,
    attempt: params.attempt,
    key_id: params.keyID,
    channel: params.channel,
    anonymous: params.anonymous,
    proxy_node: params.proxyNode ?? "",
    status: params.status,
    duration_ms: params.durationMs,
    success,
    outcome: success ? "success" : outcomeFor(params.status, params.error),
  };
  metrics.recordAttempt({ ...record });
  return record;
}

export type { Logger, Metrics, UpstreamAttemptRecord };
