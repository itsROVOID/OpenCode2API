import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  runAnonymousLane,
  type AnonymousAttempt,
} from "../src/proxy/anonymous-lane.js";
import { ProxyPool, parseProxyUrl } from "../src/proxy/proxy-pool.js";
import { CandidateCircuitBreaker } from "../src/unlimited/rate-limit.js";
import { UnlimitedGuard } from "../src/unlimited/guard.js";
import { createLaneIdentity } from "../src/unlimited/lane.js";
import { Metrics } from "../src/telemetry/metrics.js";
import type { Logger } from "../src/telemetry/logger.js";
import type { AttemptOutcome } from "../src/proxy/attempt-helpers.js";
import type { UpstreamResponse } from "../src/proxy/upstream-client.js";

const MODEL = "deepseek-v4.1-flash-free";
const CANDIDATE_ID = `opencode:https://opencode.ai/inference|${MODEL}`;
const QUOTA_BODY =
  '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached."}}';

function target(raw: string) {
  const parsed = parseProxyUrl(raw);
  assert.ok(parsed !== undefined, `expected ${raw} to parse`);
  return parsed;
}

function response(status: number, body: string): UpstreamResponse {
  const bytes = new TextEncoder().encode(body);
  return {
    status,
    headers: new Headers({ "Content-Type": "application/json" }),
    stream: {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        yield bytes;
      },
    },
  };
}

function attemptReturning(res: UpstreamResponse): AttemptOutcome {
  return {
    response: res,
    error: undefined,
    attempts: 1,
    records: [],
    alias: "",
    shaped: false,
  };
}

async function readText(res: UpstreamResponse | undefined): Promise<string> {
  if (res === undefined) return "";
  let text = "";
  for await (const chunk of res.stream) {
    text += new TextDecoder().decode(chunk);
  }
  return text;
}

function attemptError(message: string): AttemptOutcome {
  return {
    response: undefined,
    error: new Error(message),
    attempts: 1,
    records: [],
    alias: "",
    shaped: false,
  };
}

function captureLogger(): { logger: Logger; warnings: Array<{ message: string; fields?: Record<string, unknown> }> } {
  const warnings: Array<{ message: string; fields?: Record<string, unknown> }> = [];
  const logger = {
    info() {},
    debug() {},
    error() {},
    warn(message: string, _component?: string, fields?: Record<string, unknown>) {
      warnings.push({ message, ...(fields !== undefined ? { fields } : {}) });
    },
  } as unknown as Logger;
  return { logger, warnings };
}

function run(
  pool: ProxyPool,
  breaker: CandidateCircuitBreaker,
  attempt: AnonymousAttempt,
  requestID: string,
  logger?: Logger,
): Promise<AttemptOutcome> {
  return runAnonymousLane({
    guard: new UnlimitedGuard(),
    breaker,
    upstream: {
      zen: "https://opencode.ai/zen",
      go: "https://opencode.ai/zen/go",
      anonymous: "https://opencode.ai/inference",
    },
    metrics: new Metrics(),
    logger,
    timeoutSeconds: 5,
    protocol: "chat",
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: "hi" }],
    }),
    ids: createLaneIdentity("proxy-test").ids,
    requestID,
    model: MODEL,
    proxies: pool,
    attempt,
  });
}

describe("anonymous lane proxy quota rotation", () => {
  it("attributes a quota wall to the proxy route and rotates to the next proxy without cooling the lane", async () => {
    const p1 = target("http://p1.example:8080");
    const p2 = target("http://p2.example:8080");
    const pool = new ProxyPool([], { requireProxy: true });
    pool.setDynamicTargets([p1, p2]);
    const breaker = new CandidateCircuitBreaker();
    const calls: string[] = [];
    const attempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      const label = proxy?.label ?? "direct";
      calls.push(label);
      return attemptReturning(
        proxy?.label === p1.label
          ? response(429, QUOTA_BODY)
          : response(200, '{"id":"chatcmpl_ok","choices":[]}'),
      );
    };

    const first = await run(pool, breaker, attempt, "req_proxy_rotate_1");

    assert.equal(first.response?.status, 200);
    assert.deepEqual(calls, [p1.label, p2.label]);
    assert.equal(
      breaker.isCooling(CANDIDATE_ID),
      false,
      "a burned proxy must not put the shared lane candidate into cooldown",
    );
    assert.equal(
      pool.earliestCooldownRemainingMs(),
      0,
      "one working proxy remains so a healthy route is still available immediately",
    );

    const secondCalls: string[] = [];
    const secondAttempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      secondCalls.push(proxy?.label ?? "direct");
      return attemptReturning(
        response(200, '{"id":"chatcmpl_ok","choices":[]}'),
      );
    };
    const second = await run(pool, breaker, secondAttempt, "req_proxy_rotate_2");

    assert.equal(second.response?.status, 200);
    assert.deepEqual(
      secondCalls,
      [p2.label],
      "the next request must skip the quota-burned proxy",
    );
  });

  it("burns every quota-walled proxy without repeating routes and recovers when a fresh proxy appears", async () => {
    const p1 = target("http://p1.example:8080");
    const p2 = target("http://p2.example:8080");
    const p3 = target("http://p3.example:8080");
    const pool = new ProxyPool([], { requireProxy: true });
    pool.setDynamicTargets([p1, p2]);
    const breaker = new CandidateCircuitBreaker();
    const calls: string[] = [];
    const quotaAttempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      calls.push(proxy?.label ?? "direct");
      return attemptReturning(response(429, QUOTA_BODY));
    };

    const first = await run(pool, breaker, quotaAttempt, "req_proxy_all_burned");

    assert.deepEqual(
      calls,
      [p1.label, p2.label],
      "each working proxy must be tried once, not retried in a loop",
    );
    assert.equal(first.response?.status, 429);
    assert.match(await readText(first.response), /FreeUsageLimitError/);
    assert.equal(breaker.isCooling(CANDIDATE_ID), false);
    const retryAfter = Number(first.response?.headers.get("retry-after") ?? "0");
    assert.ok(retryAfter > 0, "a proxy quota failure must include Retry-After");

    pool.setDynamicTargets([p1, p2, p3]);
    const recoveryCalls: string[] = [];
    const recoveryAttempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      recoveryCalls.push(proxy?.label ?? "direct");
      return proxy?.label === p3.label
        ? attemptReturning(response(200, '{"id":"chatcmpl_ok"}'))
        : attemptReturning(response(429, QUOTA_BODY));
    };
    const recovered = await run(
      pool,
      breaker,
      recoveryAttempt,
      "req_proxy_recovered",
    );

    assert.equal(recovered.response?.status, 200);
    assert.deepEqual(recoveryCalls, [p3.label]);
  });

  it("cools dead proxies on transport errors without poisoning the lane and rotates past more than two failures", async () => {
    const p1 = target("http://dead1.example:8080");
    const p2 = target("http://dead2.example:8080");
    const p3 = target("http://dead3.example:8080");
    const p4 = target("http://good4.example:8080");
    const pool = new ProxyPool([], { requireProxy: true });
    pool.setDynamicTargets([p1, p2, p3, p4]);
    const breaker = new CandidateCircuitBreaker();
    const { logger, warnings } = captureLogger();
    const calls: string[] = [];
    const attempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      const label = proxy?.label ?? "direct";
      calls.push(label);
      if (label === p4.label) {
        return attemptReturning(response(200, '{"id":"chatcmpl_ok","choices":[]}'));
      }
      return attemptError(`proxy ${label} connect timed out`);
    };

    const result = await run(pool, breaker, attempt, "req_proxy_transport_rotate", logger);

    assert.equal(result.response?.status, 200);
    assert.deepEqual(calls.slice(0, 3).sort(), [p1.label, p2.label, p3.label].sort());
    assert.equal(calls[3], p4.label);
    assert.equal(
      breaker.isCooling(CANDIDATE_ID),
      false,
      "a proxy transport timeout must not cool the shared lane candidate",
    );
    assert.equal(
      warnings.length,
      3,
      "every failed proxy attempt must be logged, not only the first",
    );
    assert.deepEqual(
      warnings.map((w) => w.fields?.proxy),
      calls.slice(0, 3),
    );

    const nextCalls: string[] = [];
    const nextAttempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      nextCalls.push(proxy?.label ?? "direct");
      return attemptReturning(response(200, '{"id":"chatcmpl_ok","choices":[]}'));
    };
    const second = await run(pool, breaker, nextAttempt, "req_proxy_transport_next", logger);
    assert.equal(second.response?.status, 200);
    assert.deepEqual(nextCalls, [p4.label], "next request must skip cooled dead proxies");
  });

  it("stops after exhausting all proxies on transport errors without repeating dead routes", async () => {
    const p1 = target("http://dead1.example:8080");
    const p2 = target("http://dead2.example:8080");
    const p3 = target("http://dead3.example:8080");
    const pool = new ProxyPool([], { requireProxy: true });
    pool.setDynamicTargets([p1, p2, p3]);
    const breaker = new CandidateCircuitBreaker();
    const { logger, warnings } = captureLogger();
    const calls: string[] = [];
    const attempt: AnonymousAttempt = async (...args) => {
      const proxy = args[9];
      const label = proxy?.label ?? "direct";
      calls.push(label);
      return attemptError(`proxy ${label} connect timed out`);
    };

    const result = await run(pool, breaker, attempt, "req_proxy_transport_exhausted", logger);

    assert.equal(result.response, undefined);
    assert.deepEqual([...calls].sort(), [p1.label, p2.label, p3.label].sort());
    assert.equal(calls.length, 3);
    assert.equal(breaker.isCooling(CANDIDATE_ID), false);
    assert.equal(warnings.length, 3);
  });
});
