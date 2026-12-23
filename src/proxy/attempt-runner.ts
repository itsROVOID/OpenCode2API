import type { Protocol, Tier } from "../types/config.js";
import type { RequestIDs } from "../protocol/identity.js";
import { isNonRetryableClientResponse } from "../protocol/upstream-request.js";
import { tierBaseURL } from "../protocol/lanes.js";
import type { Logger } from "../telemetry/logger.js";
import type { Metrics } from "../telemetry/metrics.js";
import type { UpstreamAttemptRecord } from "../types/inference.js";
import { KeyPool } from "../auth/key-pool.js";
import {
  CandidateCircuitBreaker,
  DEFAULT_AAAA_POOL,
  MAX_BOUNDED_WAIT_MS,
  UnlimitedGuard,
  computeJitteredWaitMs,
  isQuotaWall,
  parseRateLimitDelayMs,
  peekErrorBody,
  shouldProactivelyCooldown,
} from "../unlimited/index.js";
import { type UpstreamResponse } from "./upstream-client.js";
import {
  buildAttemptRecord,
  keyDisplayOf,
  parseRetryAfterHeader,
  sendRequest,
  shapeBody,
  unavailableProxyOutcome,
  type AttemptOutcome,
} from "./attempt-helpers.js";
import { buildCooldownResponse, runAnonymousLane } from "./anonymous-lane.js";
import { ProxyPool } from "./proxy-pool.js";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// AttemptRunner walks the keys of a tier and returns the first successful
// response. A 401, 403, 429, or 5xx rotates to the next key with bounded cooldowns.
export class AttemptRunner {
  readonly guard = new UnlimitedGuard(DEFAULT_AAAA_POOL, "gateway");
  readonly breaker = new CandidateCircuitBreaker();

  constructor(
    private readonly pools: Record<Tier, KeyPool>,
    private readonly upstream: { zen: string; go: string; anonymous: string },
    private readonly maxAttempts: number,
    private readonly timeoutSeconds: number,
    private readonly logger: Logger,
    private readonly metrics: Metrics,
    private readonly cooldownSeconds: number = 15,
    private readonly proxies: ProxyPool = new ProxyPool([]),
  ) {}

  // runTier tries the keys of one tier until one of them succeeds.
  async runTier(
    tier: Tier,
    routeProtocol: Protocol,
    body: string,
    ids: RequestIDs,
    requestID: string,
    model: string,
  ): Promise<AttemptOutcome> {
    const pool = this.pools[tier];
    const records: UpstreamAttemptRecord[] = [];
    const unavailable = unavailableProxyOutcome(this.proxies);
    if (unavailable !== undefined) {
      return unavailable;
    }
    if (pool.isEmpty()) {
      return {
        response: undefined,
        error: new Error(`no ${tier} nodes configured`),
        attempts: 0,
        records,
        alias: "",
        shaped: false,
      };
    }
    let earliest = pool.earliestCooldownRemainingMs();
    if (earliest > 0 && earliest <= MAX_BOUNDED_WAIT_MS) {
      const waitMs = computeJitteredWaitMs(earliest);
      if (waitMs > 0) await sleep(waitMs);
      earliest = pool.earliestCooldownRemainingMs();
    }
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      return {
        response: buildCooldownResponse(Math.max(1, Math.ceil(earliest / 1000))),
        error: undefined,
        attempts: 0,
        records,
        alias: "",
        shaped: false,
      };
    }

    const baseURL = tierBaseURL(this.upstream, tier);
    const cursor = pool.cursorFor(ids.session);
    const shaped = shapeBody(body, routeProtocol, baseURL);
    const sendBody = shaped.shaped ? shaped.body : body;
    const triedKeyIds = new Set<string>();
    const attemptCap = Math.min(this.maxAttempts, pool.size());
    let attempts = 0;
    let lastResponse: UpstreamResponse | undefined;
    let lastError: Error | undefined;

    while (attempts < attemptCap) {
      const node = cursor.next();
      if (node === undefined || triedKeyIds.has(node.id)) break;
      if (attempts > 0 && node.cooldownUntil > Date.now()) break;
      triedKeyIds.add(node.id);
      attempts += 1;
      const started = Date.now();
      let response: UpstreamResponse | undefined;
      let error: Error | undefined;
      const lane = this.guard.current();
      const route = this.proxies.next();
      try {
        response = await sendRequest(
          baseURL,
          routeProtocol,
          sendBody,
          ids,
          node.key,
          this.timeoutSeconds,
          lane.edge,
          route,
        );
      } catch (caught) {
        error = caught instanceof Error ? caught : new Error(String(caught));
      }
      const durationMs = Date.now() - started;
      const status = response?.status ?? 0;
      const keyID = keyDisplayOf(node.key);
      const record = buildAttemptRecord(this.metrics, {
        requestID,
        model,
        tier,
        attempt: attempts,
        keyID,
        channel: "key",
        anonymous: false,
        proxyNode: route?.label ?? lane.edge,
        status,
        durationMs,
        error,
      });
      records.push(record);

      if (record.success) {
        pool.markSuccess(node);
        if (shouldProactivelyCooldown(response?.headers)) {
          const resetMs = parseRateLimitDelayMs(response?.headers) || this.cooldownSeconds * 1000;
          pool.markCooldown(node, resetMs);
        }
        return { response, error: undefined, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
      }

      const peeked = response !== undefined ? await peekErrorBody(response.stream) : undefined;
      const errorBody = peeked?.text ?? "";
      if (response !== undefined && peeked !== undefined) {
        response = { ...response, stream: peeked.stream };
      }
      const quotaHit = isQuotaWall(status, errorBody);
      if (response !== undefined && isNonRetryableClientResponse(status) && !quotaHit) {
        this.logger.debug("upstream rejected a non-retryable request", "upstream", {
          event: "attempt_rejected",
          request_id: requestID,
          attempt: attempts,
          tier,
          key_id: keyID,
          status,
          duration_ms: durationMs,
        });
        return { response, error: undefined, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
      }
      if (status === 429 || quotaHit) this.guard.hop(undefined, true);
      pool.markFailure(node, quotaHit ? 429 : status, parseRetryAfterHeader(response?.headers, errorBody), this.cooldownSeconds);
      lastResponse = response;
      lastError = error;
    }
    if (lastResponse !== undefined && lastResponse.status === 429 && !lastResponse.headers.has("retry-after")) {
      const retryMs = pool.earliestCooldownRemainingMs();
      if (retryMs > 0) {
        const headers = new Headers(lastResponse.headers);
        headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1000))));
        lastResponse = { ...lastResponse, headers };
      }
    }
    return { response: lastResponse, error: lastError, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
  }

  // runAnonymous tries the anonymous OpenCode lanes across any protocol.
  async runAnonymous(
    protocol: Protocol,
    body: string,
    ids: RequestIDs,
    requestID: string,
    model: string,
  ): Promise<AttemptOutcome> {
    return runAnonymousLane({
      guard: this.guard,
      breaker: this.breaker,
      upstream: this.upstream,
      metrics: this.metrics,
      logger: this.logger,
      timeoutSeconds: this.timeoutSeconds,
      protocol,
      body,
      ids,
      requestID,
      model,
      proxies: this.proxies,
    });
  }
}
