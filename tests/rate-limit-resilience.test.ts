import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import https from "node:https";
import { KeyPool } from "../src/auth/key-pool.js";
import { DEFAULT_CONFIG, cloneConfig } from "../src/config/defaults.js";
import { Gateway } from "../src/server/gateway.js";
import { createLaneIdentity, normalizePrefix64 } from "../src/unlimited/lane.js";
import { MAX_HOP_TRIES, isQuotaWall } from "../src/unlimited/guard.js";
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
    assert.equal(isQuotaWall(400, '{"error":{"message":"You\'ve used today\'s free messages."}}'), true);
    assert.equal(isQuotaWall(400, '{"error":{"message":"You’ve used today’s free messages."}}'), true);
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

  it("Worker forwardWithUnlimitedGuard skips cooled candidate on next request and rotates OpenCode candidates", async () => {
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
      return new Response('{"id":"chatcmpl_ok","choices":[]}', {
        status: 200,
        headers: { "Content-Type": "application/json" },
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
    assert.equal(call, 2);
    assert.equal(seenModels[0], "beam-free", "group alias must resolve to an OpenCode free model");

    // Request 2: opencode.ai/inference is cooling, so the request must go
    // straight to the remaining OpenCode lane (opencode.ai/zen).
    const res2 = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "auto", messages: [{ role: "user", content: "hi again" }] },
      initial,
      {},
      mockFetch,
    );
    assert.equal(res2.status, 200);
    assert.equal(call, 3);
    assert.ok(seenUrls[2]?.includes("opencode.ai/zen"), "request 2 must skip cooled opencode.ai/inference");
  });

  it("collectCandidates ignores legacy KILO_API_KEYS and only emits OpenCode candidates", () => {
    const candidates = collectCandidates(
      { KILO_API_KEYS: "kilo-key-1,kilo-key-2" },
      "auto",
    );
    assert.ok(candidates.length > 0);
    assert.ok(candidates.every((c) => c.kind === "opencode"));
    assert.equal(candidates.some((c) => c.key.startsWith("kilo-key-")), false);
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

  it("AttemptRunner.runAnonymous surfaces FreeUsageLimitError across OpenCode lanes for anthropic protocol", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(cfg);
    const seenUrls: string[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      seenUrls.push(url);
      return new Response(
        '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached."}}',
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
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
      assert.equal(outcome.response?.status, 400);
      assert.equal(outcome.upstreamProtocol, "anthropic");
      assert.equal(seenUrls.length, MAX_HOP_TRIES);
      assert.ok(
        seenUrls.every((u) => u.includes("opencode.ai")),
        "anonymous phase must stay on OpenCode lanes (no cross-provider fallback)",
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Gateway.debugRequest delivers anthropic response when the second OpenCode lane returns chat SSE", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.anonymous = true;
    const gateway = new Gateway(cfg);
    let calls = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      calls += 1;
      if (calls === 1) {
        return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', { status: 429 });
      }
      const sse = [
        'data: {"id":"chatcmpl_1","object":"chat.completion.chunk","created":1794000000,"model":"beam-free","choices":[{"index":0,"delta":{"role":"assistant","content":"Hello"},"finish_reason":null}]}',
        "",
        'data: {"id":"chatcmpl_1","object":"chat.completion.chunk","created":1794000000,"model":"beam-free","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}',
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

  it("Worker forwardWithUnlimitedGuard bounds a quota-walled request to MAX_HOP_TRIES fresh edges and preserves Retry-After", async () => {
    workerUnlimitedModule.resetWorkerCircuitBreaker();
    const seenUrls: string[] = [];
    const seenEdges: string[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      seenUrls.push(url);
      const cf = (init as Record<string, unknown> | undefined)?.["cf"] as
        | Record<string, unknown>
        | undefined;
      const edge = typeof cf?.["resolveOverride"] === "string" ? cf["resolveOverride"] : "";
      seenEdges.push(edge);
      return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    };

    const initial = createLaneIdentity("worker").ids;
    const res = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "beam-free", messages: [{ role: "user", content: "hi" }] },
      initial,
      {},
      mockFetch,
    );
    assert.equal(
      seenUrls.length,
      MAX_HOP_TRIES,
      `expected ${MAX_HOP_TRIES} bounded hops, got ${seenUrls.length}`,
    );
    assert.equal(new Set(seenUrls).size, 2, `expected both OpenCode lanes, got ${seenUrls.join(", ")}`);
    assert.equal(
      new Set(seenEdges.map((edge) => normalizePrefix64(edge))).size,
      MAX_HOP_TRIES,
      "every hop must rotate to a distinct /64 prefix",
    );
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "60");
  });

  it("Worker forwardWithUnlimitedGuard fast-fails with 429 and Retry-After during long cooldown", async () => {
    workerUnlimitedModule.resetWorkerCircuitBreaker();
    let call = 0;
    const mockFetch: typeof fetch = async () => {
      call += 1;
      return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    };

    const initial = createLaneIdentity("worker").ids;
    await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "beam-free", messages: [{ role: "user", content: "hi" }] },
      initial,
      {},
      mockFetch,
    );
    const callsAfterFirst = call;

    const res2 = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "beam-free", messages: [{ role: "user", content: "hi again" }] },
      initial,
      {},
      mockFetch,
    );
    assert.equal(call, callsAfterFirst, "fast-fail must make 0 additional upstream fetch calls");
    assert.equal(res2.status, 429);
    const retryAfter = Number(res2.headers.get("retry-after") ?? "0");
    assert.ok(retryAfter > 0 && retryAfter <= 60, `expected Retry-After in (0, 60], got ${retryAfter}`);
  });

  it("AttemptRunner.runAnonymous bounds a quota-walled request to MAX_HOP_TRIES fresh edges and fast-fails during long cooldown", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(cfg);
    let call = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      call += 1;
      return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    }) as typeof fetch;

    try {
      const ids = createLaneIdentity("gw").ids;
      const body = JSON.stringify({ model: "beam-free", messages: [{ role: "user", content: "hi" }] });
      const first = await gateway.runner.runAnonymous("chat", body, ids, "req_anon_1", "beam-free");
      assert.equal(call, MAX_HOP_TRIES, `expected ${MAX_HOP_TRIES} bounded hops, got ${call}`);
      assert.equal(first.response?.status, 429);

      const second = await gateway.runner.runAnonymous("chat", body, ids, "req_anon_2", "beam-free");
      assert.equal(call, MAX_HOP_TRIES, "fast-fail must make 0 additional upstream fetch calls");
      assert.equal(second.response?.status, 429);
      const retryAfter = Number(second.response?.headers.get("retry-after") ?? "0");
      assert.ok(retryAfter > 0 && retryAfter <= 60, `expected Retry-After in (0, 60], got ${retryAfter}`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("runAnonymous replays the last upstream quota error instead of a synthetic cooldown during a long cooldown", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.anonymous = true;
    cfg.zen_keys = [];
    cfg.go_keys = [];
    const gateway = new Gateway(cfg);
    let call = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      call += 1;
      return new Response(
        '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached."}}',
        {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "4171" },
        },
      );
    }) as typeof fetch;

    try {
      const ids = createLaneIdentity("gw").ids;
      const body = JSON.stringify({
        model: "deepseek-v4.1-flash-free",
        messages: [{ role: "user", content: "hi" }],
      });
      const first = await gateway.runner.runAnonymous(
        "chat",
        body,
        ids,
        "req_render_1",
        "deepseek-v4.1-flash-free",
      );
      assert.equal(first.response?.status, 429);
      const callsAfterFirst = call;

      const second = await gateway.runner.runAnonymous(
        "chat",
        body,
        ids,
        "req_render_2",
        "deepseek-v4.1-flash-free",
      );
      assert.equal(call, callsAfterFirst, "a long cooldown must still fast-fail");
      assert.equal(second.response?.status, 429);
      const text = await new Response(second.response?.stream as unknown as ReadableStream).text();
      assert.match(
        text,
        /FreeUsageLimitError|Free usage limit reached/,
        `expected the real upstream quota error, got: ${text}`,
      );
      assert.doesNotMatch(text, /Upstream rate limit cooldown active/);
      const retryAfter = Number(second.response?.headers.get("retry-after") ?? "0");
      assert.ok(
        retryAfter > 0 && retryAfter <= 300,
        `expected Retry-After in (0, 300], got ${retryAfter}`,
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("AttemptRunner.runTier tries each key once and fast-fails during long cooldown", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.zen_keys = ["sk-zen-single-key"];
    cfg.retry.max_attempts = 3;
    cfg.performance.failure_cooldown_seconds = 60;
    const gateway = new Gateway(cfg);
    let call = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      call += 1;
      return new Response('{"error":"rate_limit"}', {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    }) as typeof fetch;

    try {
      const ids = createLaneIdentity("gw").ids;
      const body = JSON.stringify({ model: "glm-5.3-flash-free", messages: [] });
      const first = await gateway.runner.runTier("zen", "chat", body, ids, "req_tier_1", "glm-5.3-flash-free");
      assert.equal(call, 1, `expected 1 attempt for 1 key, got ${call}`);
      assert.equal(first.response?.status, 429);

      const second = await gateway.runner.runTier("zen", "chat", body, ids, "req_tier_2", "glm-5.3-flash-free");
      assert.equal(call, 1, "fast-fail must make 0 additional upstream fetch calls");
      assert.equal(second.response?.status, 429);
      const retryAfter = Number(second.response?.headers.get("retry-after") ?? "0");
      assert.ok(retryAfter > 0 && retryAfter <= 60, `expected Retry-After in (0, 60], got ${retryAfter}`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Gateway.handleCompletion preserves Retry-After header on 429 responses", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.zen_keys = ["sk-zen-header-test"];
    cfg.retry.max_attempts = 1;
    cfg.performance.failure_cooldown_seconds = 60;
    const gateway = new Gateway(cfg);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response('{"error":"rate_limit"}', {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "45" },
      })) as typeof fetch;

    try {
      let status = 0;
      let capturedHeaders: Record<string, string | string[] | number> = {};
      const mockRes = {
        writeHead(code: number, headers?: Record<string, string | string[] | number>) {
          status = code;
          capturedHeaders = headers ?? {};
          return mockRes;
        },
        setHeader() {},
        end() {},
        headersSent: false,
      } as unknown as import("node:http").ServerResponse;

      await gateway.handleCompletion(
        "chat",
        Buffer.from(JSON.stringify({ model: "glm-5.3-flash-free", messages: [{ role: "user", content: "hi" }] })),
        { authorization: "Bearer test", "content-type": "application/json" },
        mockRes,
        "",
      );

      assert.equal(status, 429);
      const headerValue = Object.entries(capturedHeaders).find(
        ([k]) => k.toLowerCase() === "retry-after",
      )?.[1];
      assert.equal(String(headerValue ?? ""), "45");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Gateway.handleCompletion returns anonymous-lane 429 and clamped Retry-After when no keys are configured", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.anonymous = true;
    cfg.zen_keys = [];
    cfg.go_keys = [];
    const gateway = new Gateway(cfg);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "999999" },
      })) as typeof fetch;

    try {
      let status = 0;
      let capturedHeaders: Record<string, string | string[] | number> = {};
      const mockRes = {
        writeHead(code: number, headers?: Record<string, string | string[] | number>) {
          status = code;
          capturedHeaders = headers ?? {};
          return mockRes;
        },
        setHeader() {},
        end() {},
        headersSent: false,
      } as unknown as import("node:http").ServerResponse;

      await gateway.handleCompletion(
        "chat",
        Buffer.from(JSON.stringify({ model: "beam-free", messages: [{ role: "user", content: "hi" }] })),
        { authorization: "Bearer test", "content-type": "application/json" },
        mockRes,
        "",
      );

      assert.equal(status, 429);
      const headerValue = Object.entries(capturedHeaders).find(
        ([k]) => k.toLowerCase() === "retry-after",
      )?.[1];
      assert.equal(String(headerValue ?? ""), "3600");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Worker forwardWithUnlimitedGuard retries the primary OpenCode lane on fresh /64 edges after a burned first edge", async () => {
    workerUnlimitedModule.resetWorkerCircuitBreaker();
    const edges: string[] = [];
    let inferenceCalls = 0;
    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const cf = (init as Record<string, unknown> | undefined)?.["cf"] as
        | Record<string, unknown>
        | undefined;
      const edge = typeof cf?.["resolveOverride"] === "string" ? cf["resolveOverride"] : "";
      edges.push(edge);
      if (url.includes("/inference")) {
        inferenceCalls += 1;
        if (inferenceCalls >= 2) {
          return new Response('{"id":"chatcmpl_ok","choices":[]}', {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
      return new Response(
        '{"type":"error","error":{"type":"FreeUsageLimitError","message":"You\'ve used today\'s free messages."}}',
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "43200" } },
      );
    };
    const initial = createLaneIdentity("worker").ids;

    const res = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "deepseek-v4.1-flash-free", messages: [{ role: "user", content: "hi" }] },
      initial,
      {},
      mockFetch,
    );

    assert.equal(res.status, 200, "a fresh proxy must reach a clean edge instead of returning 429");
    assert.ok(edges.length >= 3, `expected the primary lane on a fresh edge, got ${edges.length} attempts`);
    const prefixes = edges.map((edge) => normalizePrefix64(edge));
    assert.equal(new Set(prefixes).size, prefixes.length, "every hop must use a distinct /64 prefix");
  });

  it("non-quota 400 responses rotate candidates once without burning edge prefixes", async () => {
    workerUnlimitedModule.resetWorkerCircuitBreaker();
    const workerBlacklistBefore = workerUnlimitedModule.getWorkerGuard().snapshot().blacklist.length;
    let workerCalls = 0;
    const workerFetch: typeof fetch = async () => {
      workerCalls += 1;
      return new Response('{"error":{"message":"invalid tool schema"}}', {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    };
    const workerRes = await workerUnlimitedModule.forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "deepseek-v4.1-flash-free", messages: [{ role: "user", content: "hi" }] },
      createLaneIdentity("worker").ids,
      {},
      workerFetch,
    );
    assert.equal(workerRes.status, 400);
    assert.equal(workerCalls, 2, "a non-quota 400 must try each candidate once, not 12 hops");
    assert.equal(
      workerUnlimitedModule.getWorkerGuard().snapshot().blacklist.length,
      workerBlacklistBefore,
      "a non-quota 400 must not blacklist edge prefixes",
    );

    const cfg = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(cfg);
    let daemonCalls = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      daemonCalls += 1;
      return new Response('{"error":{"message":"invalid tool schema"}}', {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
    try {
      const outcome = await gateway.runner.runAnonymous(
        "chat",
        JSON.stringify({ model: "deepseek-v4.1-flash-free", messages: [{ role: "user", content: "hi" }] }),
        createLaneIdentity("gw").ids,
        "req_bad_400",
        "deepseek-v4.1-flash-free",
      );
      assert.equal(outcome.response?.status, 400);
      assert.equal(daemonCalls, 2, "a non-quota 400 must try each candidate once, not 12 hops");
      assert.equal(
        gateway.runner.guard.snapshot().blacklist.length,
        0,
        "a non-quota 400 must not blacklist edge prefixes",
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("AttemptRunner.runAnonymous retries the primary OpenCode lane on fresh /64 edges after a burned first edge", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(cfg);
    const edges: string[] = [];
    let inferenceCalls = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const cf = (init as Record<string, unknown> | undefined)?.["cf"] as
        | Record<string, unknown>
        | undefined;
      const edge = typeof cf?.["resolveOverride"] === "string" ? cf["resolveOverride"] : "";
      edges.push(edge);
      if (url.includes("/inference")) {
        inferenceCalls += 1;
        if (inferenceCalls >= 2) {
          return new Response('{"id":"chatcmpl_ok","choices":[]}', {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
      return new Response(
        '{"type":"error","error":{"type":"FreeUsageLimitError","message":"You\'ve used today\'s free messages."}}',
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "43200" } },
      );
    }) as typeof fetch;

    try {
      const outcome = await gateway.runner.runAnonymous(
        "chat",
        JSON.stringify({ model: "deepseek-v4.1-flash-free", messages: [{ role: "user", content: "hi" }] }),
        createLaneIdentity("gw").ids,
        "req_fresh_edge",
        "deepseek-v4.1-flash-free",
      );

      assert.equal(outcome.response?.status, 200);
      assert.ok(edges.length >= 3, `expected the primary lane on a fresh edge, got ${edges.length} attempts`);
      const prefixes = edges.map((edge) => normalizePrefix64(edge));
      assert.equal(new Set(prefixes).size, prefixes.length, "every hop must use a distinct /64 prefix");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("Node daemon native HTTPS lane steers quota-wall hops to fresh edges so prompts do not enter cooldown", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.anonymous = true;
    cfg.zen_keys = [];
    cfg.go_keys = [];
    const gateway = new Gateway(cfg);

    const seenHosts: string[] = [];
    const seenAddresses: string[] = [];
    const seenAgents: unknown[] = [];
    const perAddress = new Map<string, number>();
    const maxRequestsPerEdge = 2;
    type FakeResponse = {
      statusCode: number;
      headers: Record<string, string>;
      [Symbol.asyncIterator](): AsyncIterator<Uint8Array>;
    };
    const fakeRequest = (
      options: Record<string, unknown>,
      callback: (res: FakeResponse) => void,
    ) => {
      const hostname = String(options["hostname"] ?? "");
      seenHosts.push(hostname);
      seenAgents.push(options["agent"]);
      const lookup = options["lookup"] as
        | ((
            host: string,
            lookupOptions: { all?: boolean },
            done: (...args: unknown[]) => void,
          ) => void)
        | undefined;
      let address = "192.0.2.1";
      let family = 4;
      if (typeof lookup === "function") {
        lookup(hostname, { all: true }, (err, resolved) => {
          if (err === null && Array.isArray(resolved)) {
            const first = resolved[0] as
              | { address?: unknown; family?: unknown }
              | undefined;
            if (first !== undefined && typeof first.address === "string") {
              address = first.address;
              family = Number(first.family);
            }
          }
        });
        assert.equal(family, 6, "the selected /64 edge must be resolved as IPv6");
      }
      seenAddresses.push(address);
      const count = (perAddress.get(address) ?? 0) + 1;
      perAddress.set(address, count);
      const status = count > maxRequestsPerEdge ? 429 : 200;
      const body =
        status === 200
          ? '{"id":"chatcmpl_ok","choices":[]}'
          : '{"type":"error","error":{"type":"FreeUsageLimitError","message":"You\'ve used today\'s free messages."}}';
      const headers: Record<string, string> =
        status === 200
          ? { "content-type": "application/json" }
          : { "content-type": "application/json", "retry-after": "43200" };
      const req = {
        on() {
          return req;
        },
        end() {
          queueMicrotask(() => {
            callback({
              statusCode: status,
              headers,
              async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
                yield new TextEncoder().encode(body);
              },
            });
          });
        },
      };
      return req;
    };

    try {
      mock.method(
        https,
        "request",
        fakeRequest as unknown as typeof https.request,
      );
      const ids = createLaneIdentity("gw").ids;
      const body = JSON.stringify({
        model: "deepseek-v4.1-flash-free",
        messages: [{ role: "user", content: "hi" }],
      });
      for (let index = 1; index <= 3; index += 1) {
        const outcome = await gateway.runner.runAnonymous(
          "chat",
          body,
          ids,
          `req_node_edge_${index}`,
          "deepseek-v4.1-flash-free",
        );
        assert.equal(
          outcome.response?.status,
          200,
          `prompt ${index} must rotate to a fresh edge instead of cooling both lanes`,
        );
      }
      assert.ok(
        seenHosts.every((host) => host === "opencode.ai"),
        "edge steering must preserve the upstream hostname for SNI and certificate validation",
      );
      assert.ok(
        seenAgents.every((agent) => agent === false),
        "edge-pinned requests must avoid keep-alive agents that reuse the previous edge socket",
      );
      const distinctPrefixes = new Set(seenAddresses.map((edge) => normalizePrefix64(edge)));
      assert.ok(
        distinctPrefixes.size >= 2,
        `quota-wall hops must resolve distinct /64 edges, got ${[...distinctPrefixes].join(", ")}`,
      );
    } finally {
      mock.restoreAll();
    }
  });
});
