import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { KeyPool } from "../src/auth/key-pool.js";
import { DEFAULT_CONFIG, cloneConfig } from "../src/config/defaults.js";
import { Gateway } from "../src/server/gateway.js";
import { createLaneIdentity } from "../src/unlimited/lane.js";
import { isQuotaWall } from "../src/unlimited/guard.js";
import * as unlimitedModule from "../src/unlimited/index.js";
import * as workerUnlimitedModule from "../src/worker/unlimited.js";
import { collectCandidates } from "../src/worker/unlimited-candidates.js";

describe("rate-limit resilience (RED regression suite)", () => {
  it("isQuotaWall recognizes OpenCode FreeUsageLimitError, GoUsageLimitError, rate_limit_error, 402, and 529", () => {
    assert.equal(isQuotaWall(402, '{"error":{"type":"CreditLimitExceeded"}}'), true);
    assert.equal(isQuotaWall(529, "overloaded"), true);
    assert.equal(
      isQuotaWall(400, '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached."}}'),
      true,
    );
    assert.equal(
      isQuotaWall(400, '{"type":"error","error":{"type":"GoUsageLimitError","message":"Go limit reached."}}'),
      true,
    );
    assert.equal(
      isQuotaWall(200, '{"error":{"type":"rate_limit_error","message":"Rate limit exceeded. Please try again later."}}'),
      true,
    );
    assert.equal(isQuotaWall(400, '{"error":{"message":"Account budget exceeded"}}'), true);
    assert.equal(isQuotaWall(400, '{"error":{"message":"invalid model"}}'), false);
  });

  it("parseRateLimitDelayMs parses retry-after-ms, Retry-After, x-ratelimit-reset, and JSON retryAfterMs", () => {
    const parseRateLimitDelayMs = (unlimitedModule as Record<string, unknown>)[
      "parseRateLimitDelayMs"
    ] as ((headers?: Headers, bodyText?: string, nowMs?: number) => number) | undefined;
    assert.equal(typeof parseRateLimitDelayMs, "function", "parseRateLimitDelayMs must be exported");

    const now = 1_700_000_000_000;
    assert.equal(parseRateLimitDelayMs!(new Headers({ "retry-after-ms": "2500" }), "", now), 2500);
    assert.equal(parseRateLimitDelayMs!(new Headers({ "retry-after": "12" }), "", now), 12000);
    assert.equal(
      parseRateLimitDelayMs!(
        new Headers({ "retry-after": new Date(now + 15_000).toUTCString() }),
        "",
        now,
      ),
      15000,
    );
    assert.equal(parseRateLimitDelayMs!(new Headers({ "x-ratelimit-reset": "1m30s" }), "", now), 90000);
    assert.equal(
      parseRateLimitDelayMs!(
        new Headers({ "x-ratelimit-reset-requests": String(Math.floor(now / 1000) + 45) }),
        "",
        now,
      ),
      45000,
    );
    assert.equal(
      parseRateLimitDelayMs!(undefined, '{"error":{"retryAfterMs":3600}}', now),
      3600,
    );
  });

  it("shouldProactivelyCooldown detects x-ratelimit-remaining: 0", () => {
    const shouldProactivelyCooldown = (unlimitedModule as Record<string, unknown>)[
      "shouldProactivelyCooldown"
    ] as ((headers?: Headers) => boolean) | undefined;
    assert.equal(
      typeof shouldProactivelyCooldown,
      "function",
      "shouldProactivelyCooldown must be exported",
    );

    assert.equal(shouldProactivelyCooldown!(new Headers({ "x-ratelimit-remaining": "0" })), true);
    assert.equal(
      shouldProactivelyCooldown!(new Headers({ "x-ratelimit-remaining-requests": "0" })),
      true,
    );
    assert.equal(shouldProactivelyCooldown!(new Headers({ "x-ratelimit-remaining": "5" })), false);
  });

  it("CandidateCircuitBreaker orders healthy first, skips cooling until expiry, and recovers half-open", () => {
    const CandidateCircuitBreaker = (unlimitedModule as Record<string, unknown>)[
      "CandidateCircuitBreaker"
    ] as (new () => {
      order<T>(items: readonly T[], idOf: (item: T) => string, nowMs?: number): T[];
      recordFailure(id: string, status: number, headers?: Headers, bodyText?: string, nowMs?: number): number;
      recordSuccess(id: string, headers?: Headers, nowMs?: number): void;
      earliestCooldownMs<T>(items: readonly T[], idOf: (item: T) => string, nowMs?: number): number;
    }) | undefined;
    assert.equal(
      typeof CandidateCircuitBreaker,
      "function",
      "CandidateCircuitBreaker must be exported",
    );

    const breaker = new CandidateCircuitBreaker!();
    const items = ["a", "b", "c"];
    const t0 = 1_000_000;
    breaker.recordFailure("a", 429, new Headers({ "retry-after": "30" }), "", t0);

    assert.deepEqual(breaker.order(items, (x) => x, t0 + 1000), ["b", "c", "a"]);
    assert.equal(breaker.earliestCooldownMs(items, (x) => x, t0 + 1000), 0);

    breaker.recordFailure("b", 429, new Headers({ "retry-after": "18" }), "", t0);
    breaker.recordFailure("c", 429, new Headers({ "retry-after": "25" }), "", t0);
    assert.equal(breaker.earliestCooldownMs(items, (x) => x, t0 + 1000), 17_000);

    // After 30s, "a" is healthy again (half-open recovery)
    assert.deepEqual(breaker.order(items, (x) => x, t0 + 30_001), ["a", "b", "c"]);
  });

  it("Worker forwardWithUnlimitedGuard skips cooled candidate on next request and rotates past Kilo 400/401/403/503", async () => {
    const resetBreaker = (workerUnlimitedModule as Record<string, unknown>)[
      "resetWorkerCircuitBreaker"
    ] as (() => void) | undefined;
    assert.equal(typeof resetBreaker, "function", "resetWorkerCircuitBreaker must be exported");
    resetBreaker!();

    const seenUrls: string[] = [];
    const seenModels: string[] = [];
    let call = 0;
    const mockFetch: typeof fetch = async (input, init) => {
      call += 1;
      const url = typeof input === "string" ? input : input.toString();
      seenUrls.push(url);
      const bodyObj = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      seenModels.push(String(bodyObj["model"] ?? ""));

      if (call === 1) {
        // opencode.ai/inference returns 429 with Retry-After: 60
        return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
          status: 429,
          headers: { "Retry-After": "60" },
        });
      }
      if (call === 2) {
        // First kilo candidate returns 401
        return new Response('{"error":"unauthorized"}', { status: 401 });
      }
      if (call === 3) {
        // Second kilo candidate returns 503
        return new Response("service unavailable", { status: 503 });
      }
      return new Response('{"id":"chatcmpl_ok","choices":[]}', {
        status: 200,
        headers: { "Content-Type": "application/json", "x-ratelimit-remaining": "0", "x-ratelimit-reset": "20" },
      });
    };

    const initial = createLaneIdentity("worker").ids;
    const res1 = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "auto", messages: [{ role: "user", content: "hi" }] },
      initial,
      {},
      mockFetch,
    );
    assert.equal(res1.status, 200);
    assert.equal(call, 4);

    // Request 2: opencode.ai/inference, first 2 kilo candidates, AND the 3rd kilo candidate (which returned x-ratelimit-remaining: 0)
    // should all be skipped in favor of the next healthy kilo candidate!
    const res2 = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "auto", messages: [{ role: "user", content: "hi again" }] },
      initial,
      {},
      mockFetch,
    );
    assert.equal(res2.status, 200);
    assert.equal(call, 5);
    assert.ok(seenUrls[4]?.includes("api.kilo.ai"), "request 2 must skip cooled opencode.ai/inference");
    assert.notEqual(seenModels[4], seenModels[3], "request 2 must skip proactively cooled candidate");
  });

  it("collectCandidates supports KILO_API_KEYS ahead of anonymous Kilo", () => {
    const candidates = collectCandidates(
      { KILO_API_KEYS: "kilo-key-1,kilo-key-2" } as never,
      "auto",
    );
    const kiloKeyed = candidates.filter((c) => c.kind === "kilo" && c.key.startsWith("kilo-key-"));
    const firstKeyedIdx = candidates.findIndex((c) => c.kind === "kilo" && c.key === "kilo-key-1");
    const firstAnonKiloIdx = candidates.findIndex((c) => c.kind === "kilo" && c.key === "anonymous");
    assert.ok(kiloKeyed.length >= 2);
    assert.ok(firstKeyedIdx >= 0 && firstAnonKiloIdx > firstKeyedIdx);
  });

  it("Gateway uses failure_cooldown_seconds (15s) instead of timeout_seconds (300s) on 429", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.zen_keys = ["sk-zen-test-1"];
    cfg.retry.max_attempts = 1;
    cfg.retry.timeout_seconds = 300;
    cfg.performance.failure_cooldown_seconds = 15;
    const gateway = new Gateway(cfg);

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response('{"error":"rate_limit"}', { status: 429 })) as typeof fetch;
    try {
      const before = Date.now();
      await gateway.runner.runTier(
        "zen",
        "chat",
        '{"model":"glm-5.3-flash-free","messages":[]}',
        createLaneIdentity("gw").ids,
        "req_test_1",
        "glm-5.3-flash-free",
      );
      const pool = (gateway as unknown as { zenPool: KeyPool }).zenPool;
      const node = pool.nodes[0]!;
      const cooldownApplied = node.cooldownUntil - before;
      assert.ok(
        cooldownApplied >= 14_000 && cooldownApplied <= 20_000,
        `expected ~15s cooldown, got ${cooldownApplied}ms`,
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("KeyPool.earliestCooldownRemainingMs reports 0 when ready and min remaining when all cooling", () => {
    const pool = new KeyPool(["k1", "k2"]);
    const fn = (pool as unknown as Record<string, unknown>)["earliestCooldownRemainingMs"] as
      | ((now?: number) => number)
      | undefined;
    assert.equal(typeof fn, "function", "KeyPool.earliestCooldownRemainingMs must exist");

    const now = 1_000_000;
    assert.equal(pool.nodes.length, 2);
    assert.equal((fn as (now?: number) => number).call(pool, now), 0);

    pool.markFailure(pool.nodes[0]!, 429, 25_000, 15, now);
    assert.equal((fn as (now?: number) => number).call(pool, now), 0);

    pool.markFailure(pool.nodes[1]!, 429, 10_000, 10, now);
    assert.equal((fn as (now?: number) => number).call(pool, now + 2_000), 8_000);
  });

  it("AttemptRunner.runAnonymous inspects body for FreeUsageLimitError and falls back to Kilo for anthropic protocol", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(cfg);
    const seenUrls: string[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      seenUrls.push(url);
      if (url.includes("opencode.ai")) {
        return new Response(
          '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached."}}',
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response('{"id":"chatcmpl_kilo","choices":[{"message":{"role":"assistant","content":"hi"}}]}', {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      const outcome = await gateway.runner.runAnonymous(
        "anthropic",
        JSON.stringify({
          model: "auto",
          max_tokens: 64,
          messages: [{ role: "user", content: "hi" }],
        }),
        createLaneIdentity("gw").ids,
        "req_test_anon",
        "auto",
      );
      assert.equal(outcome.response?.status, 200);
      assert.equal(outcome.upstreamProtocol, "chat");
      assert.ok(
        seenUrls.some((u) => u.includes("api.kilo.ai")),
        "anthropic protocol should fall back to Kilo when opencode.ai hits FreeUsageLimitError",
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Gateway.debugRequest delivers anthropic response when Kilo fallback returns chat SSE stream", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.anonymous = true;
    const gateway = new Gateway(cfg);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("opencode.ai")) {
        return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', { status: 429 });
      }
      const sse = [
        'data: {"id":"chatcmpl_1","object":"chat.completion.chunk","created":1794000000,"model":"stealth/crouton-alpha","choices":[{"index":0,"delta":{"role":"assistant","content":"Hello"},"finish_reason":null}]}',
        "",
        'data: {"id":"chatcmpl_1","object":"chat.completion.chunk","created":1794000000,"model":"stealth/crouton-alpha","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}',
        "",
        "data: [DONE]",
        "",
        "",
      ].join("\n");
      return new Response(sse, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    }) as typeof fetch;

    try {
      const res = await gateway.debugRequest(
        "anthropic",
        { model: "auto", max_tokens: 64, messages: [{ role: "user", content: "hi" }] },
        "",
      );
      assert.equal(res.status, 200);
      const body = res.body as Record<string, unknown>;
      assert.equal(body["type"], "message");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("peekErrorBody handles null streams and replays >4096-byte multi-chunk streams without truncation", async () => {
    const nullResult = await unlimitedModule.peekErrorBody(null);
    assert.equal(nullResult.text, "");

    const chunkA = new TextEncoder().encode("A".repeat(3000));
    const chunkB = new TextEncoder().encode("B".repeat(3000));
    const chunkC = new TextEncoder().encode("C".repeat(3000));
    const source: AsyncIterable<Uint8Array> = {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        yield chunkA;
        yield chunkB;
        yield chunkC;
      },
    };
    const peeked = await unlimitedModule.peekErrorBody(source, 4096);
    assert.equal(peeked.text.length, 6000);
    let totalBytes = 0;
    for await (const c of peeked.stream) {
      totalBytes += c.byteLength;
    }
    assert.equal(totalBytes, 9000);
  });
});
