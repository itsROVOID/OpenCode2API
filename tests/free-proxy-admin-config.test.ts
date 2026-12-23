import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cloneConfig, DEFAULT_CONFIG } from "../src/config/defaults.js";
import { Gateway } from "../src/server/gateway.js";
import { WebUIServer } from "../src/server/admin/server.js";
import { SessionStore, authVersionOf, SESSION_COOKIE } from "../src/server/admin/session.js";
import { handleAdminRequest } from "../src/server/admin/routes.js";
import {
  handleUpdateConfig,
  type IncomingMessageLike,
  type ResponseLike,
} from "../src/server/admin/config-routes.js";

class MockResponse {
  status = 0;
  body = "";
  readonly headers: Record<string, string | string[]> = {};

  writeHead(status: number, headers?: Record<string, string | string[]>): this {
    this.status = status;
    for (const [name, value] of Object.entries(headers ?? {})) {
      this.headers[name.toLowerCase()] = value;
    }
    return this;
  }

  setHeader(name: string, value: string | string[]): void {
    this.headers[name.toLowerCase()] = value;
  }

  end(chunk?: string | Buffer): void {
    if (chunk !== undefined) {
      this.body = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
    }
  }
}

function mockRequest(body: unknown): IncomingMessageLike {
  return {
    method: "POST",
    url: "/api/config",
    headers: { host: "localhost" },
    socket: { remoteAddress: "127.0.0.1" },
    on: () => undefined,
    async *[Symbol.asyncIterator](): AsyncIterator<Buffer> {
      yield Buffer.from(JSON.stringify(body));
    },
  };
}

describe("admin free proxy configuration", () => {
  it("applies inline proxies and the free proxy settings", async () => {
    const config = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config, {
      sessions: new SessionStore(),
    });
    const response = new MockResponse();

    await handleUpdateConfig(
      server,
      mockRequest({
        proxies: ["http://p1.example:8080", "direct"],
        proxyfile: "",
        free_proxies: {
          enabled: true,
          countries: ["de"],
          protocols: ["socks5h"],
          refresh_seconds: 120,
          max_active: 10,
        },
      }),
      response as unknown as ResponseLike,
    );

    assert.equal(response.status, 200);
    const applied = gateway.current();
    assert.deepEqual(applied.proxies, [
      "http://p1.example:8080",
      "direct",
    ]);
    assert.equal(applied.free_proxies.enabled, true);
    assert.deepEqual(applied.free_proxies.countries, ["DE"]);
    assert.deepEqual(applied.free_proxies.protocols, ["socks5h"]);
    assert.equal(applied.free_proxies.refresh_seconds, 120);
    assert.equal(applied.free_proxies.max_active, 10);

    const body = JSON.parse(response.body) as {
      config: Record<string, unknown>;
    };
    assert.deepEqual(body.config["free_proxies"], applied.free_proxies);
  });

  it("rejects out-of-range free proxy settings without changing the running config", async () => {
    const config = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config, {
      sessions: new SessionStore(),
    });
    const response = new MockResponse();

    await handleUpdateConfig(
      server,
      mockRequest({
        free_proxies: { enabled: true, refresh_seconds: 0 },
      }),
      response as unknown as ResponseLike,
    );

    assert.equal(response.status, 400);
    assert.equal(gateway.current().free_proxies.enabled, false);
    assert.equal(gateway.current().free_proxies.refresh_seconds, 600);
  });

  it("reports a catalog sync failure instead of syncing zero models", async () => {
    const config = cloneConfig(DEFAULT_CONFIG);
    const gateway = new Gateway(config);
    const sessions = new SessionStore();
    const refresher = {
      refresh: async () => ({
        ok: false,
        synced: 0,
        error: "no working proxy available for model catalog refresh",
      }),
    };
    const server = new WebUIServer(gateway, config, { sessions, refresher });
    const { token, csrf } = sessions.create(
      config.webui.username,
      authVersionOf(config),
      60,
    );
    const response = new MockResponse();
    const request = {
      method: "POST",
      url: "/api/models/sync",
      headers: {
        host: "localhost",
        cookie: `${SESSION_COOKIE}=${token}`,
        "x-csrf-token": csrf,
      },
      socket: { remoteAddress: "127.0.0.1" },
    };
    await handleAdminRequest(
      server,
      request as never,
      response as never,
      new URL("http://localhost/api/models/sync"),
    );

    assert.equal(response.status, 503);
    const body = JSON.parse(response.body) as {
      error: { code: string; message: string };
    };
    assert.equal(body.error.code, "models_sync_failed");
    assert.match(body.error.message, /no working proxy/i);
  });
});
