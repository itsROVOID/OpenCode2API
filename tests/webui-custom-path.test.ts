import { describe, it } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { WEBUI_ROUTER } from "../src/webui/script.js";
import { APP_VERSION } from "../src/config/version.js";
import worker from "../src/worker/index.js";
import type { WorkerEnv } from "../src/worker/index.js";

function createBrowserEnv(pathname: string, hash: string = "") {
  const historyEvents: Array<{ type: string; state: unknown; title: string; url: string }> = [];
  const state: Record<string, unknown> = {
    csrf: "",
    page: "dashboard",
    base: "",
    config: null,
    monitor: null,
  };

  const context: Record<string, unknown> = {
    location: {
      pathname,
      hash,
      href: `https://oc.alicarryme.kdns.fr${pathname}${hash}`,
    },
    history: {
      pushState(st: unknown, title: string, url: string) {
        historyEvents.push({ type: "push", state: st, title, url });
        (context.location as { pathname: string }).pathname = url;
      },
      replaceState(st: unknown, title: string, url: string) {
        historyEvents.push({ type: "replace", state: st, title, url });
        (context.location as { pathname: string }).pathname = url;
      },
    },
    state,
    historyEvents,
    document: {
      body: {
        classList: {
          add() {},
          remove() {},
          contains() {
            return false;
          },
          toggle() {
            return false;
          },
        },
      },
      querySelectorAll() {
        return [];
      },
      getElementById() {
        return null;
      },
    },
    window: {
      addEventListener() {},
      innerWidth: 1024,
    },
    el() {
      return null;
    },
    render() {},
    toggleDrawer() {},
  };

  vm.createContext(context);
  // Execute router script inside vm
  vm.runInContext(WEBUI_ROUTER, context);
  return context as unknown as {
    getRouterContext(): { page: string; subId: string; base: string };
    pageHref(pageId: string): string;
    navigateTo(pageId: string, replace?: boolean, subId?: string): void;
    state: { page: string; base: string };
    historyEvents: Array<{ type: string; state: unknown; title: string; url: string }>;
    location: { pathname: string; hash: string };
  };
}

describe("WebUI Custom Path Routing & Nav Links (Defect Reproduction)", () => {
  it("resolves custom base path when visiting /ad1w1a6f1wt94hr5eu/config", () => {
    const env = createBrowserEnv("/ad1w1a6f1wt94hr5eu/config");
    const ctx = env.getRouterContext();
    assert.equal(ctx.page, "config", "page should be config");
    assert.equal(
      ctx.base,
      "/ad1w1a6f1wt94hr5eu",
      "base should be /ad1w1a6f1wt94hr5eu, not root /",
    );
  });

  it("resolves custom base path when visiting custom root /ad1w1a6f1wt94hr5eu/", () => {
    const env = createBrowserEnv("/ad1w1a6f1wt94hr5eu/");
    const ctx = env.getRouterContext();
    assert.equal(ctx.page, "dashboard", "page should default to dashboard");
    assert.equal(
      ctx.base,
      "/ad1w1a6f1wt94hr5eu",
      "base should be /ad1w1a6f1wt94hr5eu",
    );
  });

  it("generates pageHref pointing to custom path instead of root", () => {
    const env = createBrowserEnv("/ad1w1a6f1wt94hr5eu/config");
    env.state.base = env.getRouterContext().base;

    assert.equal(
      env.pageHref("config"),
      "/ad1w1a6f1wt94hr5eu/config",
      "Sidebar button config href must preserve custom path prefix",
    );
    assert.equal(
      env.pageHref("dashboard"),
      "/ad1w1a6f1wt94hr5eu/dashboard",
      "Sidebar button dashboard href must preserve custom path prefix",
    );
  });

  it("navigates within custom path when navigateTo is called", () => {
    const env = createBrowserEnv("/ad1w1a6f1wt94hr5eu/config");
    env.state.base = env.getRouterContext().base;

    env.navigateTo("models");
    const lastEvent = env.historyEvents[env.historyEvents.length - 1];
    assert.ok(lastEvent, "expected a history event");
    assert.equal(
      lastEvent.url,
      "/ad1w1a6f1wt94hr5eu/models",
      "navigateTo must push /ad1w1a6f1wt94hr5eu/models, not /models",
    );
  });
});

describe("Cloudflare Worker Custom Path API & Discovery", () => {
  const workerEnv: WorkerEnv = {
    WEBUI_PATH: "/ad1w1a6f1wt94hr5eu",
    ADMIN_USERNAME: "admin",
    ADMIN_PASSWORD: "adminpassword123",
  };

  it("does not expose admin custom path on GET /", async () => {
    const req = new Request("https://oc.alicarryme.kdns.fr/");
    const res = await worker.fetch(req, workerEnv);
    assert.equal(res.status, 200);
    const body = await res.json() as Record<string, unknown>;
    assert.equal(body.name, "OpenCode2API");
    assert.equal(body.status, "ok");
    assert.equal(body.version, APP_VERSION);
    assert.equal(body.admin, undefined, "admin path must not be exposed on root URL");
  });

  it("serves WebUI HTML on GET /ad1w1a6f1wt94hr5eu/config", async () => {
    const req = new Request("https://oc.alicarryme.kdns.fr/ad1w1a6f1wt94hr5eu/config");
    const res = await worker.fetch(req, workerEnv);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("Content-Type") ?? "", /text\/html/);
  });

  it("serves admin API on /ad1w1a6f1wt94hr5eu/api/config", async () => {
    const loginRes = await worker.fetch(
      new Request("https://oc.alicarryme.kdns.fr/ad1w1a6f1wt94hr5eu/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "admin", password: "adminpassword123" }),
      }),
      workerEnv,
    );
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("Set-Cookie") ?? "";
    const req = new Request("https://oc.alicarryme.kdns.fr/ad1w1a6f1wt94hr5eu/api/config", {
      headers: { Cookie: cookie },
    });
    const res = await worker.fetch(req, workerEnv);
    assert.equal(res.status, 200);
    const body = await res.json() as { runtime?: string };
    assert.equal(body.runtime, "cloudflare-worker");
  });
});

describe("Node Daemon WebUIServer Custom Path API & Discovery", () => {
  it("serves admin custom path on GET / and routes custom path API", async () => {
    const { Gateway } = await import("../src/server/gateway.js");
    const { DEFAULT_CONFIG } = await import("../src/config/defaults.js");
    const { WebUIServer } = await import("../src/server/admin/server.js");

    const config = {
      ...DEFAULT_CONFIG,
      webui: {
        ...DEFAULT_CONFIG.webui,
        path: "/ad1w1a6f1wt94hr5eu",
      },
    };
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config);

    class MockResponse {
      status = 0;
      body = "";
      readonly headers: Record<string, string> = {};
      writeHead(status: number, headers?: Record<string, string>): this {
        this.status = status;
        for (const [k, v] of Object.entries(headers ?? {})) {
          this.headers[k.toLowerCase()] = v;
        }
        return this;
      }
      setHeader(name: string, value: string): void {
        this.headers[name.toLowerCase()] = value;
      }
      end(chunk?: string | Buffer): void {
        if (chunk !== undefined) {
          this.body = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
        }
      }
    }

    // 1. Root GET / must not expose admin custom path
    const rootReq = {
      method: "GET",
      url: "/",
      headers: { host: "localhost" },
      socket: { remoteAddress: "127.0.0.1" },
      async *[Symbol.asyncIterator]() {},
    };
    const rootRes = new MockResponse();
    await server.handle(rootReq as never, rootRes as never);
    assert.equal(rootRes.status, 200);
    const rootBody = JSON.parse(rootRes.body) as Record<string, unknown>;
    assert.equal(rootBody.name, "OpenCode2API");
    assert.equal(rootBody.status, "ok");
    assert.equal(rootBody.admin, undefined, "admin path must not be exposed on root URL");

    // 2. Custom path API GET /ad1w1a6f1wt94hr5eu/api/auth/session
    const { authVersionOf, SESSION_COOKIE } = await import("../src/server/admin/session.js");
    const { token } = server.sessions.create("admin", authVersionOf(gateway.current()), 60);
    const apiReq = {
      method: "GET",
      url: "/ad1w1a6f1wt94hr5eu/api/auth/session",
      headers: { host: "localhost", cookie: `${SESSION_COOKIE}=${token}` },
      socket: { remoteAddress: "127.0.0.1" },
      async *[Symbol.asyncIterator]() {},
    };
    const apiRes = new MockResponse();
    await server.handle(apiReq as never, apiRes as never);
    assert.equal(apiRes.status, 200);
    const apiBody = JSON.parse(apiRes.body) as { username?: string };
    assert.equal(apiBody.username, "admin");
  });
});
