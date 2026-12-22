import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_AAAA_POOL,
  buildEdgeFetchInit,
  createLaneIdentity,
  isValidIPv6Literal,
  mergeEdgePools,
  normalizePrefix64,
  resolveEdgePool,
} from "../src/unlimited/lane.js";
import {
  BLACKLIST_MAX,
  MAX_HOP_TRIES,
  UnlimitedGuard,
  isQuotaWall,
} from "../src/unlimited/guard.js";
import {
  buildDoctorReport,
  isCloudflareEgress,
  probeEgress,
} from "../src/unlimited/doctor.js";
import { forwardWithUnlimitedGuard } from "../src/worker/unlimited.js";
import { sessions } from "../src/worker/session.js";
import worker from "../src/worker/index.js";

describe("unlimited lane (zen-lane)", () => {
  it("normalizes full and compressed IPv6 addresses to /64 prefix", () => {
    // Arrange
    const full = "2606:4700:0010:0000:ac42:ad95:0001:0002";
    const compressed = "2606:4700:10::ac42:ad95";
    const client = "2a09:bac5:1234:5678::1";

    // Act & Assert
    assert.equal(normalizePrefix64(full), "2606:4700:10:0");
    assert.equal(normalizePrefix64(compressed), "2606:4700:10:0");
    assert.equal(normalizePrefix64(client), "2a09:bac5:1234:5678");
  });

  it("resolves live AAAA pool via DoH and filters non-IPv6 records", async () => {
    // Arrange
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          Status: 0,
          Answer: [
            { type: 28, data: "2606:4700:10::ac42:ad95" },
            { type: 28, data: "not-an-ipv6-address; error: timeout" },
            { type: 28, data: "2606:4700:10::6814:2011" },
          ],
        }),
        { status: 200 },
      );

    // Act
    const pool = await resolveEdgePool(mockFetch);

    // Assert
    assert.deepEqual(pool, [
      "2606:4700:10::6814:2011",
      "2606:4700:10::ac42:ad95",
    ]);
  });

  it("falls back to DEFAULT_AAAA_POOL when DoH fails", async () => {
    // Arrange
    const failingFetch: typeof fetch = async () => {
      throw new Error("network down");
    };

    // Act
    const pool = await resolveEdgePool(failingFetch);

    // Assert
    assert.deepEqual(pool, [...DEFAULT_AAAA_POOL]);
  });

  it("creates a fresh lane identity with 32-hex machineId and 40-hex project", () => {
    // Arrange & Act
    const first = createLaneIdentity("worker");
    const second = createLaneIdentity("worker");

    // Assert
    assert.match(first.ids.session, /^ses_[0-9a-f]{12}[0-9A-Za-z]{14}$/);
    assert.match(first.ids.message, /^msg_[0-9a-f]{12}[0-9A-Za-z]{14}$/);
    assert.match(first.ids.project, /^[0-9a-f]{40}$/);
    assert.match(first.machineId, /^[0-9a-f]{32}$/);
    assert.notEqual(first.ids.session, second.ids.session);
    assert.notEqual(first.machineId, second.machineId);
  });

  it("attaches Cloudflare cf.resolveOverride to RequestInit", () => {
    // Arrange
    const base: RequestInit = { method: "POST", body: "{}" };

    // Act
    const withEdge = buildEdgeFetchInit(base, "2606:4700:10::ac42:ad95");

    // Assert
    assert.equal(withEdge.method, "POST");
    assert.deepEqual((withEdge as Record<string, unknown>)["cf"], {
      resolveOverride: "2606:4700:10::ac42:ad95",
    });
  });

  it("default pool spans thousands of distinct valid /64 prefixes", () => {
    const prefixes = new Set<string>();
    for (const edge of DEFAULT_AAAA_POOL) {
      assert.equal(isValidIPv6Literal(edge), true, `${edge} must be a valid IPv6 literal`);
      prefixes.add(normalizePrefix64(edge));
    }
    assert.equal(prefixes.size, DEFAULT_AAAA_POOL.length, "every pool edge must have a unique /64");
    assert.ok(DEFAULT_AAAA_POOL.length >= 1000, `expected a wide pool, got ${DEFAULT_AAAA_POOL.length}`);
    assert.equal(DEFAULT_AAAA_POOL[0], "2606:4700:10::ac42:ad95");
  });

  it("mergeEdgePools keeps the canonical edges first, dedupes by /64, and drops malformed values", () => {
    const merged = mergeEdgePools(
      ["2606:4700::6812:b42", "2a06:98c0::/112b0c:1", "2606:4700::6812:a42"],
      ["2606:4700:10::ac42:ad95", "2400:cb00:0:0::1"],
    );
    assert.deepEqual(merged, [
      "2606:4700::6812:b42",
      "2606:4700:10::ac42:ad95",
      "2400:cb00:0:0::1",
    ]);
  });
});

describe("unlimited guard (zen-guard & zen-hop)", () => {
  it("does not call crypto.getRandomValues during UnlimitedGuard construction (Cloudflare Worker global scope safety)", () => {
    // Arrange
    const originalGetRandomValues = crypto.getRandomValues.bind(crypto);
    let randomCalledInConstructor = false;
    crypto.getRandomValues = ((array: ArrayBufferView) => {
      randomCalledInConstructor = true;
      return originalGetRandomValues(array as unknown as Parameters<typeof originalGetRandomValues>[0]);
    }) as typeof crypto.getRandomValues;

    try {
      // Act
      const guard = new UnlimitedGuard(["2606:4700:10::ac42:ad95"]);
      // Assert: constructor must not touch crypto.getRandomValues
      assert.equal(randomCalledInConstructor, false);

      // Calling current() inside a handler lazily initializes the identity
      const lane = guard.current();
      assert.equal(randomCalledInConstructor, true);
      assert.equal(lane.edge, "2606:4700:10::ac42:ad95");
    } finally {
      crypto.getRandomValues = originalGetRandomValues;
    }
  });

  it("detects quota walls from status and body text", () => {
    // Arrange & Act & Assert
    assert.equal(isQuotaWall(429, ""), true);
    assert.equal(isQuotaWall(403, '{"error":"FreeTierError: QuotaExceeded"}'), true);
    assert.equal(isQuotaWall(200, 'event: error\ndata: {"message":"Free usage limit reached"}\n\n'), true);
    assert.equal(isQuotaWall(200, '{"id":"chatcmpl_1","choices":[]}'), false);
    assert.equal(isQuotaWall(400, '{"error":"model is required"}'), false);
  });

  it("blacklists /64 blocks, detects burned addresses in same /64, and caps at BLACKLIST_MAX", () => {
    // Arrange
    const guard = new UnlimitedGuard(["2606:4700:10::ac42:ad95", "2a09:bac5:100:200::1"]);

    // Act
    guard.blacklistAdd("2606:4700:10::ac42:ad95");

    // Assert — different interface ID in same /64 is recognized as burnt
    assert.equal(guard.isBurnt("2606:4700:10::9999:1111"), true);
    assert.equal(guard.isBurnt("2a09:bac5:100:200::2"), false);

    // Cap at BLACKLIST_MAX: pre-fill the internal list at capacity, then add
    // one more prefix and confirm the oldest entry is dropped.
    const internal = guard as unknown as { blacklist: string[] };
    internal.blacklist = Array.from(
      { length: BLACKLIST_MAX },
      (_, i) => `2a09:bac5:${i.toString(16)}:2`,
    );
    guard.blacklistAdd("2606:4700:10::ac42:ad95");
    const snapshot = guard.snapshot();
    assert.equal(snapshot.blacklist.length, BLACKLIST_MAX);
    assert.equal(snapshot.blacklist.includes("2a09:bac5:0:2"), false);
  });

  it("recycles oldest /64 block when every block in pool is blacklisted", () => {
    // Arrange
    const pool = [
      "2606:4700:1::1",
      "2606:4700:2::1",
    ];
    const guard = new UnlimitedGuard(pool);
    guard.blacklistAdd("2606:4700:1::1");
    guard.blacklistAdd("2606:4700:2::1");

    // Act
    const hopped = guard.hop(pool);

    // Assert
    assert.equal(hopped.edge, "2606:4700:1::1");
    assert.equal(guard.snapshot().hops, 1);
  });

  it("auto-hops on QuotaExceeded up to MAX_HOP_TRIES until a clean lane succeeds", async () => {
    // Arrange
    const pool = [
      "2606:4700:1::1",
      "2606:4700:2::1",
      "2606:4700:3::1",
    ];
    const guard = new UnlimitedGuard(pool);
    const seenSessions: string[] = [];
    let calls = 0;

    // Act
    const result = await guard.executeWithGuard(async (lane) => {
      calls += 1;
      seenSessions.push(lane.ids.session);
      if (calls < 3) {
        return {
          status: 429,
          bodyPreview: '{"error":"QuotaExceeded: Free usage limit reached"}',
          value: "walled",
        };
      }
      return {
        status: 200,
        bodyPreview: "",
        value: "ok",
      };
    });

    // Assert
    // The default edge pool is far larger than the per-request hop budget.
    assert.ok(DEFAULT_AAAA_POOL.length >= MAX_HOP_TRIES);
    assert.equal(calls, 3);
    assert.equal(result.value, "ok");
    assert.equal(guard.snapshot().hops, 2);
    assert.equal(new Set(seenSessions).size, 3);
  });
});

describe("unlimited doctor & leak-guard", () => {
  it("recognizes Cloudflare WARP IPv6 and IPv4 ranges", () => {
    assert.equal(isCloudflareEgress("2606:4700:10::ac42:ad95"), true);
    assert.equal(isCloudflareEgress("2a09:bac5:39c8:1dc2::2ef:3b"), true);
    assert.equal(isCloudflareEgress("2001:db8:1234::1"), false);
  });

  it("builds a complete doctor health report", async () => {
    // Arrange
    const guard = new UnlimitedGuard(["2606:4700:10::ac42:ad95"]);
    const mockFetch: typeof fetch = async () =>
      new Response("2a09:bac5:1234:5678::1", { status: 200 });

    // Act
    const egress = await probeEgress(mockFetch);
    const report = await buildDoctorReport(guard, mockFetch, "cloudflare-worker");

    // Assert
    assert.equal(egress.isCloudflare, true);
    assert.equal(egress.prefix64, "2a09:bac5:1234:5678");
    assert.equal(report.status, "ok");
    assert.equal(report.runtime, "cloudflare-worker");
    assert.equal(report.egress.isCloudflare, true);
  });
});

describe("Cloudflare Worker unlimited endpoints & forwarding", () => {
  it("serves GET /v1/unlimited/doctor and POST /v1/unlimited/hop", async () => {
    // Arrange
    const env = {};

    // Act
    const hopRes = await worker.fetch(
      new Request("https://worker.example/v1/unlimited/hop", { method: "POST" }),
      env,
    );
    const hopBody = (await hopRes.json()) as Record<string, unknown>;

    const docRes = await worker.fetch(
      new Request("https://worker.example/v1/unlimited/doctor", { method: "GET" }),
      env,
    );
    const docBody = (await docRes.json()) as Record<string, unknown>;

    // Assert
    assert.equal(hopRes.status, 200);
    assert.equal(typeof hopBody["new_edge"], "string");
    assert.equal(typeof hopBody["hops"], "number");
    assert.equal(docRes.status, 200);
    assert.equal(docBody["runtime"], "cloudflare-worker");
  });

  it("auto-rotates edge and identity when Worker forward hits a 429 quota wall", async () => {
    // Arrange
    let attempts = 0;
    const seenUrls: string[] = [];
    const seenAuth: string[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      attempts += 1;
      seenUrls.push(typeof input === "string" ? input : input.toString());
      const headers = new Headers(init?.headers);
      seenAuth.push(headers.get("authorization") ?? "");
      if (attempts === 1) {
        return new Response('{"error":"QuotaExceeded: Free usage limit reached"}', {
          status: 429,
        });
      }
      return new Response('{"id":"chatcmpl_ok","choices":[]}', {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const initial = createLaneIdentity("worker").ids;

    // Act
    const response = await forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "glm-5.3", messages: [{ role: "user", content: "hi" }] },
      initial,
      { "Access-Control-Allow-Origin": "*" },
      mockFetch,
    );
    const body = (await response.json()) as Record<string, unknown>;

    // Assert
    assert.equal(response.status, 200);
    assert.equal(attempts, 2);
    assert.equal(seenAuth[0], "Bearer public");
    assert.equal(seenAuth[1], "Bearer public");
    assert.notEqual(seenUrls[0], seenUrls[1]);
    assert.equal(body["id"], "chatcmpl_ok");
    assert.equal(typeof response.headers.get("x-opencode-edge"), "string");
  });

  it("collapses SSE stream into JSON when downstream requests stream: false", async () => {
    // Arrange
    const ssePayload = [
      'data: {"id":"chatcmpl_sse","object":"chat.completion.chunk","created":1794000000,"model":"beam-free","choices":[{"index":0,"delta":{"role":"assistant","content":"Hello "},"finish_reason":null}]}',
      "",
      'data: {"id":"chatcmpl_sse","object":"chat.completion.chunk","created":1794000000,"model":"beam-free","choices":[{"index":0,"delta":{"content":"world"},"finish_reason":"stop"}]}',
      "",
      "data: [DONE]",
      "",
    ].join("\n");
    const mockFetch: typeof fetch = async () =>
      new Response(ssePayload, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    const initial = createLaneIdentity("worker").ids;

    // Act
    const response = await forwardWithUnlimitedGuard(
      {},
      "chat",
      { model: "beam-free", stream: false, messages: [{ role: "user", content: "hi" }] },
      initial,
      {},
      mockFetch,
    );
    const body = (await response.json()) as Record<string, unknown>;
    const choices = body["choices"] as Record<string, unknown>[];
    const msg = choices[0]?.["message"] as Record<string, unknown>;

    // Assert
    assert.equal(response.status, 200);
    assert.equal(msg["content"], "Hello world");
  });

  it("serves Worker control panel login, session, and monitor endpoints with customizable path & password", async () => {
    // Arrange
    const env = {
      ADMIN_USERNAME: "custom-admin",
      ADMIN_PASSWORD: "secret-password",
      WEBUI_PATH: "/control-panel",
    };

    // 1. Root / returns API status when WEBUI_PATH is customized
    const rootRes = await worker.fetch(new Request("https://worker.example/"), env);
    assert.equal(rootRes.status, 200);
    const rootJson = (await rootRes.json()) as Record<string, unknown>;
    assert.equal(rootJson["name"], "OpenCode2API");

    // 2. /control-panel, /control-panel/dashboard, and /control-panel/models serve the HTML WebUI
    const panelRes = await worker.fetch(new Request("https://worker.example/control-panel"), env);
    assert.equal(panelRes.status, 200);
    assert.match(await panelRes.text(), /<title>OpenCode2API Control Panel/);

    const dashboardRes = await worker.fetch(new Request("https://worker.example/control-panel/dashboard"), env);
    assert.equal(dashboardRes.status, 200);
    assert.match(await dashboardRes.text(), /<title>OpenCode2API Control Panel/);

    const modelsRes = await worker.fetch(new Request("https://worker.example/control-panel/models"), env);
    assert.equal(modelsRes.status, 200);
    assert.match(await modelsRes.text(), /<title>OpenCode2API Control Panel/);

    // 3. Unauthenticated /api/auth/session returns 401
    const unauthSession = await worker.fetch(new Request("https://worker.example/api/auth/session"), env);
    assert.equal(unauthSession.status, 401);

    // 4. Failed login returns 401
    const failedLogin = await worker.fetch(
      new Request("https://worker.example/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "custom-admin", password: "wrong-password" }),
      }),
      env,
    );
    assert.equal(failedLogin.status, 401);

    // 5. Successful login returns 200 and Set-Cookie
    const loginRes = await worker.fetch(
      new Request("https://worker.example/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "custom-admin", password: "secret-password" }),
      }),
      env,
    );
    assert.equal(loginRes.status, 200);
    const cookieHeader = loginRes.headers.get("Set-Cookie");
    assert.match(cookieHeader ?? "", /opencode_admin_session=/);
    assert.match(cookieHeader ?? "", /Max-Age=28800/);
    const loginJson = (await loginRes.json()) as Record<string, unknown>;
    assert.equal(loginJson["success"], true);
    assert.equal(typeof loginJson["csrf_token"], "string");

    // 6. Authenticated session returns username and csrf_token with 8-hour TTL
    const authSession = await worker.fetch(
      new Request("https://worker.example/api/auth/session", {
        headers: { Cookie: cookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(authSession.status, 200);
    const sessionJson = (await authSession.json()) as Record<string, unknown>;
    assert.equal(sessionJson["username"], "custom-admin");
    assert.ok(
      typeof sessionJson["ttl"] === "number" && (sessionJson["ttl"] as number) > 7200,
      "session ttl must be 8 hours (> 7200s)",
    );

    // 6b. Cloudflare isolate cold-start / restart simulation: in-memory map cleared
    sessions.clear();
    const restartedSession = await worker.fetch(
      new Request("https://worker.example/api/auth/session", {
        headers: { Cookie: cookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(restartedSession.status, 200, "session must survive isolate restart / cold-start");
    const restartedJson = (await restartedSession.json()) as Record<string, unknown>;
    assert.equal(restartedJson["username"], "custom-admin");

    // 7. /api/monitor returns valid overview metrics
    const monitorRes = await worker.fetch(
      new Request("https://worker.example/api/monitor", {
        headers: { Cookie: cookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(monitorRes.status, 200);
    const monitorJson = (await monitorRes.json()) as Record<string, unknown>;
    assert.ok(monitorJson["metrics"]);
    assert.ok(monitorJson["worker"]);
    const monitorConnection = monitorJson["connection"] as Record<string, unknown>;
    assert.equal(monitorConnection["endpoint"], "https://worker.example");
    assert.equal(monitorConnection["api_key"], "");
    const metricsObj = monitorJson["metrics"] as Record<string, unknown>;
    assert.ok(
      typeof metricsObj["uptime_seconds"] === "number" &&
      (metricsObj["uptime_seconds"] as number) < 3600,
      "worker uptime_seconds must start from worker initialization, not epoch seconds",
    );

    // 8. PUT /api/account updates credentials and returns fresh session
    const accountRes = await worker.fetch(
      new Request("https://worker.example/api/account", {
        method: "PUT",
        headers: {
          Cookie: cookieHeader ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: "secret-password",
          username: "worker-admin-2",
          new_password: "new-secret-password",
        }),
      }),
      env,
    );
    assert.equal(accountRes.status, 200);
    const accountJson = (await accountRes.json()) as Record<string, unknown>;
    assert.equal(accountJson["updated"], true);
    assert.equal(accountJson["username"], "worker-admin-2");
    const newCookieHeader = accountRes.headers.get("Set-Cookie");
    assert.match(newCookieHeader ?? "", /opencode_admin_session=/);
    assert.match(newCookieHeader ?? "", /Max-Age=28800/);

    // 9. Login with new credentials succeeds
    const newLoginRes = await worker.fetch(
      new Request("https://worker.example/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "worker-admin-2", password: "new-secret-password" }),
      }),
      env,
    );
    assert.equal(newLoginRes.status, 200);

    // 10. POST /api/models/sync manual refresh
    const syncRes = await worker.fetch(
      new Request("https://worker.example/api/models/sync", {
        method: "POST",
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(syncRes.status, 200);
    const syncJson = (await syncRes.json()) as Record<string, unknown>;
    assert.equal(syncJson["synced"], true);

    // 11. GET /api/debug/models includes both model and id fields, and full catalog stats
    const debugModelsRes = await worker.fetch(
      new Request("https://worker.example/api/debug/models", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(debugModelsRes.status, 200);
    const modelsJson = (await debugModelsRes.json()) as {
      models: Array<Record<string, unknown>>;
      catalog: { zen: number; go: number; total: number; exposed: number };
    };
    assert.ok(modelsJson.models.length > 0);
    assert.ok(modelsJson.models[0]?.model, "entry must have model property");
    assert.ok(modelsJson.models[0]?.id, "entry must have id property");
    assert.ok(typeof modelsJson.catalog?.zen === "number", "catalog.zen must be a number");
    assert.ok(typeof modelsJson.catalog?.go === "number", "catalog.go must be a number");
    assert.ok(typeof modelsJson.catalog?.total === "number", "catalog.total must be a number");
    assert.ok(typeof modelsJson.catalog?.exposed === "number", "catalog.exposed must be a number");

    // 12. GET /api/config includes retry, prefer, logging and models.refresh_seconds
    const configRes = await worker.fetch(
      new Request("https://worker.example/api/config", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(configRes.status, 200);
    const configJson = (await configRes.json()) as Record<string, unknown>;
    const retryObj = configJson["retry"] as Record<string, unknown>;
    assert.ok(retryObj && typeof retryObj["max_attempts"] === "number", "retry.max_attempts must be defined");
    assert.ok(configJson["prefer"], "prefer must be defined");
    assert.ok(configJson["logging"], "logging must be defined");

    // 12b. PUT /api/config updates configuration
    const saveCfgRes = await worker.fetch(
      new Request("https://worker.example/api/config", {
        method: "PUT",
        headers: {
          Cookie: newCookieHeader ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ logging: { level: "debug" } }),
      }),
      env,
    );
    assert.equal(saveCfgRes.status, 200);
    const saveCfgJson = (await saveCfgRes.json()) as Record<string, unknown>;
    assert.equal(saveCfgJson["applied"], true);

    // 13. GET /api/rotation is removed and returns 404
    const rotationRes = await worker.fetch(
      new Request("https://worker.example/api/rotation", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(rotationRes.status, 404);

    // 13c. GET /api/model-quotas returns Go accounts and subscription note
    const quotaRes = await worker.fetch(
      new Request("https://worker.example/api/model-quotas", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(quotaRes.status, 200);
    const quotaJson = (await quotaRes.json()) as Record<string, unknown>;
    assert.ok(Array.isArray(quotaJson["accounts"]), "accounts must be an array");
    assert.equal(quotaJson["scope"], "shared_subscription");
    assert.ok(typeof quotaJson["note"] === "string", "note must be a string");

    // 13d. POST /api/debug/inference runs test inference through unlimited guard
    const inferenceRes = await worker.fetch(
      new Request("https://worker.example/api/debug/inference", {
        method: "POST",
        headers: {
          Cookie: newCookieHeader ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          protocol: "chat",
          request: { model: "beam-free", messages: [{ role: "user", content: "hi" }] },
        }),
      }),
      env,
    );
    assert.equal(inferenceRes.status, 200);
    const inferenceJson = (await inferenceRes.json()) as Record<string, unknown>;
    assert.ok("ok" in inferenceJson, "must return ok boolean");
    assert.ok(typeof inferenceJson["duration_ms"] === "number", "must return duration_ms");
    assert.ok(typeof inferenceJson["request_id"] === "string", "must return request_id");

    // 14. GET /api/logs and /api/logs/stream
    const logsRes = await worker.fetch(
      new Request("https://worker.example/api/logs", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(logsRes.status, 200);
    const logsJson = (await logsRes.json()) as Record<string, unknown>;
    assert.ok(Array.isArray(logsJson["events"]), "logs events must be an array");

    const streamRes = await worker.fetch(
      new Request("https://worker.example/api/logs/stream", {
        headers: { Cookie: newCookieHeader ?? "" },
      }),
      env,
    );
    assert.equal(streamRes.status, 200);
    assert.match(streamRes.headers.get("Content-Type") ?? "", /text\/event-stream/);
  });
});
