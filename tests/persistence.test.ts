import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { normalizeConfig } from "../src/config/normalize.js";
import { SessionStore, DEFAULT_SESSION_TTL_MINUTES } from "../src/server/admin/session.js";
import { Metrics } from "../src/telemetry/metrics.js";
import { LogBroker } from "../src/telemetry/log-broker.js";
import { ServerStateManager } from "../src/server/state-store.js";

describe("8-hour session TTL & configuration", () => {
  it("defaults to at most 8 hours (480 minutes)", () => {
    assert.ok(
      DEFAULT_SESSION_TTL_MINUTES <= 480,
      `expected DEFAULT_SESSION_TTL_MINUTES <= 480, got ${DEFAULT_SESSION_TTL_MINUTES}`,
    );
    assert.ok(
      DEFAULT_CONFIG.webui.session_ttl_minutes <= 480,
      `expected DEFAULT_CONFIG.webui.session_ttl_minutes <= 480, got ${DEFAULT_CONFIG.webui.session_ttl_minutes}`,
    );
  });

  it("normalizes a 30-day session TTL without error", () => {
    const raw = {
      ...DEFAULT_CONFIG,
      server_keys: ["sk-test-local-key-12345"],
      zen_keys: ["sk-zen-upstream-key"],
      webui: {
        ...DEFAULT_CONFIG.webui,
        password: "secure-admin-password",
        session_ttl_minutes: 43200,
      },
    };
    const normalized = normalizeConfig(raw, "test");
    assert.equal(normalized.webui.session_ttl_minutes, 43200);
  });
});

describe("SessionStore persistence across restarts", () => {
  it("persists sessions and restores them after restart", () => {
    const original = new SessionStore();
    const { token, csrf } = original.create("admin", "v1", 43200);
    assert.ok(token);

    const snapshot = (original as unknown as { exportState: () => Record<string, unknown> }).exportState();
    assert.ok(snapshot);

    const restarted = new SessionStore();
    (restarted as unknown as { restoreState: (s: Record<string, unknown>) => void }).restoreState(snapshot);

    const session = restarted.get(token);
    assert.ok(session !== undefined, "session must exist after restart");
    assert.equal(session.username, "admin");
    assert.equal(session.csrf, csrf);
  });

  it("prunes expired sessions on restore", () => {
    // Create an already-expired session in export state
    const snapshot = {
      expiredKey: {
        username: "admin",
        authVersion: "v1",
        csrf: "test",
        expires: Date.now() - 1000,
      },
    };

    const restarted = new SessionStore();
    (restarted as unknown as { restoreState: (s: Record<string, unknown>) => void }).restoreState(snapshot);
    assert.equal(restarted.count(), 0);
  });
});

describe("Metrics persistence across restarts", () => {
  it("persists counters, recent requests, and token counts", () => {
    const original = new Metrics();
    original.record("/v1/chat/completions", 200, 150, {
      modelAlias: "gpt-4o",
      model: "gpt-4o",
      tier: "zen",
      protocol: "chat",
      request: "req_123",
      session: "ses_abc",
      keyId: "key_1",
      channel: "zen",
      anonymous: false,
      proxy: "direct",
      attempts: 1,
      legs: [],
      stop: "stop",
      tail: "",
      stream: false,
      serverKeyId: "sk_admin",
      shaped: false,
      toolAlias: "",
      usage: {
        inputTokens: 10,
        outputTokens: 20,
        totalTokens: 30,
        cachedInputTokens: 0,
        cacheCreationTokens: 0,
        reasoningTokens: 0,
      },
      usageReported: true,
      attemptOutcome: "success",
      outcome: "",
    });

    original.recordAttempt({
      time: new Date().toISOString(),
      request_id: "req_123",
      model: "gpt-4o",
      tier: "zen",
      attempt: 1,
      key_id: "key_1",
      channel: "zen",
      anonymous: false,
      proxy_node: "direct",
      status: 200,
      duration_ms: 150,
      success: true,
      outcome: "success",
    });

    const snapshot = (original as unknown as { exportState: () => unknown }).exportState();
    assert.ok(snapshot);

    const restarted = new Metrics();
    (restarted as unknown as { restoreState: (s: unknown) => void }).restoreState(snapshot);

    const state = restarted.snapshot();
    assert.equal(state.lifetime.total, 1);
    assert.equal(state.lifetime.success, 1);
    assert.equal(state.lifetime.errors, 0);
    assert.equal(state.usage.lifetime.tokens.total_tokens, 30);
    assert.equal(state.upstream.requests.length, 1);
    assert.equal(state.upstream.requests[0]?.request_id, "req_123");
    assert.equal(state.upstream.recent.length, 1);
  });
});

describe("LogBroker persistence across restarts", () => {
  it("persists log events and sequence counter", () => {
    const original = new LogBroker(100);
    original.publish({
      sequence: 0,
      time: new Date().toISOString(),
      level: "info",
      message: "server started",
      component: "server",
      fields: {},
    });
    original.publish({
      sequence: 0,
      time: new Date().toISOString(),
      level: "warn",
      message: "rate limit reached",
      component: "proxy",
      fields: {},
    });

    const snapshot = (original as unknown as { exportState: () => unknown }).exportState();
    assert.ok(snapshot);

    const restarted = new LogBroker(100);
    (restarted as unknown as { restoreState: (s: unknown) => void }).restoreState(snapshot);

    const recent = restarted.recent(0, 10);
    assert.equal(recent.events.length, 2);
    assert.equal(recent.events[0]?.message, "server started");
    assert.equal(recent.events[1]?.message, "rate limit reached");

    // Next published event must continue monotonic sequence
    restarted.publish({
      sequence: 0,
      time: new Date().toISOString(),
      level: "info",
      message: "third event",
      component: "server",
      fields: {},
    });
    const updated = restarted.recent(0, 10);
    assert.equal(updated.events.length, 3);
    assert.equal(updated.events[2]?.sequence, 3);
  });
});

describe("ServerStateManager sidecar persistence", () => {
  it("saves and restores gateway metrics, logs and sessions from sidecar file", async () => {
    const tempDir = await mkdtemp(join(tmpdir(), "opencode2api-test-"));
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

      const { token } = sessions.create("admin", "v1", 43200);
      logs.publish({
        sequence: 0,
        time: new Date().toISOString(),
        level: "info",
        message: "hello state",
        component: "test",
        fields: {},
      });

      await manager.saveNow();

      // Create fresh instances to simulate restart
      const restartedSessions = new SessionStore();
      const restartedMetrics = new Metrics();
      const restartedLogs = new LogBroker(100);

      const restartedManager = new ServerStateManager(statePath, {
        sessions: restartedSessions,
        metrics: restartedMetrics,
        logs: restartedLogs,
      });

      await restartedManager.load();

      // Verify sessions survived
      const session = restartedSessions.get(token);
      assert.ok(session, "session must survive restart");
      assert.equal(session.username, "admin");

      // Verify logs survived
      const recentLogs = restartedLogs.recent(0, 10);
      assert.equal(recentLogs.events.length, 1);
      assert.equal(recentLogs.events[0]?.message, "hello state");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
