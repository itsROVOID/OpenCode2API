import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import {
  RELAY_PATH,
  createRelayServer,
  relayConfigFromEnv,
  type RelayServerConfig,
  type RelayUpstreamRequest,
  type RelayUpstreamResponse,
} from "../src/relay/server.js";
import {
  createRelayFetch,
  parseRelayEndpoints,
  resetRelayState,
} from "../src/worker/relay.js";
import * as workerUnlimitedModule from "../src/worker/unlimited.js";
import { createLaneIdentity } from "../src/unlimited/lane.js";

function streamOf(text: string): AsyncIterable<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  return {
    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
      yield bytes;
    },
  };
}

async function listen(server: ReturnType<typeof createRelayServer>): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

async function close(server: ReturnType<typeof createRelayServer>): Promise<void> {
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

describe("relay config and endpoints", () => {
  it("parses comma/newline-separated relay base URLs and appends the relay path", () => {
    assert.deepEqual(
      parseRelayEndpoints("https://relay1.example.com, https://relay2.example.com/custom\n"),
      [
        "https://relay1.example.com/relay/opencode",
        "https://relay2.example.com/custom",
      ],
    );
    assert.deepEqual(parseRelayEndpoints(" not-a-url , ftp://bad.example.com "), []);
    assert.deepEqual(parseRelayEndpoints(undefined), []);
  });

  it("reads relay limits and auth from environment with safe defaults", () => {
    const cfg = relayConfigFromEnv({
      RELAY_HOST: "0.0.0.0",
      RELAY_PORT: "9100",
      RELAY_AUTH_TOKEN: "secret",
      RELAY_ALLOWED_HOSTS: "opencode.ai, example.com",
      RELAY_MAX_CONCURRENCY: "12",
      RELAY_MAX_QUEUE: "34",
      RELAY_MAX_SOCKETS: "56",
    });
    assert.equal(cfg.host, "0.0.0.0");
    assert.equal(cfg.port, 9100);
    assert.equal(cfg.token, "secret");
    assert.deepEqual(cfg.allowedHosts, ["opencode.ai", "example.com"]);
    assert.equal(cfg.maxConcurrency, 12);
    assert.equal(cfg.maxQueue, 34);
    assert.equal(cfg.maxSockets, 56);
    const defaults = relayConfigFromEnv({});
    assert.equal(defaults.port, 8090);
    assert.equal(defaults.maxConcurrency, 64);
    assert.deepEqual(defaults.allowedHosts, ["opencode.ai"]);
  });
});

describe("Node relay upstream forwarding", () => {
  it("authenticates, enforces the host allowlist, strips hop headers, and streams upstream responses", async () => {
    const seen: RelayUpstreamRequest[] = [];
    const server = createRelayServer(
      { token: "relay-secret", allowedHosts: ["opencode.ai"] },
      {
        sendUpstream: async (input): Promise<RelayUpstreamResponse> => {
          seen.push(input);
          return {
            status: 200,
            headers: { "content-type": "text/event-stream", "retry-after": "5" },
            stream: streamOf("data: ok\n\n"),
          };
        },
      },
    );
    const base = await listen(server);
    try {
      const unauthorized = await fetch(`${base}${RELAY_PATH}`, {
        method: "POST",
        headers: { "x-relay-url": "https://opencode.ai/inference/openai/v1/chat/completions" },
        body: "{}",
      });
      assert.equal(unauthorized.status, 401);

      const blockedHost = await fetch(`${base}${RELAY_PATH}`, {
        method: "POST",
        headers: {
          "x-relay-token": "relay-secret",
          "x-relay-url": "https://evil.example.com/v1/chat/completions",
        },
        body: "{}",
      });
      assert.equal(blockedHost.status, 400);

      const ok = await fetch(`${base}${RELAY_PATH}`, {
        method: "POST",
        headers: {
          "x-relay-token": "relay-secret",
          "x-relay-url": "https://opencode.ai/inference/openai/v1/chat/completions",
          "content-type": "application/json",
          authorization: "Bearer public",
          "x-opencode-session": "ses_test",
          "accept-encoding": "gzip",
          "cf-connecting-ip": "1.2.3.4",
        },
        body: '{"model":"beam-free"}',
      });
      assert.equal(ok.status, 200);
      assert.equal(ok.headers.get("content-type"), "text/event-stream");
      assert.equal(await ok.text(), "data: ok\n\n");
      assert.equal(seen.length, 1);
      const forwarded = seen[0]!;
      assert.equal(forwarded.url.href, "https://opencode.ai/inference/openai/v1/chat/completions");
      assert.equal(forwarded.body.toString("utf8"), '{"model":"beam-free"}');
      assert.equal(forwarded.headers["authorization"], "Bearer public");
      assert.equal(forwarded.headers["x-opencode-session"], "ses_test");
      assert.equal(forwarded.headers["content-type"], "application/json");
      assert.equal(forwarded.headers["content-length"], String(Buffer.byteLength('{"model":"beam-free"}')));
      assert.equal(forwarded.headers["x-relay-token"], undefined);
      assert.equal(forwarded.headers["x-relay-url"], undefined);
      assert.equal(forwarded.headers["accept-encoding"], undefined);
      assert.equal(forwarded.headers["cf-connecting-ip"], undefined);
    } finally {
      await close(server);
    }
  });

  it("queues excess requests up to the bound and answers 503 with Retry-After when full", async () => {
    let resolveGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolveGate = resolve;
    });
    let started = 0;
    let markFirstStarted!: () => void;
    const firstStarted = new Promise<void>((resolve) => {
      markFirstStarted = resolve;
    });
    const server = createRelayServer(
      { maxConcurrency: 1, maxQueue: 1, queueTimeoutMs: 400, allowedHosts: ["opencode.ai"] },
      {
        sendUpstream: async (): Promise<RelayUpstreamResponse> => {
          started += 1;
          if (started === 1) {
            markFirstStarted();
          }
          await gate;
          return {
            status: 200,
            headers: { "content-type": "application/json" },
            stream: streamOf('{"ok":true}'),
          };
        },
      },
    );
    const base = await listen(server);
    const request = (): Promise<Response> =>
      fetch(`${base}${RELAY_PATH}`, {
        method: "POST",
        headers: {
          "x-relay-url": "https://opencode.ai/inference/openai/v1/chat/completions",
          "content-type": "application/json",
        },
        body: "{}",
      });
    try {
      const first = request();
      await firstStarted;
      const second = request();
      let queued = 0;
      for (let i = 0; i < 40; i += 1) {
        const health = (await (await fetch(`${base}/healthz`)).json()) as Record<string, unknown>;
        queued = Number(health["queued"] ?? 0);
        if (queued === 1) break;
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.equal(queued, 1, "second request must wait in the queue");
      const third = await request();
      assert.equal(third.status, 503);
      assert.equal(third.headers.get("retry-after"), "1");
      resolveGate();
      const [firstRes, secondRes] = await Promise.all([first, second]);
      assert.equal(firstRes.status, 200);
      assert.equal(secondRes.status, 200);
      assert.equal(await secondRes.text(), '{"ok":true}');
    } finally {
      resolveGate();
      await close(server);
    }
  });
});

describe("Worker relay transport", () => {
  it("forwards the upstream URL/token and rotates relays round-robin", async () => {
    resetRelayState();
    const calls: Array<{ url: string; headers: Headers; body: string }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, headers: new Headers(init?.headers), body: String(init?.body ?? "") });
      return new Response('{"id":"ok"}', { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    try {
      const relayFetch = createRelayFetch(
        ["https://relay1.example.com/relay/opencode", "https://relay2.example.com/relay/opencode"],
        "relay-secret",
      );
      const upstreamHeaders = new Headers({
        "Content-Type": "application/json",
        Authorization: "Bearer public",
        "x-opencode-session": "ses_test",
        "accept-encoding": "gzip",
      });
      const r1 = await relayFetch("https://opencode.ai/inference/openai/v1/chat/completions", {
        method: "POST",
        headers: upstreamHeaders,
        body: '{"model":"beam-free"}',
      });
      const r2 = await relayFetch("https://opencode.ai/inference/openai/v1/chat/completions", {
        method: "POST",
        headers: upstreamHeaders,
        body: '{"model":"beam-free"}',
      });
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(calls[0]?.url, "https://relay1.example.com/relay/opencode");
      assert.equal(calls[1]?.url, "https://relay2.example.com/relay/opencode");
      assert.equal(calls[0]?.headers.get("x-relay-url"), "https://opencode.ai/inference/openai/v1/chat/completions");
      assert.equal(calls[0]?.headers.get("x-relay-token"), "relay-secret");
      assert.equal(calls[0]?.headers.get("authorization"), "Bearer public");
      assert.equal(calls[0]?.headers.get("x-opencode-session"), "ses_test");
      assert.equal(calls[0]?.headers.get("accept-encoding"), null);
      assert.equal(calls[0]?.body, '{"model":"beam-free"}');
    } finally {
      globalThis.fetch = originalFetch;
      resetRelayState();
    }
  });

  it("cools a rate-limited relay and fails over to the next relay", async () => {
    resetRelayState();
    const seen: string[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      seen.push(url);
      if (url.includes("relay1")) {
        return new Response('{"error":{"type":"FreeUsageLimitError"}}', {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "120" },
        });
      }
      return new Response('{"id":"from-relay2"}', {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
    try {
      const relayFetch = createRelayFetch(
        ["https://relay1.example.com/relay/opencode", "https://relay2.example.com/relay/opencode"],
      );
      const first = await relayFetch("https://opencode.ai/inference/openai/v1/chat/completions", {
        method: "POST",
        body: "{}",
      });
      assert.equal(first.status, 200);
      assert.deepEqual(seen, [
        "https://relay1.example.com/relay/opencode",
        "https://relay2.example.com/relay/opencode",
      ]);
      // The cooled relay1 must be skipped on the next call.
      const second = await relayFetch("https://opencode.ai/inference/openai/v1/chat/completions", {
        method: "POST",
        body: "{}",
      });
      assert.equal(second.status, 200);
      assert.equal(seen[seen.length - 1], "https://relay2.example.com/relay/opencode");
      assert.equal(seen.length, 3);
    } finally {
      globalThis.fetch = originalFetch;
      resetRelayState();
    }
  });

  it("relay mode fast-fails when all relays are cooling instead of looping through 12 edge hops", async () => {
    resetRelayState();
    workerUnlimitedModule.resetWorkerCircuitBreaker();
    let relayCalls = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      relayCalls += 1;
      return new Response('{"error":{"type":"FreeUsageLimitError","message":"limit"}}', {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "120" },
      });
    }) as typeof fetch;
    try {
      const env = {
        UPSTREAM_RELAY: "https://relay1.example.com,https://relay2.example.com",
        UPSTREAM_RELAY_TOKEN: "relay-secret",
      };
      const res = await workerUnlimitedModule.forwardWithUnlimitedGuard(
        env,
        "chat",
        { model: "deepseek-v4.1-flash-free", messages: [{ role: "user", content: "hi" }] },
        createLaneIdentity("worker").ids,
        {},
      );
      assert.equal(res.status, 429);
      assert.equal(relayCalls, 2, "each relay must be contacted at most once before cooling");
    } finally {
      globalThis.fetch = originalFetch;
      resetRelayState();
      workerUnlimitedModule.resetWorkerCircuitBreaker();
    }
  });
});

// Helper type export so tests can construct custom configs if needed.
export type { RelayServerConfig };
