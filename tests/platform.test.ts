import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { IncomingMessage, ServerResponse } from "node:http";
import { applyPlatformEnv, configFromEnv } from "../src/config/platform.js";
import { cloneConfig, DEFAULT_CONFIG } from "../src/config/defaults.js";
import { createPlatformApp } from "../src/platform/app.js";
import { relayConfigFromEnv } from "../src/relay/server.js";
import { Gateway } from "../src/server/gateway.js";
import { registerRoutes } from "../src/server/routes.js";
import { RequestDispatcher, startServer } from "../src/server/dispatcher.js";

describe("platform environment configuration", () => {
  it("builds a complete config from PaaS env vars without a config file", () => {
    const cfg = configFromEnv({
      PORT: "10000",
      ANONYMOUS: "true",
      API_KEY: "sk-client-1,sk-client-2",
      OPENCODE_ZEN_KEYS: "sk-zen-1",
      UPSTREAM_ZEN: "https://opencode.example/zen",
      UPSTREAM_ANONYMOUS: "https://opencode.example/inference",
      LOGGING_LEVEL: "debug",
      RETRY_MAX_ATTEMPTS: "5",
    });
    assert.equal(cfg.listen, "0.0.0.0:10000");
    assert.equal(cfg.anonymous, true);
    assert.ok(cfg.server_keys.includes("sk-client-1"));
    assert.ok(cfg.server_keys.includes("sk-client-2"));
    assert.ok(cfg.zen_keys.includes("sk-zen-1"));
    assert.equal(cfg.upstream.zen, "https://opencode.example/zen");
    assert.equal(cfg.upstream.anonymous, "https://opencode.example/inference");
    assert.equal(cfg.logging.level, "debug");
    assert.equal(cfg.retry.max_attempts, 5);
    assert.equal(cfg.webui.enabled, false, "PaaS PORT deployments default WebUI off");
  });

  it("accepts proxy lists and proxy files from environment variables", () => {
    const cfg = configFromEnv({
      PORT: "10000",
      ANONYMOUS: "true",
      PROXIES: "http://p1.example:8080, socks5h://u:p@p2.example:1080",
      PROXYFILE: "proxies.txt",
    });
    assert.deepEqual(cfg.proxies, [
      "http://p1.example:8080",
      "socks5h://u:p@p2.example:1080",
    ]);
    assert.equal(cfg.proxyfile, "proxies.txt");

    const base = cloneConfig(DEFAULT_CONFIG);
    const applied = applyPlatformEnv(base, {
      PROXIES: "https://proxy.example:8443",
      PROXYFILE: "/etc/opencode2api/proxies.txt",
    });
    assert.deepEqual(applied.proxies, ["https://proxy.example:8443"]);
    assert.equal(applied.proxyfile, "/etc/opencode2api/proxies.txt");
  });

  it("honours explicit LISTEN and WEBUI_ENABLED overrides", () => {
    const cfg = configFromEnv({
      LISTEN: "127.0.0.1:9000",
      WEBUI_ENABLED: "true",
      ADMIN_PASSWORD: "super-secret-pass",
      ANONYMOUS: "true",
    });
    assert.equal(cfg.listen, "127.0.0.1:9000");
    assert.equal(cfg.webui.enabled, true);
  });

  it("overlays PORT/HOST and WebUI switches onto a file config", () => {
    const base = cloneConfig(DEFAULT_CONFIG);
    base.listen = "127.0.0.1:8080";
    const applied = applyPlatformEnv(base, {
      PORT: "2500",
      HOST: "::",
      WEBUI_ENABLED: "false",
      WEBUI_PORT: "8500",
    });
    assert.equal(applied.listen, ":::2500");
    assert.equal(applied.webui.enabled, false);
    assert.equal(applied.webui.listen, "0.0.0.0:8500");
  });

  it("rejects invalid free proxy and proxy environment values", () => {
    assert.throws(
      () => configFromEnv({ FREE_PROXY_REFRESH_SECONDS: "0" }),
      /free_proxies\.refresh_seconds/,
    );
    assert.throws(
      () =>
        applyPlatformEnv(cloneConfig(DEFAULT_CONFIG), {
          PROXIES: "ftp://proxy.example:21",
        }),
      /proxy/i,
    );
  });

  it("relay config honours Render's PORT and host defaults", () => {
    const render = relayConfigFromEnv({ PORT: "10000" });
    assert.equal(render.host, "0.0.0.0");
    assert.equal(render.port, 10000);
    const explicit = relayConfigFromEnv({ PORT: "10000", RELAY_PORT: "9090" });
    assert.equal(explicit.port, 9090);
    const tokenOverride = relayConfigFromEnv({ RELAY_AUTH_TOKEN: "from-env" }, "from-arg");
    assert.equal(tokenOverride.token, "from-arg");
  });
});

async function listenHandler(
  handler: (request: IncomingMessage, response: ServerResponse) => void,
): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer(handler);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe("Vercel platform app (proxy + relay in one entrypoint)", () => {
  it("serves proxy health and the mounted relay on the same handler", async () => {
    const app = createPlatformApp({
      VERCEL: "1",
      ANONYMOUS: "true",
      API_KEY: "sk-platform-test",
      RELAY_AUTH_TOKEN: "relay-secret",
    });
    const server = await listenHandler(app.handler);
    try {
      const health = await fetch(`${server.url}/healthz`);
      assert.equal(health.status, 200);
      assert.equal(((await health.json()) as Record<string, unknown>)["status"], "ok");

      const relayHealth = await fetch(`${server.url}/relay/health`);
      assert.equal(relayHealth.status, 200);
      const relayBody = (await relayHealth.json()) as Record<string, unknown>;
      assert.equal(relayBody["relay"], true);

      const unauthorized = await fetch(`${server.url}/relay/opencode`, {
        method: "POST",
        headers: { "x-relay-url": "https://opencode.ai/inference/openai/v1/chat/completions" },
        body: "{}",
      });
      assert.equal(unauthorized.status, 401);

      const blocked = await fetch(`${server.url}/relay/opencode`, {
        method: "POST",
        headers: {
          "x-relay-token": "relay-secret",
          "x-relay-url": "https://evil.example.com/steal",
        },
        body: "{}",
      });
      assert.equal(blocked.status, 400);
    } finally {
      app.close();
      await server.close();
    }
  });
});

describe("combined proxy + relay server mounting", () => {
  it("routes /relay/* to the relay handler and everything else to the dispatcher", async () => {
    const gateway = new Gateway(cloneConfig(DEFAULT_CONFIG));
    const dispatcher = new RequestDispatcher(() => gateway.serverKeys());
    registerRoutes(dispatcher, gateway);
    const relay = ((_req: IncomingMessage, res: ServerResponse) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"relay":true}');
    }) as ((request: IncomingMessage, response: ServerResponse) => void) & {
      close(): void;
    };
    relay.close = () => undefined;
    const server = await startServer(dispatcher, "127.0.0.1:0", { relay });
    try {
      const address = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${address.port}`;
      const relayRes = await fetch(`${base}/relay/health`);
      assert.equal(relayRes.status, 200);
      assert.equal(((await relayRes.json()) as Record<string, unknown>)["relay"], true);
      const apiRes = await fetch(`${base}/v1/models`);
      assert.equal(apiRes.status, 200);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      relay.close();
    }
  });
});
