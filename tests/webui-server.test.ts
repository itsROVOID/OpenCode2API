import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IncomingMessage } from "node:http";
import { Gateway } from "../src/server/gateway.js";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { WebUIServer } from "../src/server/admin/server.js";
import { SessionStore, authVersionOf, SESSION_COOKIE } from "../src/server/admin/session.js";
import { WEBUI_HTML } from "../src/webui/document.js";
import { WEBUI_CORE, WEBUI_SETTINGS_PAGES, WEBUI_CONFIG_PAGE, WEBUI_SEGMENTED, WEBUI_MONITOR_PAGES } from "../src/webui/script.js";
import { handleAccount } from "../src/server/admin/config-routes.js";
import { monitorPayload } from "../src/server/admin/views.js";
import { fingerprintSecret } from "../src/config/secrets.js";
import { ConfigStore } from "../src/config/store.js";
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

describe("WebUI Server Session & Authentication", () => {
  it("removes default admin value from login username input in WEBUI_HTML", () => {
    assert.doesNotMatch(WEBUI_HTML, /<input[^>]+id="login-user"[^>]+value="admin"/);
  });

  it("emits SameSite=Lax for session cookie to prevent reload cookie stripping", () => {
    const config: Config = { ...DEFAULT_CONFIG };
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config);
    const cookie = server.sessionCookie("tok_test", 3600, false);
    assert.match(cookie, /SameSite=Lax/);
  });

  it("validates session against current runtime config after username change", () => {
    const initialConfig: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin" },
    };
    const gateway = new Gateway(initialConfig);
    const sessions = new SessionStore();
    const server = new WebUIServer(gateway, initialConfig, { sessions });

    // Admin updates account username to ROVOID
    const updatedConfig: Config = {
      ...initialConfig,
      webui: { ...initialConfig.webui, username: "ROVOID" },
    };
    gateway.apply(updatedConfig);

    // ROVOID signs in and receives a session
    const { token } = sessions.create(
      "ROVOID",
      authVersionOf(gateway.current()),
      60,
    );

    // Client reloads page carrying the session cookie
    const req = mockRequest("GET", "/api/auth/session", {
      cookie: `${SESSION_COOKIE}=${token}`,
    });
    const session = server.validSession(req);

    assert.ok(session, "session should be valid for ROVOID against currentConfig");
    assert.equal(session?.username, "ROVOID");
  });

  it("validates session against current runtime config after password change", () => {
    const initialConfig: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "oldpassword123" },
    };
    const gateway = new Gateway(initialConfig);
    const sessions = new SessionStore();
    const server = new WebUIServer(gateway, initialConfig, { sessions });

    // Password updated to newpassword123
    const updatedConfig: Config = {
      ...initialConfig,
      webui: { ...initialConfig.webui, username: "admin", password: "newpassword123" },
    };
    gateway.apply(updatedConfig);

    const { token } = sessions.create(
      "admin",
      authVersionOf(gateway.current()),
      60,
    );

    const req = mockRequest("GET", "/api/auth/session", {
      cookie: `${SESSION_COOKIE}=${token}`,
    });
    const session = server.validSession(req);

    assert.ok(session, "session should be valid after password change against currentConfig");
    assert.equal(session?.username, "admin");
  });

  it("persists account updates to configStore when updating credentials", async () => {
    const initialConfig: Config = {
      ...DEFAULT_CONFIG,
      zen_keys: ["sk-zen-test"],
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "oldpassword123" },
    };
    const gateway = new Gateway(initialConfig);
    const store = new ConfigStore(initialConfig, "");
    let saved = false;
    store.save = async () => {
      saved = true;
    };
    const server = new WebUIServer(gateway, initialConfig, { configStore: store });

    const req = mockRequest("PUT", "/api/account", {}, {
      current_password: "oldpassword123",
      username: "ROVOID",
      new_password: "newpassword123",
    });
    const res = new MockResponse();

    await handleAccount(server, req as never, res as never);

    assert.equal(res.status, 200);
    assert.equal(saved, true, "handleAccount must save updated config to configStore");
    assert.equal(store.current.webui.username, "ROVOID");
  });

  it("keeps session active and returns fresh session token without forcing logout in handleAccount", async () => {
    const initialConfig: Config = {
      ...DEFAULT_CONFIG,
      webui: { ...DEFAULT_CONFIG.webui, username: "admin", password: "oldpassword123" },
    };
    const gateway = new Gateway(initialConfig);
    const sessions = new SessionStore();
    const server = new WebUIServer(gateway, initialConfig, { sessions });

    const req = mockRequest("PUT", "/api/account", {}, {
      current_password: "oldpassword123",
      username: "ROVOID",
      new_password: "newpassword123",
    });
    const res = new MockResponse();

    await handleAccount(server, req as never, res as never);

    assert.equal(res.status, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.updated, true);
    assert.equal(body.reauthenticate, undefined);
    assert.equal(body.username, "ROVOID");
    assert.ok(body.csrf_token, "should return a valid csrf_token for continuing session");

    const setCookie = res.headers["set-cookie"] as string;
    assert.ok(setCookie, "must set new session cookie");
    assert.doesNotMatch(setCookie, /Max-Age=(0|-1)\b/);

    const cookieToken = setCookie.split(";")[0]?.split("=")[1];
    assert.ok(cookieToken);
    const checkReq = mockRequest("GET", "/api/auth/session", {
      cookie: `${SESSION_COOKIE}=${cookieToken}`,
    });
    const valid = server.validSession(checkReq);
    assert.ok(valid, "new session must be immediately valid without re-login");
    assert.equal(valid?.username, "ROVOID");
  });

  it("extracts server error message on 401 instead of generic session expired in api() script", () => {
    assert.match(
      WEBUI_CORE,
      /payload\s*&&\s*payload\.error/,
      "api helper should extract payload.error on error responses",
    );
  });

  it("exposes the client connection endpoint and primary API key in the monitor payload", () => {
    const disabledKey = "sk-local-disabled";
    const activeKey = "sk-local-active";
    const config: Config = {
      ...DEFAULT_CONFIG,
      listen: "0.0.0.0:8080",
      server_keys: [disabledKey, activeKey],
      server_key_metadata: {
        [fingerprintSecret(disabledKey)]: { name: "Disabled", disabled: true },
        [fingerprintSecret(activeKey)]: { name: "Active" },
      },
    };
    const gateway = new Gateway(config);
    const server = new WebUIServer(gateway, config);
    const payload = monitorPayload(server);
    const connection = payload["connection"] as Record<string, unknown>;
    assert.equal(connection["endpoint"], "http://127.0.0.1:8080");
    assert.equal(connection["api_key"], activeKey);
  });

  it("renders the dashboard connection card with hidden API key, eye toggle and copy buttons", () => {
    assert.match(WEBUI_MONITOR_PAGES, /connection-card/);
    assert.match(WEBUI_MONITOR_PAGES, /id="conn-apikey-toggle"/);
    assert.match(WEBUI_MONITOR_PAGES, /id="conn-apikey-copy"/);
    assert.match(WEBUI_MONITOR_PAGES, /id="conn-endpoint-copy"/);
    assert.match(WEBUI_MONITOR_PAGES, /maskedKey/);
  });

  it("does not call showLogin in saveAccount client script", () => {
    const saveAccountMatch = WEBUI_SETTINGS_PAGES.match(/async function saveAccount\(\) \{[\s\S]*?\n\}/);
    assert.ok(saveAccountMatch, "saveAccount function must exist");
    assert.doesNotMatch(
      saveAccountMatch[0],
      /showLogin\(\)/,
      "saveAccount must not log user out",
    );
  });

  it("stretches segmented controls to full width in form fields", () => {
    assert.match(
      WEBUI_HTML,
      /\.field\s+\.segmented-control[\s\S]*?width:\s*100%/,
      "field segmented controls must be set to 100% width",
    );
    assert.match(
      WEBUI_HTML,
      /\.field\s+\.segmented-control\s+\.segmented-btn[\s\S]*?flex:\s*1/,
      "field segmented buttons must flex 1 to distribute container width",
    );
  });

  it("renders configuration segmented controls with fullWidth enabled", () => {
    assert.match(
      WEBUI_CONFIG_PAGE,
      /renderSegmented\(id,\s*options,\s*val,\s*true\)/,
      "cfgSegmented must request full-width segmented control layout",
    );
  });

  it("renders free models only as a combobox on configuration page", () => {
    assert.match(
      WEBUI_CONFIG_PAGE,
      /cfgCombobox\("cfg-freeonly"/,
      "free models only must be rendered with cfgCombobox",
    );
  });

  it("binds resize listener and observer to segmented thumb tracking", () => {
    assert.match(
      WEBUI_SEGMENTED,
      /window\.addEventListener\("resize"/,
      "window resize listener must update active thumb positions",
    );
    assert.match(
      WEBUI_SEGMENTED,
      /new\s+ResizeObserver/,
      "ResizeObserver must monitor container dimension shifts",
    );
  });
});
