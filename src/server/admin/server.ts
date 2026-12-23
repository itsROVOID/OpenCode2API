import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import type { Config } from "../../types/config.js";
import type { Gateway } from "../gateway.js";
import type { CatalogRefreshResult } from "../../proxy/catalog-refresh.js";
import { WEBUI_HTML } from "../../webui/document.js";
import {
  BANNER_PNG_BASE64,
  BANNER_WEBP_BASE64,
  APPLE_TOUCH_ICON_PNG_BASE64,
  FAVICON_ICO_BASE64,
} from "../../webui/banner-data.js";
import {
  SESSION_COOKIE,
  SessionStore,
  authVersionOf,
} from "./session.js";
import { handleAdminRequest } from "./routes.js";
import { writeAdminError } from "./responses.js";
import { APP_VERSION } from "../../config/version.js";
import type { ServerStateManager } from "../state-store.js";
import type { ConfigStore } from "../../config/store.js";

// The security headers every response carries.
export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy":
    // The WebUI is one self-contained HTML document with inline <style>,
    // <script>, and style attributes, so both directives must allow inline.
    "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob: https:;",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

// The scrypt parameters the password hash uses.
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 32;
const SCRYPT_SALT_LENGTH = 16;

// hashPassword derives a storable hash from a password.
export function hashPassword(password: string): string {
  const salt = randomBytes(SCRYPT_SALT_LENGTH);
  const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [
    "$scrypt",
    `N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}`,
    salt.toString("base64"),
    derived.toString("base64"),
  ].join("$");
}
// verifyPassword checks a password against a storable hash.
export function verifyPassword(hash: string, password: string): boolean {
  const parts = hash.split("$");
  // The format is "$scrypt$N=..,r=..,p=..$<salt>$<hash>", so the split
  // yields an empty first part and four more.
  if (parts.length !== 5 || parts[1] !== "scrypt") {
    return false;
  }
  const params = parts[2] ?? "";
  const N = paramValue(params, "N");
  const r = paramValue(params, "r");
  const p = paramValue(params, "p");
  if (N === 0 || r === 0 || p === 0) {
    return false;
  }
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[3] ?? "", "base64");
    expected = Buffer.from(parts[4] ?? "", "base64");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) {
    return false;
  }
  let derived: Buffer;
  try {
    derived = scryptSync(password, salt, expected.length, { N, r, p });
  } catch {
    return false;
  }
  if (derived.length !== expected.length) {
    return false;
  }
  return constantTimeEquals(derived.toString("base64"), expected.toString("base64"));
}

// paramValue reads one parameter of a hash's parameter list.
function paramValue(params: string, name: string): number {
  for (const part of params.split(",")) {
    const [key, value] = part.split("=");
    if (key === name) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
  }
  return 0;
}

// constantTimeEquals compares two secrets without leaking their length.
export function constantTimeEquals(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

// WebUIServerOptions configures the admin web server.
export interface WebUIServerOptions {
  sessions?: SessionStore | undefined;
  stateManager?: ServerStateManager | undefined;
  configStore?: ConfigStore | undefined;
  refresher?: { refresh(): Promise<CatalogRefreshResult | void> } | undefined;
}

// WebUIServer serves the control panel and the admin API.
export class WebUIServer {
  readonly sessions: SessionStore;
  readonly gateway: Gateway;
  readonly stateManager: ServerStateManager | undefined;
  readonly configStore: ConfigStore | undefined;
  readonly refresher: { refresh(): Promise<CatalogRefreshResult | void> } | undefined;

  constructor(
    gateway: Gateway,
    _config?: Config,
    options?: WebUIServerOptions,
  ) {
    this.gateway = gateway;
    this.sessions = options?.sessions ?? new SessionStore();
    this.stateManager = options?.stateManager;
    this.configStore = options?.configStore;
    this.refresher = options?.refresher;
  }

  // handle serves one request.
  async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      response.setHeader(name, value);
    }
    const url = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? "localhost"}`,
    );
    const configuredPath = (this.gateway.current().webui?.path ?? "").trim();
    const basePath = configuredPath && configuredPath !== "/"
      ? (configuredPath.startsWith("/") ? configuredPath : "/" + configuredPath).replace(/\/+$/, "")
      : "";
    const adminApi = basePath && url.pathname.startsWith(basePath + "/api/")
      ? url.pathname.slice(basePath.length)
      : (url.pathname.startsWith("/api/") ? url.pathname : null);

    if (adminApi) {
      url.pathname = adminApi;
      await handleAdminRequest(this, request, response, url);
      return;
    }
    if (basePath && url.pathname === "/") {
      const payload = JSON.stringify({ name: "OpenCode2API", status: "ok", version: APP_VERSION });
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(payload),
      });
      response.end(payload);
      return;
    }

    const normPath = basePath && url.pathname.startsWith(basePath)
      ? url.pathname.slice(basePath.length)
      : url.pathname;

    if (
      normPath === "/og-image.png" ||
      normPath === "/og-image" ||
      url.pathname.endsWith("/og-image.png") ||
      url.pathname.endsWith("/OpenCode2API_Banner.png")
    ) {
      const buf = Buffer.from(BANNER_PNG_BASE64, "base64");
      response.writeHead(200, {
        "Content-Type": "image/png",
        "Content-Length": buf.length,
        "Cache-Control": "public, max-age=86400",
      });
      response.end(buf);
      return;
    }

    if (
      normPath === "/og-image.webp" ||
      url.pathname.endsWith("/og-image.webp") ||
      url.pathname.endsWith("/OpenCode2API_Banner.webp")
    ) {
      const buf = Buffer.from(BANNER_WEBP_BASE64, "base64");
      response.writeHead(200, {
        "Content-Type": "image/webp",
        "Content-Length": buf.length,
        "Cache-Control": "public, max-age=86400",
      });
      response.end(buf);
      return;
    }

    if (
      normPath === "/apple-touch-icon.png" ||
      url.pathname.endsWith("/apple-touch-icon.png")
    ) {
      const buf = Buffer.from(APPLE_TOUCH_ICON_PNG_BASE64, "base64");
      response.writeHead(200, {
        "Content-Type": "image/png",
        "Content-Length": buf.length,
        "Cache-Control": "public, max-age=86400",
      });
      response.end(buf);
      return;
    }

    if (
      normPath === "/favicon.ico" ||
      url.pathname.endsWith("/favicon.ico")
    ) {
      const buf = Buffer.from(FAVICON_ICO_BASE64, "base64");
      response.writeHead(200, {
        "Content-Type": "image/x-icon",
        "Content-Length": buf.length,
        "Cache-Control": "public, max-age=86400",
      });
      response.end(buf);
      return;
    }

    if (
      normPath === "/favicon.svg" ||
      url.pathname.endsWith("/favicon.svg")
    ) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><path d="M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="#FFFFFF" fill-rule="evenodd"/></svg>`;
      response.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      });
      response.end(svg);
      return;
    }

    this.serveDocument(response);
  }

  // serveDocument answers with the WebUI.
  private serveDocument(response: ServerResponse): void {
    response.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": Buffer.byteLength(WEBUI_HTML),
    });
    response.end(WEBUI_HTML);
  }

  // currentConfig returns the running configuration.
  currentConfig(): Config {
    return this.gateway.current();
  }

  // sessionCookie builds the cookie that carries a session token.
  sessionCookie(token: string, maxAgeSeconds: number, secure: boolean): string {
    const parts = [
      `${SESSION_COOKIE}=${token}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${maxAgeSeconds}`,
    ];
    if (secure) {
      parts.push("Secure");
    }
    return parts.join("; ");
  }

  // clearCookie builds the cookie that ends a session.
  clearCookie(secure: boolean): string {
    return this.sessionCookie("", -1, secure);
  }

  // tokenFrom reads the session token from a request's cookies or auth headers.
  tokenFrom(request: IncomingMessage): string {
    const header = request.headers.cookie;
    if (typeof header === "string") {
      for (const part of header.split(";")) {
        const [name, ...rest] = part.trim().split("=");
        if (name === SESSION_COOKIE || name === "opencode_admin_session") {
          const val = rest.join("=").trim();
          try {
            return decodeURIComponent(val);
          } catch {
            return val;
          }
        }
      }
    }
    const adminToken = request.headers["x-admin-token"];
    if (typeof adminToken === "string" && adminToken.trim() !== "") {
      return adminToken.trim();
    }
    const auth = request.headers.authorization;
    if (typeof auth === "string" && auth.startsWith("Bearer ")) {
      return auth.slice(7).trim();
    }
    return "";
  }

  // isSecure reports whether the request arrived over TLS. The
// x-forwarded-proto header is only honored from loopback clients, so an
// external attacker cannot spoof it to upgrade the session cookie to Secure.
  isSecure(request: IncomingMessage): boolean {
    const socket = request.socket as { remoteAddress?: string; encrypted?: boolean };
    const remote = socket.remoteAddress ?? "";
    const isLoopback =
      remote === "127.0.0.1" ||
      remote === "::1" ||
      remote === "::ffff:127.0.0.1" ||
      remote === "";
    if (isLoopback) {
      const forwarded = request.headers["x-forwarded-proto"];
      if (
        typeof forwarded === "string" &&
        forwarded.trim().toLowerCase() === "https"
      ) {
        return true;
      }
    }
    return socket.encrypted === true;
  }

  // validSession returns the session a request carries, or undefined.
  validSession(request: IncomingMessage): ReturnType<SessionStore["get"]> {
    const token = this.tokenFrom(request);
    const session = this.sessions.get(token);
    if (session === undefined) {
      return undefined;
    }
    const config = this.currentConfig();
    if (session.username !== config.webui.username) {
      return undefined;
    }
    if (session.authVersion !== authVersionOf(config)) {
      return undefined;
    }
    return session;
  }

  // checkCredentials reports whether a username and password match.
  checkCredentials(username: string, password: string): boolean {
    const config = this.currentConfig();
    if (username !== config.webui.username) {
      return false;
    }
    const hash = config.webui.password_hash ?? "";
    if (hash !== "") {
      return verifyPassword(hash, password);
    }
    return constantTimeEquals(config.webui.password ?? "", password);
  }
}

// startWebUIServer starts the control panel server.
export async function startWebUIServer(
  gateway: Gateway,
  listen: string,
  options?: WebUIServerOptions,
): Promise<Server> {
  const server = new WebUIServer(gateway, gateway.current(), options);
  const http = createServer((request, response) => {
    void server.handle(request, response).catch(() => {
      if (!response.headersSent) {
        writeAdminError(response, 500, "internal_error", "internal error");
      }
    });
  });
  return new Promise((resolve, reject) => {
    http.once("error", reject);
    const { host, port } = parseListen(listen);
    http.listen(port, host, () => {
      http.removeListener("error", reject);
      resolve(http);
    });
  });
}

// parseListen splits a listen address into its host and port.
function parseListen(listen: string): { host: string; port: number } {
  const index = listen.lastIndexOf(":");
  if (index === -1) {
    return { host: "127.0.0.1", port: 8081 };
  }
  const host = listen.slice(0, index) || "127.0.0.1";
  const port = Number(listen.slice(index + 1));
  return { host, port: Number.isFinite(port) ? port : 8081 };
}
