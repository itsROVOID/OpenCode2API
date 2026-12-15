import { BUILTIN_FREE_MODELS } from "../unlimited/index.js";
import { getWorkerGuard } from "./unlimited.js";
import { Metrics } from "../telemetry/metrics.js";
import {
  SESSION_COOKIE, CRED_COOKIE, SESSION_TTL_MS, SESSION_MAX_AGE_SECONDS,
  sessions, randomToken, constantTimeStringEquals, parseCookies, getValidSession,
  getExpectedPass, getExpectedUser, getDynamicPasswordHash, setDynamicCredentials,
  isPasswordConfigured, createSignedCredentialToken, hmacSha256, getSessionSecret,
  createSignedSessionToken, type AdminSession,
} from "./session.js";

let workerStartTime = 0;

export function getWorkerStartTime(): number {
  if (workerStartTime <= 0 || workerStartTime < 1600000000000) {
    workerStartTime = Date.now();
  }
  return workerStartTime;
}

let workerMetrics: Metrics | null = null;

export function getWorkerMetrics(): Metrics {
  if (!workerMetrics) {
    workerMetrics = new Metrics();
  }
  return workerMetrics;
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
  if (Boolean(env?.ADMIN_PASSWORD || env?.WEBUI_PASSWORD)) {
    return jsonResp(
      { error: { message: "Admin password already set in environment variables" } },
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

  const baseSecret = `${env?.SESSION_SECRET ?? "opencode-default-secret"}`;
  const passHash = hmacSha256(baseSecret, password);
  setDynamicCredentials(username, password, passHash);

  const credToken = createSignedCredentialToken(username, passHash, baseSecret);

  const expires = Date.now() + SESSION_TTL_MS;
  const csrf = randomToken(16);
  const secret = getSessionSecret(env);
  const token = createSignedSessionToken(username, csrf, expires, secret);
  sessions.set(token, { username, csrf, expires });

  const headers = new Headers(corsHeaders);
  headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  );
  headers.append(
    "Set-Cookie",
    `${CRED_COOKIE}=${credToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`,
  );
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
    const baseSecret = `${env?.SESSION_SECRET ?? "opencode-default-secret"}`;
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

  const headers = new Headers(corsHeaders);
  headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  );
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
  return jsonResp(
    {
      authenticated: true,
      username: session.username,
      csrf_token: session.csrf,
      needs_setup: false,
      ttl: Math.max(0, Math.floor((session.expires - Date.now()) / 1000)),
    },
    200,
    corsHeaders,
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
  headers.set("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0`);
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify({ success: true }) + "\n", {
    status: 200,
    headers,
  });
}

export function handleAdminMonitor(
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Response {
  const guard = getWorkerGuard();
  const snap = guard.snapshot();
  const metrics = getWorkerMetrics();
  const metricsSnap = metrics.snapshot();
  const uptime = Math.max(0, Math.floor((Date.now() - getWorkerStartTime()) / 1000));
  const overview = {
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
      upstream_kilo: env.UPSTREAM_KILO ?? "https://api.kilo.ai/api/gateway",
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
        kilo: env.UPSTREAM_KILO ?? "https://api.kilo.ai/api/gateway",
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
    headers: { "Content-Type": "application/json", ...cors },
  });
}
