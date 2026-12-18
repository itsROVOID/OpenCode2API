import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Metrics } from "../src/telemetry/metrics.js";
import { LogBroker } from "../src/telemetry/log-broker.js";
import { SessionStore } from "../src/server/admin/session.js";
import { ServerStateManager } from "../src/server/state-store.js";
import {
  sessions as workerSessions,
  parseCookies,
  getValidSession,
  createSignedSessionToken,
  getSessionSecret,
  setDynamicCredentials,
} from "../src/worker/session.js";
import {
  handleAdminSetup,
  handleAdminLogin,
  handleAdminSession,
} from "../src/worker/admin.js";
import { handleAdminAccount } from "../src/worker/admin-account.js";
import { handleAdminDebugInference } from "../src/worker/admin-inference.js";
import { addWorkerLog, exportWorkerLogsState, restoreWorkerLogsState } from "../src/worker/admin-logs.js";
import { getWorkerMetrics } from "../src/worker/admin.js";
import {
  ensureWorkerStateLoaded,
  saveWorkerState,
  resetWorkerStateCache,
  type WorkerKVNamespace,
} from "../src/worker/state-store.js";

function extractCookie(setCookieHeaders: string[], name: string): string {
  for (const header of setCookieHeaders) {
    const first = header.split(";")[0] ?? "";
    const eq = first.indexOf("=");
    if (eq !== -1 && first.slice(0, eq).trim() === name) {
      return first.slice(eq + 1).trim();
    }
  }
  return "";
}

function getSetCookies(headers: Headers): string[] {
  const anyHeaders = headers as unknown as { getSetCookie?: () => string[] };
  if (typeof anyHeaders.getSetCookie === "function") {
    return anyHeaders.getSetCookie();
  }
  const raw = headers.get("set-cookie");
  return raw ? [raw] : [];
}

describe("Regression: Worker session stability across isolate cold-starts", () => {
  const cors = { "Access-Control-Allow-Origin": "*" };

  it("parseCookies handles '=' inside cookie values and malformed percent-encoding", () => {
    const parsed = parseCookies(
      "cf_clearance=abc=def==; broken=%E0%A4%A; opencode_admin_session=tok123.sig456",
    );
    assert.equal(parsed["cf_clearance"], "abc=def==");
    assert.equal(parsed["broken"], "%E0%A4%A");
    assert.equal(parsed["opencode_admin_session"], "tok123.sig456");
  });

  it("keeps setup session valid after isolate cold-start (no in-memory dynamicPassword)", async () => {
    const env: Record<string, string | undefined> = {
      SESSION_SECRET: "test-secret-123",
    };

    const setupReq = new Request("https://proxy.example.com/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "alice", password: "super-secret-password" }),
    });
    const setupRes = await handleAdminSetup(setupReq, env, cors);
    assert.equal(setupRes.status, 200);

    const cookies = getSetCookies(setupRes.headers);
    const sessionCookie = extractCookie(cookies, "opencode_admin_session");
    const credCookie = extractCookie(cookies, "opencode_admin_cred");
    assert.ok(sessionCookie, "setup must issue session cookie");
    assert.ok(credCookie, "setup must issue cred cookie");

    // Simulate Cloudflare Worker isolate cold-start: wipe in-memory sessions & dynamicPassword
    workerSessions.clear();
    setDynamicCredentials("", "", "");
    // Note: even if dynamicPassword is lost on cold start, credCookie restores dynamicPasswordHash.
    const cookieHeader = `opencode_admin_session=${sessionCookie}; opencode_admin_cred=${credCookie}`;

    const sessionReq = new Request("https://proxy.example.com/api/auth/session", {
      method: "GET",
      headers: { cookie: cookieHeader },
    });
    const sessionRes = handleAdminSession(sessionReq, env, cors);
    assert.equal(
      sessionRes.status,
      200,
      "session must remain valid after cold-start using credCookie + sessionCookie",
    );
  });

  it("keeps env-configured session valid in admin-inference and admin-account without cache", async () => {
    workerSessions.clear();
    setDynamicCredentials("", "", "");
    const env: Record<string, string | undefined> = {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "env-password-123",
      SESSION_SECRET: "env-session-secret",
    };

    const loginReq = new Request("https://proxy.example.com/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "env-password-123" }),
    });
    const loginRes = await handleAdminLogin(loginReq, env, cors);
    assert.equal(loginRes.status, 200);

    const sessionCookie = extractCookie(getSetCookies(loginRes.headers), "opencode_admin_session");
    assert.ok(sessionCookie);

    // Simulate cold-start: clear in-memory session map
    workerSessions.clear();

    // admin-inference with missing model should return 400 (authenticated), NOT 401!
    const inferReq = new Request("https://proxy.example.com/api/debug/inference", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `opencode_admin_session=${sessionCookie}`,
      },
      body: JSON.stringify({ protocol: "chat", request: {} }),
    });
    const inferRes = await handleAdminDebugInference(inferReq, env as never, cors);
    assert.notEqual(
      inferRes.status,
      401,
      "handleAdminDebugInference must pass env to getValidSession and stay authenticated on cold isolate",
    );

    // Clear again and test handleAdminAccount with wrong current_password -> should be 403, NOT 401
    workerSessions.clear();
    const accReq = new Request("https://proxy.example.com/api/account", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        cookie: `opencode_admin_session=${sessionCookie}`,
      },
      body: JSON.stringify({ current_password: "wrong-password" }),
    });
    const accRes = await handleAdminAccount(accReq, env, cors);
    assert.equal(
      accRes.status,
      403,
      "handleAdminAccount must pass env to getValidSession and return 403 on wrong password, not 401",
    );
  });

  it("getSessionSecret is deterministic when dynamicPassword is absent vs present", () => {
    const env = { SESSION_SECRET: "sec" };
    const secretA = getSessionSecret(env);
    const token = createSignedSessionToken("admin", "csrf1", Date.now() + 60_000, secretA);
    const parsed = getValidSession(
      new Request("https://proxy.example.com/api/auth/session", {
        headers: { cookie: `opencode_admin_session=${token}` },
      }),
      env,
    );
    assert.ok(parsed);
  });
});

describe("Regression: Local Metrics, LogBroker & ServerStateManager persistence", () => {
  it("auto-marks ServerStateManager dirty when metrics or logs are recorded", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "opencode2api-dirty-"));
    const statePath = join(tempDir, "config.json.state.json");
    try {
      const sessions = new SessionStore();
      const metrics = new Metrics();
      const logs = new LogBroker(100);
      const manager = new ServerStateManager(statePath, {
        sessions,
        metrics,
        logs,
      });

      assert.equal(manager.isDirty(), false);
      metrics.record("/v1/chat/completions", 200, 42, undefined);
      assert.equal(
        manager.isDirty(),
        true,
        "recording a metric must mark ServerStateManager dirty for periodic save",
      );

      await manager.saveNow();
      assert.equal(manager.isDirty(), false);

      logs.publish({
        sequence: 0,
        time: new Date().toISOString(),
        level: "info",
        message: "persisted log",
        component: "test",
        fields: {},
      });
      assert.equal(
        manager.isDirty(),
        true,
        "publishing a log must mark ServerStateManager dirty for periodic save",
      );
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("persists lifetimeModels, started_at, and recent buckets in Metrics", () => {
    const original = new Metrics();
    original.record("/v1/chat/completions", 200, 120, {
      modelAlias: "big-pickle",
      model: "big-pickle",
      tier: "zen",
      protocol: "chat",
      request: "req_1",
      session: "ses_1",
      keyId: "",
      channel: "anonymous",
      anonymous: true,
      proxy: "direct",
      attempts: 1,
      legs: [],
      stop: "stop",
      tail: "",
      stream: false,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: {
        inputTokens: 5,
        outputTokens: 10,
        totalTokens: 15,
        cachedInputTokens: 0,
        cacheCreationTokens: 0,
        reasoningTokens: 0,
      },
      usageReported: true,
      attemptOutcome: "success",
      outcome: "success",
    });

    const exported = original.exportState();
    const restored = new Metrics();
    restored.restoreState(exported);

    const snap = restored.snapshot();
    assert.equal(
      snap.models["big-pickle"],
      1,
      "restored snapshot must preserve model invocation counts",
    );
    assert.ok(
      snap.last_hour.total >= 1,
      "restored snapshot must preserve last_hour bucket counts",
    );
    assert.equal(
      snap.started_at,
      original.snapshot().started_at,
      "restored snapshot must preserve started_at",
    );
  });
});

describe("Regression: Cloudflare Worker persistent telemetry and logs", () => {
  it("persists and restores Worker metrics and logs across isolate resets via KV", async () => {
    const kvStore = new Map<string, string>();
    const mockKV: WorkerKVNamespace = {
      async get(key: string) {
        const raw = kvStore.get(key);
        return raw ? JSON.parse(raw) : null;
      },
      async put(key: string, value: string) {
        kvStore.set(key, value);
      },
    };
    const env = { STATE_KV: mockKV };

    resetWorkerStateCache();
    const metrics = getWorkerMetrics();
    metrics.record("/v1/chat/completions", 200, 95, {
      modelAlias: "beam-free",
      model: "beam-free",
      tier: "zen",
      protocol: "chat",
      request: "req_cf_1",
      session: "ses_cf_1",
      keyId: "",
      channel: "worker",
      anonymous: true,
      proxy: "cloudflare-worker",
      attempts: 1,
      legs: [],
      stop: "stop",
      tail: "",
      stream: false,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: undefined,
      usageReported: false,
      attemptOutcome: "success",
      outcome: "success",
    });
    addWorkerLog("info", "worker request persisted", "router");
    const seqBefore = exportWorkerLogsState().next;
    const totalBefore = metrics.snapshot().lifetime.total;

    await saveWorkerState(env);
    assert.ok(kvStore.size > 0, "state must be written to KV");

    // Simulate cold isolate: wipe in-memory metrics and logs
    resetWorkerStateCache();
    metrics.restoreState({
      total: 0,
      success: 0,
      errors: 0,
      lifetimeModels: {},
      recentRequests: [],
      recentAttempts: [],
      buckets: [],
      attemptBuckets: [],
    });
    restoreWorkerLogsState({ next: 1, buffer: [] });
    assert.equal(metrics.snapshot().models["beam-free"], undefined);
    assert.equal(exportWorkerLogsState().buffer.length, 0);

    await ensureWorkerStateLoaded(env, true);
    const snapAfter = getWorkerMetrics().snapshot();
    const logsAfter = exportWorkerLogsState();

    assert.equal(snapAfter.lifetime.total, totalBefore);
    assert.ok((snapAfter.models["beam-free"] ?? 0) >= 1);
    assert.equal(logsAfter.next, seqBefore);
    assert.ok(logsAfter.buffer.some((e) => e.message === "worker request persisted"));
  });

  it("renews Worker session cookie when remaining TTL is below half", () => {
    workerSessions.clear();
    setDynamicCredentials("", "", "");
    const env = {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "secret-password",
      SESSION_SECRET: "renew-secret",
    };
    const secret = getSessionSecret(env);
    // Token with 1 hour left (< 4 hours half-TTL)
    const token = createSignedSessionToken("admin", "csrf-old", Date.now() + 3600_000, secret);
    const req = new Request("https://proxy.example.com/api/auth/session", {
      method: "GET",
      headers: { cookie: `opencode_admin_session=${token}` },
    });
    const res = handleAdminSession(req, env, { "Access-Control-Allow-Origin": "*" });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get("Set-Cookie") ?? "";
    assert.match(setCookie, /opencode_admin_session=/);
    assert.match(setCookie, /Secure/);
  });
});

describe("Regression: Local SessionStore sliding renewal", () => {
  it("extends session expiry on renew() and marks state dirty", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "opencode2api-renew-"));
    const statePath = join(tempDir, "config.json.state.json");
    try {
      const sessions = new SessionStore();
      const manager = new ServerStateManager(statePath, { sessions });
      const { token } = sessions.create("admin", "v1", 10);
      await manager.saveNow();
      assert.equal(manager.isDirty(), false);

      const before = sessions.get(token)?.expires ?? 0;
      const renewed = sessions.renew(token, 480);
      assert.ok(renewed);
      assert.ok(renewed.expires > before, "renew() must extend session expiry");
      assert.equal(manager.isDirty(), true, "renew() must mark ServerStateManager dirty");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});

