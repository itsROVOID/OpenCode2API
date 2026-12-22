import { canonicalSessionID, randomID, type RequestIDs } from "../protocol/identity.js";
import { deriveRequestIDs } from "../protocol/request-identity.js";
import { APP_VERSION } from "../config/version.js";
import { WEBUI_HTML } from "../webui/document.js";
import {
  BANNER_PNG_BASE64,
  BANNER_WEBP_BASE64,
  APPLE_TOUCH_ICON_PNG_BASE64,
  FAVICON_ICO_BASE64,
} from "../webui/banner-data.js";
import {
  handleAdminAccount,
  handleAdminApiKeys,
  handleAdminConfig,
  handleAdminSaveConfig,
  handleAdminLogin,
  handleAdminSetup,
  handleAdminLogout,
  handleAdminLogs,
  handleAdminLogStream,
  handleAdminModels,
  handleAdminSyncModels,
  handleAdminMonitor,
  handleAdminQuota,
  handleAdminSession,
  handleAdminDebugInference,
  handleWorkerCheckUpdate,
  handleWorkerVerifyToken,
  handleWorkerApplyUpdate,
  getWorkerMetrics,
  getWorkerStartTime,
  getValidSession,
} from "./admin.js";
import { addWorkerLog } from "./admin-logs.js";
import {
  ensureWorkerStateLoaded,
  loadWorkerAuth,
  scheduleWorkerStateSave,
  type WorkerExecutionContext,
  type WorkerKVNamespace,
  type WorkerStateEnv,
} from "./state-store.js";
import {
  getDynamicPasswordHash,
  setDynamicCredentials,
  setDynamicPassSalt,
  setDynamicSessionSecret,
} from "./session.js";
import { handleWorkerModelsResponse } from "./models.js";
import {
  forwardWithUnlimitedGuard,
  handleWorkerDoctor,
  handleWorkerHop,
} from "./unlimited.js";
import {
  CORS_HEADERS,
  errorResponse,
  headersToDict,
  jsonResponse,
  protocolFor,
  unauthorized,
} from "./http.js";

// The environment the Worker reads its configuration from.
export interface WorkerEnv {
  API_KEY?: string;
  OPENCODE_ZEN_KEYS?: string;
  OPENCODE_GO_KEYS?: string;
  KILO_API_KEYS?: string;
  UPSTREAM_ZEN?: string;
  UPSTREAM_GO?: string;
  UPSTREAM_ANONYMOUS?: string;
  UPSTREAM_RELAY?: string;
  UPSTREAM_RELAY_TOKEN?: string;
  UPSTREAM_KILO?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  WEBUI_PASSWORD?: string;
  WEBUI_PATH?: string;
  ADMIN_PATH?: string;
  WEBUI_ENABLED?: string;
  SESSION_SECRET?: string;
  STATE_KV?: WorkerKVNamespace;
  OPENCODE_STATE?: WorkerKVNamespace;
}

// The Worker serves the API and, when it is enabled, the control WebUI.
export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx?: WorkerExecutionContext,
  ): Promise<Response> {
    try {
      return await handle(request, env, ctx);
    } catch (error) {
      return jsonResponse(
        {
          error: {
            message: error instanceof Error ? error.message : "internal error",
            type: "server_error",
            param: null,
            code: null,
          },
        },
        500,
      );
    }
  },
};

// handle serves one request.
async function handle(
  request: Request,
  env: WorkerEnv,
  ctx?: WorkerExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const base = getWebUIBasePath(env);
  const adminApi = base && url.pathname.startsWith(base + "/api/")
    ? url.pathname.slice(base.length)
    : (url.pathname.startsWith("/api/") ? url.pathname : null);

  const isTelemetryRead =
    adminApi === "/api/monitor" ||
    adminApi === "/api/logs" ||
    adminApi === "/api/logs/stream";

  // Hydrate KV-persisted auth credentials on cold isolates when env passwords are unset.
  if (adminApi && !env.ADMIN_PASSWORD && !env.WEBUI_PASSWORD && !getDynamicPasswordHash()) {
    const kvAuth = await loadWorkerAuth(env as WorkerStateEnv);
    if (kvAuth) {
      setDynamicCredentials(kvAuth.username, undefined, kvAuth.passHash, kvAuth.credVersion);
      setDynamicPassSalt(kvAuth.sessionSecret);
      setDynamicSessionSecret(kvAuth.sessionSecret);
    }
  }

  // WebUI Admin Authentication & Monitoring endpoints
  if ((adminApi === "/api/auth/setup" || adminApi === "/api/auth/signup") && request.method === "POST") {
    return handleAdminSetup(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/login" && request.method === "POST") {
    return handleAdminLogin(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/session" && request.method === "GET") {
    return handleAdminSession(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/auth/logout" && request.method === "POST") {
    return handleAdminLogout(request, CORS_HEADERS);
  }

  if (adminApi) {
    const adminSession = getValidSession(request, env as never);
    if (!adminSession) {
      return jsonResponse({ error: { message: "Session invalid or expired" } }, 401);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      const origin = request.headers.get("origin");
      if (origin && origin !== "") {
        try {
          if (new URL(origin).host.toLowerCase() !== url.host.toLowerCase()) {
            return jsonResponse({ error: { message: "origin not allowed" } }, 403);
          }
        } catch {
          return jsonResponse({ error: { message: "origin not allowed" } }, 403);
        }
      }
      const csrfHeader = request.headers.get("x-csrf-token");
      if (csrfHeader !== null && csrfHeader !== adminSession.csrf) {
        return jsonResponse({ error: { message: "CSRF token mismatch" } }, 403);
      }
    }
    await ensureWorkerStateLoaded(env as WorkerStateEnv, isTelemetryRead);
  } else {
    await ensureWorkerStateLoaded(env as WorkerStateEnv, false);
  }
  getWorkerStartTime();

  if (adminApi === "/api/account" && request.method === "PUT") {
    return handleAdminAccount(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/monitor" && request.method === "GET") {
    return handleAdminMonitor(env as never, CORS_HEADERS, url.origin);
  }
  if (adminApi === "/api/debug/models" && request.method === "GET") {
    return handleAdminModels(env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/config" && request.method === "GET") {
    return handleAdminConfig(env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/config" && request.method === "PUT") {
    return handleAdminSaveConfig(CORS_HEADERS);
  }
  if (adminApi === "/api/config/reload" && request.method === "POST") {
    return handleAdminSaveConfig(CORS_HEADERS);
  }
  if (adminApi === "/api/api-keys") {
    return handleAdminApiKeys(env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/models/sync" && request.method === "POST") {
    return handleAdminSyncModels(env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/model-quotas") {
    return handleAdminQuota(env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/debug/inference" && request.method === "POST") {
    return handleAdminDebugInference(request, env, CORS_HEADERS, ctx);
  }
  if (adminApi === "/api/logs" && request.method === "GET") {
    const after = Number(url.searchParams.get("after") ?? request.headers.get("last-event-id") ?? 0) || 0;
    return handleAdminLogs(CORS_HEADERS, after);
  }
  if (adminApi === "/api/logs/stream" && request.method === "GET") {
    const after = Number(url.searchParams.get("after") ?? request.headers.get("last-event-id") ?? 0) || 0;
    return handleAdminLogStream(CORS_HEADERS, after);
  }
  if (adminApi === "/api/update/check" && request.method === "GET") {
    return handleWorkerCheckUpdate(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/update/verify-token" && request.method === "POST") {
    return handleWorkerVerifyToken(request, env as never, CORS_HEADERS);
  }
  if (adminApi === "/api/update/apply" && request.method === "POST") {
    return handleWorkerApplyUpdate(request, env as never, CORS_HEADERS);
  }

  const normPath = base && url.pathname.startsWith(base)
    ? url.pathname.slice(base.length)
    : url.pathname;

  if (
    normPath === "/og-image.png" ||
    normPath === "/og-image" ||
    url.pathname.endsWith("/og-image.png") ||
    url.pathname.endsWith("/OpenCode2API_Banner.png")
  ) {
    const bytes = base64ToUint8Array(BANNER_PNG_BASE64);
    return new Response(bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  }

  if (
    normPath === "/og-image.webp" ||
    url.pathname.endsWith("/og-image.webp") ||
    url.pathname.endsWith("/OpenCode2API_Banner.webp")
  ) {
    const bytes = base64ToUint8Array(BANNER_WEBP_BASE64);
    return new Response(bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  }

  if (
    normPath === "/apple-touch-icon.png" ||
    url.pathname.endsWith("/apple-touch-icon.png")
  ) {
    const bytes = base64ToUint8Array(APPLE_TOUCH_ICON_PNG_BASE64);
    return new Response(bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  }

  if (
    normPath === "/favicon.ico" ||
    url.pathname.endsWith("/favicon.ico")
  ) {
    const bytes = base64ToUint8Array(FAVICON_ICO_BASE64);
    return new Response(bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": "image/x-icon",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  }

  if (
    normPath === "/favicon.svg" ||
    url.pathname.endsWith("/favicon.svg")
  ) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><path d="M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="#FFFFFF" fill-rule="evenodd"/></svg>`;
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  }

  if (isWebUIPath(url.pathname, env)) {
    if (!webuiEnabled(env)) {
      return jsonResponse({ error: { message: "not found" } }, 404);
    }
    return new Response(WEBUI_HTML, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        ...CORS_HEADERS,
      },
    });
  }

  if (url.pathname === "/") {
    const payload: Record<string, unknown> = { name: "OpenCode2API", status: "ok", version: APP_VERSION };
    return jsonResponse(payload);
  }

  if (url.pathname === "/v1/health" || url.pathname === "/healthz") {
    return jsonResponse({ status: "ok", version: APP_VERSION });
  }
  if (url.pathname === "/v1/unlimited/doctor" && request.method === "GET") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return jsonResponse(await handleWorkerDoctor());
  }
  if (url.pathname === "/v1/unlimited/hop" && request.method === "POST") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return jsonResponse(await handleWorkerHop());
  }
  if (url.pathname === "/v1/models") {
    if (!authorized(request, env)) {
      return unauthorized();
    }
    return handleWorkerModelsResponse(env, CORS_HEADERS);
  }
  const protocol = protocolFor(url.pathname);
  if (protocol === undefined) {
    return jsonResponse({ error: { message: "not found" } }, 404);
  }
  if (!authorized(request, env)) {
    return unauthorized();
  }
  const text = await request.text();
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return errorResponse(protocol, 400, "request body must be a JSON object", "invalid_request_error");
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return errorResponse(protocol, 400, "request body must be a JSON object", "invalid_request_error");
  }
  const model = typeof payload["model"] === "string" ? payload["model"] : "";
  if (model === "") {
    return errorResponse(protocol, 400, "model is required", "invalid_request_error");
  }
  const ids = deriveRequestIDs(
    headersToDict(request.headers),
    payload,
    "worker",
  );
  const metrics = getWorkerMetrics();
  metrics.enter();
  const started = Date.now();
  addWorkerLog("info", `POST ${url.pathname} (model: ${model})`, "router");
  let status = 500;
  try {
    const response = await forwardWithUnlimitedGuard(env, protocol, payload, ids, CORS_HEADERS);
    status = response.status;
    const duration = Date.now() - started;
    addWorkerLog(
      status >= 400 ? "warn" : "info",
      `POST ${url.pathname} -> ${status} (${duration}ms)`,
      "router",
    );
    return response;
  } catch (err: unknown) {
    status = 502;
    const errMsg = err instanceof Error ? err.message : String(err);
    addWorkerLog("error", `POST ${url.pathname} failed: ${errMsg}`, "router");
    throw err;
  } finally {
    metrics.leave();
    const duration = Date.now() - started;
    const isSuccess = status >= 200 && status < 400;
    metrics.record(url.pathname, status, duration, {
      modelAlias: "",
      model,
      tier: "zen",
      protocol,
      request: ids.request,
      session: ids.session,
      keyId: "",
      channel: "worker",
      anonymous: true,
      proxy: "cloudflare-worker",
      attempts: 1,
      legs: [],
      stop: "",
      tail: "",
      stream: payload["stream"] === true,
      serverKeyId: "",
      shaped: false,
      toolAlias: "",
      usage: undefined,
      usageReported: false,
      attemptOutcome: isSuccess ? "success" : "failed",
      outcome: isSuccess ? "success" : "failed",
    });
    scheduleWorkerStateSave(env as WorkerStateEnv, ctx);
  }
}

// authorized reports whether a request carries the configured API key.
function authorized(request: Request, env: WorkerEnv): boolean {
  const expected = env.API_KEY ?? "";
  if (expected === "") {
    return true;
  }
  const header = request.headers.get("x-api-key");
  if (header !== null && constantTimeStringEquals(header, expected)) {
    return true;
  }
  const authorization = request.headers.get("authorization");
  if (authorization === null) {
    return false;
  }
  return (
    authorization.toLowerCase().startsWith("bearer ") &&
    constantTimeStringEquals(authorization.slice(7).trim(), expected)
  );
}

function constantTimeStringEquals(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

const WEBUI_ROUTES = new Set([
  "dashboard",
  "overview",
  "models",
  "keys",
  "quota",
  "playground",
  "config",
  "logs",
  "account",
]);

// getWebUIBasePath normalizes the configured WebUI path into a trimmed base prefix (or empty string for root).
function getWebUIBasePath(env: WorkerEnv): string {
  const configured = (env.WEBUI_PATH ?? env.ADMIN_PATH ?? "/").trim();
  if (!configured || configured === "/") return "";
  const base = configured.startsWith("/") ? configured : "/" + configured;
  return base.replace(/\/+$/, "");
}

// isWebUIPath reports whether the requested path matches the configured WebUI route.
function isWebUIPath(pathname: string, env: WorkerEnv): boolean {
  const base = getWebUIBasePath(env);
  if (!base) {
    if (pathname === "/" || pathname === "/index.html") return true;
    const segment = pathname.replace(/^\/+/, "").split("/")[0] ?? "";
    return WEBUI_ROUTES.has(segment);
  }
  if (pathname === base || pathname === base + "/" || pathname === base + "/index.html") {
    return true;
  }
  if (pathname.startsWith(base + "/")) {
    const subpath = pathname.slice(base.length + 1);
    const segment = subpath.replace(/^\/+/, "").split("/")[0] ?? "";
    return WEBUI_ROUTES.has(segment);
  }
  return false;
}

// webuiEnabled reports whether the control WebUI is served.
function webuiEnabled(env: WorkerEnv): boolean {
  return (env.WEBUI_ENABLED ?? "true").toLowerCase() !== "false";
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export { canonicalSessionID, randomID, type RequestIDs };
