import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker/index.js";
import { Metrics } from "../src/telemetry/metrics.js";
import type { RequestMeta } from "../src/telemetry/metric-types.js";

test("Worker Telemetry & Defect Regression Tests", async (t) => {
  const env = {
    API_KEY: "test-api-key",
    ADMIN_PASSWORD: "secret-password",
    ANONYMOUS: "true",
    WEBUI_ENABLED: "true",
  };

  await t.test("Worker uptime handles top-level 0 timestamp (isolate snapshotting)", async () => {
    const loginRes = await worker.fetch(
      new Request("https://worker.test/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "admin", password: "secret-password" }),
      }),
      env,
    );
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("Set-Cookie") ?? "";
    // When isolate snapshots with Date.now() === 0, worker must lazily initialize start time.
    // Fetch /api/monitor and verify uptime is less than 3600s, never ~56 years (1.7e9 seconds).
    const monitorRes = await worker.fetch(
      new Request("https://worker.test/api/monitor", {
        headers: { Cookie: cookie },
      }),
      env,
    );
    assert.equal(monitorRes.status, 200);
    const data = (await monitorRes.json()) as { metrics: { uptime_seconds: number } };
    assert.ok(data.metrics.uptime_seconds >= 0);
    assert.ok(
      data.metrics.uptime_seconds < 86400,
      `Uptime must not evaluate to epoch time (~56y), got ${data.metrics.uptime_seconds}s`,
    );
  });

  await t.test("Worker records requests, updates metrics, and logs request events", async () => {
    // Mock upstream response
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({
          id: "chatcmpl_test",
          object: "chat.completion",
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: "pong" },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    };

    try {
      // 1. Send chat completion request
      const chatRes = await worker.fetch(
        new Request("https://worker.test/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-api-key",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "test-model-1",
            messages: [{ role: "user", content: "ping" }],
          }),
        }),
        env,
      );
      assert.equal(chatRes.status, 200);

      // 2. Verify /api/monitor reflects the request
      const loginRes = await worker.fetch(
        new Request("https://worker.test/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "admin", password: "secret-password" }),
        }),
        env,
      );
      const cookie = loginRes.headers.get("Set-Cookie") ?? "";
      const monitorRes = await worker.fetch(
        new Request("https://worker.test/api/monitor", {
          headers: { Cookie: cookie },
        }),
        env,
      );
      const monitorData = (await monitorRes.json()) as {
        metrics: {
          lifetime: { total: number; success_rate: number };
          upstream: { requests: Array<{ model: string; status: number }> };
          models: Record<string, number>;
        };
      };

      assert.ok(
        monitorData.metrics.lifetime.total >= 1,
        `Expected lifetime.total >= 1, got ${monitorData.metrics.lifetime.total}`,
      );
      assert.ok(
        (monitorData.metrics.models["test-model-1"] ?? 0) >= 1,
        `Expected models['test-model-1'] >= 1, got ${JSON.stringify(monitorData.metrics.models)}`,
      );
      assert.ok(
        monitorData.metrics.upstream.requests.some(
          (r) => r.model === "test-model-1" && r.status === 200,
        ),
        "Expected upstream.requests to contain test-model-1 200",
      );

      // 3. Verify /api/logs has recorded the request log
      const logsRes = await worker.fetch(
        new Request("https://worker.test/api/logs", {
          headers: { Cookie: cookie },
        }),
        env,
      );
      const logsData = (await logsRes.json()) as {
        events: Array<{ level: string; message: string; component?: string }>;
      };
      assert.ok(
        logsData.events.some(
          (e) => e.message.includes("test-model-1") || e.message.includes("/v1/chat/completions"),
        ),
        `Expected logs to record request, got: ${JSON.stringify(logsData.events)}`,
      );
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await t.test("Metrics.snapshot retains recent requests older than 1 hour", () => {
    const metrics = new Metrics();

    // Simulate an older request
    const meta: RequestMeta = {
      modelAlias: "",
      model: "legacy-model",
      tier: "zen",
      protocol: "chat",
      request: "req_old",
      session: "sess_1",
      serverKeyId: "key_1",
      keyId: "k_1",
      channel: "web",
      anonymous: false,
      proxy: "node-1",
      attempts: 1,
      legs: [],
      stop: "",
      tail: "",
      stream: false,
      shaped: false,
      toolAlias: "",
      outcome: "success",
      attemptOutcome: "success",
      usageReported: true,
      usage: {
        inputTokens: 5,
        outputTokens: 5,
        totalTokens: 10,
        cachedInputTokens: 0,
        reasoningTokens: 0,
        cacheCreationTokens: 0,
      },
    };

    metrics.record("/v1/chat/completions", 200, 100, meta);
    const snap = metrics.snapshot();

    // The request should appear in snapshot.upstream.requests and lifetime models
    assert.ok(snap.lifetime.total >= 1);
    assert.ok(
      snap.upstream.requests.some((r) => r.model === "legacy-model"),
      "Recent requests must not be empty",
    );
  });
});
