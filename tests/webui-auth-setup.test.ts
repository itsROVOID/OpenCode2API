import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IncomingMessage } from "node:http";
import { Gateway } from "../src/server/gateway.js";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { WebUIServer } from "../src/server/admin/server.js";
import { SESSION_COOKIE } from "../src/server/admin/session.js";
import { ConfigStore } from "../src/config/store.js";
import { handleSession, handleSetup } from "../src/server/admin/auth-routes.js";
import { handleAdminSession, handleAdminSetup, handleAdminLogin } from "../src/worker/admin.js";
import { WEBSITE_STYLES_DEPLOY } from "../src/website/styles-deploy.js";
import { WEBSITE_SCRIPT_DEPLOY } from "../src/website/script-deploy.js";
import { WEBSITE_SCRIPT_DEPLOY_RESULT } from "../src/website/script-deploy-result.js";
import type { Config } from "../src/types/config.js";

function mockRequest(
  method: string,
  url: string,
  headers: Record<string, string> = {},
  body?: unknown,
): IncomingMessage {
  const req = {
    method,
    url,
    headers: { host: "localhost", ...headers },
    socket: { remoteAddress: "127.0.0.1" },
    on: () => undefined,
    async *[Symbol.asyncIterator](): AsyncIterator<Buffer> {
      if (body !== undefined) {
        yield Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
      }
    },
  } as unknown as IncomingMessage;
  return req;
}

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

describe("WebUI Authentication & Signup Setup Mode", () => {
  it("reports needs_setup: true on Local server when no password is set", () => {
    const config: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "" },
    };
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config);
    const req = mockRequest("GET", "/api/auth/session");
    const res = new MockResponse();

    handleSession(server, req, res as never);

    assert.equal(res.status, 401);
    const body = JSON.parse(res.body);
    assert.equal(body.needs_setup, true, "needs_setup must be true when no password is set");
    assert.equal(body.authenticated, false);
  });

  it("handles initial signup on Local server via handleSetup", async () => {
    const config: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "" },
    };
    const gateway = new Gateway(config);
    const store = new ConfigStore(config, "");
    let saved = false;
    store.save = async () => {
      saved = true;
    };
    const server = new WebUIServer(gateway, config, { configStore: store });

    const req = mockRequest("POST", "/api/auth/setup", {}, {
      username: "myadmin",
      password: "securepassword123",
    });
    const res = new MockResponse();

    await handleSetup(server, req, res as never);

    assert.equal(res.status, 200);
    assert.equal(saved, true, "must persist new credentials to config store");
    assert.equal(store.current.webui.username, "myadmin");
    assert.ok(store.current.webui.password_hash, "must save hashed password");

    const body = JSON.parse(res.body);
    assert.equal(body.success, true);
    assert.equal(body.username, "myadmin");
    assert.ok(body.csrf_token);

    const setCookie = res.headers["set-cookie"] as string;
    assert.ok(setCookie);
    const token = setCookie.split(";")[0]?.split("=")[1];
    assert.ok(token);

    // Verify session is now active and needs_setup is false
    const checkReq = mockRequest("GET", "/api/auth/session", {
      cookie: `${SESSION_COOKIE}=${token}`,
    });
    const checkRes = new MockResponse();
    handleSession(server, checkReq, checkRes as never);
    assert.equal(checkRes.status, 200);
    const checkBody = JSON.parse(checkRes.body);
    assert.equal(checkBody.authenticated, true);
    assert.equal(checkBody.needs_setup, false);
  });

  it("rejects handleSetup when credentials are already configured on Local server", async () => {
    const config: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "existingpass" },
    };
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config);

    const req = mockRequest("POST", "/api/auth/setup", {}, {
      username: "attacker",
      password: "newpassword",
    });
    const res = new MockResponse();

    await handleSetup(server, req, res as never);

    assert.equal(res.status, 400);
    const body = JSON.parse(res.body);
    assert.equal(body.error.code, "already_configured");
  });

  it("reports needs_setup: true and performs setup on Cloudflare Worker without API keys", async () => {
    const emptyEnv: Record<string, string | undefined> = {
      ADMIN_PASSWORD: "",
      WEBUI_PASSWORD: "",
    };

    // 1. Initial check: session is unauthenticated and needs_setup is true
    const sessionReq = new Request("https://example.workers.dev/api/auth/session", {
      method: "GET",
    });
    const sessionRes = handleAdminSession(sessionReq, emptyEnv, {});
    assert.equal(sessionRes.status, 401);
    const sessionBody = (await sessionRes.json()) as { needs_setup: boolean; authenticated: boolean };
    assert.equal(sessionBody.needs_setup, true, "needs_setup must be true on fresh worker deploy");

    // 2. Perform signup setup
    const setupReq = new Request("https://example.workers.dev/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "cfoperator", password: "workerpass123" }),
    });
    const setupRes = await handleAdminSetup(setupReq, emptyEnv, {});
    assert.equal(setupRes.status, 200);
    const setupBody = (await setupRes.json()) as { success: boolean; username: string; csrf_token: string };
    assert.equal(setupBody.success, true);
    assert.equal(setupBody.username, "cfoperator");
    assert.ok(setupBody.csrf_token);

    const setCookies = setupRes.headers.get("Set-Cookie");
    assert.ok(setCookies, "must issue session cookie");

    // 3. Login with the configured credentials
    const loginReq = new Request("https://example.workers.dev/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "cfoperator", password: "workerpass123" }),
    });
    const loginRes = await handleAdminLogin(loginReq, emptyEnv, {});
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as { success: boolean };
    assert.equal(loginBody.success, true);
  });

  it("matches Open and Open WebUI button heights to copy buttons (30px)", () => {
    assert.match(
      WEBSITE_STYLES_DEPLOY,
      /\.result-link-btn\s*\{[^}]*height:\s*30px;/,
      "result-link-btn must have height 30px to match result-icon-btn",
    );
    assert.match(
      WEBSITE_STYLES_DEPLOY,
      /\.result-icon-btn\s*\{[^}]*height:\s*30px;/,
      "result-icon-btn must have height 30px",
    );
  });

  it("generates and sets random WebUI path in Auto Deploy", () => {
    assert.match(
      WEBSITE_SCRIPT_DEPLOY,
      /randomWebuiPath\s*=\s*"\/dashboard-"/,
      "deploy script must generate randomized webui path",
    );
    assert.match(
      WEBSITE_SCRIPT_DEPLOY_RESULT,
      /data\.webui_path/,
      "deploy result script must extract and display webui_path",
    );
  });

  it("removes Dashboard Home and points documentation link to opencode2api docs", async () => {
    const { WEBUI_HTML } = await import("../src/webui/document.js");
    assert.equal(WEBUI_HTML.includes("Dashboard Home"), false, "Dashboard Home link must be removed");
    assert.ok(
      WEBUI_HTML.includes('href="https://opencode2api.rovoid.tech/docs"'),
      "Documentation link must point to opencode2api.rovoid.tech/docs",
    );
    assert.ok(
      WEBUI_HTML.includes('id="login-mode-toggle"'),
      "login-mode-toggle button must be present in document",
    );
  });
});
