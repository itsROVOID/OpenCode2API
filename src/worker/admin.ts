import { BUILTIN_FREE_MODELS } from "../unlimited/index.js";
import { parseWorkerKeys } from "./admin-keys.js";
import { getWorkerGuard } from "./unlimited.js";
import { Metrics } from "../telemetry/metrics.js";
import {
  SESSION_COOKIE, CRED_COOKIE, SESSION_TTL_MS, SESSION_MAX_AGE_SECONDS,
  sessions, randomToken, constantTimeStringEquals, parseCookies, getValidSession,
  getExpectedPass, getExpectedUser, getDynamicPasswordHash, setDynamicCredentials,
  getDynamicPassSalt, setDynamicPassSalt, getDynamicSessionSecret, setDynamicSessionSecret,
  isPasswordConfigured, createSignedCredentialToken, hmacSha256, getSessionSecret,
  createSignedSessionToken, isSecureRequest, buildCookie, type AdminSession,
} from "./session.js";
import { saveWorkerAuth, type WorkerStateEnv } from "./state-store.js";

let workerMetrics: Metrics | null = null;

export function getWorkerMetrics(): Metrics {
  if (!workerMetrics) {
    workerMetrics = new Metrics();
  }
  return workerMetrics;
}

export function getWorkerStartTime(): number {
  return getWorkerMetrics().started;
}

export { SESSION_COOKIE, parseCookies, getValidSession, type AdminSession };
export { handleAdminAccount } from "./admin-account.js";
export { handleAdminApiKeys } from "./admin-keys.js";
export { handleAdminLogs, handleAdminLogStream } from "./admin-logs.js";
export { handleAdminModels, handleAdminSyncModels } from "./admin-models.js";
export { handleAdminDebugInference } from "./admin-inference.js";
export { handleAdminQuota } from "./admin-quota.js";
export {
  handleWorkerCheckUpdate,
  handleWorkerVerifyToken,
  handleWorkerApplyUpdate,
} from "./admin-update.js";

export async function handleAdminSetup(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  if (isPasswordConfigured(env, request)) {
    return jsonResp(
      { error: { message: "Admin credentials already configured" } },
      400,
      corsHeaders,
    );
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }
  const username = (typeof body.username === "string" ? body.username.trim() : "") || "admin";
  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return jsonResp({ error: { message: "Password is required" } }, 400, corsHeaders);
  }

  const baseSecret = env?.SESSION_SECRET || getDynamicSessionSecret() || randomToken(16);
  setDynamicSessionSecret(baseSecret);
  setDynamicPassSalt(baseSecret);
  const passHash = hmacSha256(baseSecret, password);
  const credVer = randomToken(8);
  setDynamicCredentials(username, password, passHash, credVer);
  await saveWorkerAuth(env as WorkerStateEnv, {
    username,
    passHash,
    credVersion: credVer,
    sessionSecret: baseSecret,
  });
  sessions.clear();

  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(username, csrf, expires, secret);
  sessions.set(token, { username, csrf, expires });

  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure),
  );
  if (baseSecret) {
    const credToken = createSignedCredentialToken(username, passHash, baseSecret, credVer);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536000, secure),
    );
  }
  headers.set("Content-Type", "application/json");
  return new Response(
    JSON.stringify({ success: true, username, csrf_token: csrf }) + "\n",
    { status: 200, headers },
  );
}

export async function handleAdminLogin(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }

  if (!isPasswordConfigured(env, request)) {
    return handleAdminSetup(request, env, corsHeaders);
  }

  const expectedUser = getExpectedUser(env);
  const expectedPass = getExpectedPass(env);
  const dynHash = getDynamicPasswordHash();

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  let authOk = false;
  if (dynHash) {
    const baseSecret = env?.SESSION_SECRET || getDynamicPassSalt() || getDynamicSessionSecret() || "";
    const hash = hmacSha256(baseSecret, password);
    authOk = constantTimeStringEquals(username, expectedUser) && constantTimeStringEquals(hash, dynHash);
  } else if (expectedPass) {
    authOk = constantTimeStringEquals(username, expectedUser) && constantTimeStringEquals(password, expectedPass);
  }

  if (!authOk) {
    return jsonResp(
      { error: { message: "Invalid username or password" } },
      401,
      corsHeaders,
    );
  }

  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(username, csrf, expires, secret);
  sessions.set(token, {
    username,
    csrf,
    expires,
  });

  const secure = isSecureRequest(request);
  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    buildCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS, secure),
  );
  if (dynHash && env?.SESSION_SECRET && !env?.ADMIN_PASSWORD && !env?.WEBUI_PASSWORD) {
    const credToken = createSignedCredentialToken(expectedUser, dynHash, env.SESSION_SECRET);
    headers.append(
      "Set-Cookie",
      buildCookie(CRED_COOKIE, credToken, 31536000, secure),
    );
  }
  headers.set("Content-Type", "application/json");
  return new Response(
    JSON.stringify({ success: true, username, csrf_token: csrf }) + "\n",
    { status: 200, headers },
  );
}

export function handleAdminSession(
  request: Request,
  env: Record<string, string | undefined> | undefined,
  corsHeaders: Record<string, string>,
): Response {
  const session = getValidSession(request, env);
  if (!session) {
    const configured = isPasswordConfigured(env, request);
    return jsonResp(
      {
        error: { message: "Session invalid or expired" },
        authenticated: false,
        needs_setup: !configured,
      },
      401,
      corsHeaders,
    );
  }
  // Sliding session renewal when less than half the TTL remains (cookie auth only).
  const remainingMs = session.expires - Date.now();
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...corsHeaders,
  });
  let effectiveExpires = session.expires;
  let effectiveCsrf = session.csrf;
  const hasCookieAuth = Boolean(parseCookies(request.headers.get("cookie"))[SESSION_COOKIE]);
  if (hasCookieAuth && remainingMs < SESSION_TTL_MS / 2) {
    effectiveExpires = Date.now() + SESSION_TTL_MS;
    effectiveCsrf = randomToken(16);
    const secret = getSessionSecret(env);
    const renewedToken = createSignedSessionToken(
      session.username,
      effectiveCsrf,
      effectiveExpires,
      secret,
    );
    sessions.set(renewedToken, {
      username: session.username,
      csrf: effectiveCsrf,
      expires: effectiveExpires,
    });
    headers.set(
      "Set-Cookie",
      buildCookie(SESSION_COOKIE, renewedToken, SESSION_MAX_AGE_SECONDS, isSecureRequest(request)),
    );
  }
  return new Response(
    JSON.stringify({
      authenticated: true,
      username: session.username,
      csrf_token: effectiveCsrf,
      needs_setup: false,
      ttl: Math.max(0, Math.floor((effectiveExpires - Date.now()) / 1000)),
    }) + "\n",
    { status: 200, headers },
  );
}

export function handleAdminLogout(
  request: Request,
  corsHeaders: Record<string, string>,
): Response {
  const cookieHeader = request.headers.get("cookie");
  const token = parseCookies(cookieHeader)[SESSION_COOKIE];
  if (token) {
    sessions.delete(token);
  }
  const headers = new Headers(corsHeaders);
  headers.set("Set-Cookie", buildCookie(SESSION_COOKIE, "", 0, isSecureRequest(request)));
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify({ success: true }) + "\n", {
    status: 200,
    headers,
  });
}

export function handleAdminMonitor(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
  endpoint = "",
): Response {
  const guard = getWorkerGuard();
  const snap = guard.snapshot();
  const metrics = getWorkerMetrics();
  const metricsSnap = metrics.snapshot();
  const uptime = Math.max(0, Math.floor((Date.now() - getWorkerStartTime()) / 1000));
  const { clientKeys } = parseWorkerKeys(env);
  const overview = {
    connection: {
      endpoint: endpoint.replace(/\/+$/, ""),
      api_key: clientKeys[0] ?? "",
    },
    metrics: {
      ...metricsSnap,
      uptime_seconds: uptime,
      upstream: {
        ...metricsSnap.upstream,
        lifetime: {
          ...metricsSnap.upstream?.lifetime,
          total: (metricsSnap.upstream?.lifetime?.total ?? 0) + snap.hops,
        },
      },
    },
    worker: {
      runtime: "cloudflare-worker",
      current_edge: snap.currentEdge,
      prefix64: snap.currentPrefix64,
      total_hops: snap.hops,
      blacklisted_blocks: snap.blacklist.length,
      upstream_zen: env.UPSTREAM_ZEN ?? "https://opencode.ai/zen",
      upstream_anonymous: env.UPSTREAM_ANONYMOUS ?? "https://opencode.ai/inference",
    },
  };
  return jsonResp(overview, 200, corsHeaders);
}

export function handleAdminConfig(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Response {
  return jsonResp(
    {
      runtime: "cloudflare-worker",
      listen: "edge",
      prefer: env.PREFER ?? "go",
      webui: {
        enabled: (env.WEBUI_ENABLED ?? "true").toLowerCase() !== "false",
        path: env.WEBUI_PATH ?? env.ADMIN_PATH ?? "/",
        username: getExpectedUser(env),
      },
      retry: {
        max_attempts: 3,
        timeout_seconds: 300,
      },
      logging: {
        level: "info",
        ring_size: 2000,
      },
      models: {
        free_only: (env.FREE_ONLY ?? "true").toLowerCase() !== "false",
        refresh_seconds: 300,
        count: BUILTIN_FREE_MODELS.length,
      },
      upstream: {
        zen: env.UPSTREAM_ZEN ?? "https://opencode.ai/zen",
        go: env.UPSTREAM_GO ?? "https://opencode.ai/zen/go",
        anonymous: env.UPSTREAM_ANONYMOUS ?? "https://opencode.ai/inference",
      },
    },
    200,
    corsHeaders,
  );
}

export function handleAdminSaveConfig(corsHeaders: Record<string, string>): Response {
  return jsonResp({ applied: true, restart_required: false }, 200, corsHeaders);
}

function jsonResp(data: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...cors,
    },
  });
}
