import type { IncomingMessage, ServerResponse } from "node:http";
import type { WebUIServer } from "./server.js";
import { RateLimiter } from "./rate-limiter.js";
import { writeAdminError, writeAdminJSON } from "./responses.js";
import { authVersionOf, DEFAULT_SESSION_TTL_MINUTES, SESSION_COOKIE } from "./session.js";
import { hashPassword } from "./server.js";
import { isPlainObject, stringAt } from "../../protocol/json-util.js";
import type { Config } from "../../types/config.js";

const LOGIN_LIMIT = 5;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
export const loginLimiter = new RateLimiter();

function clientIP(request: IncomingMessage): string {
  return request.socket.remoteAddress ?? "unknown";
}

export async function readJSON(
  request: IncomingMessage,
): Promise<Record<string, unknown> | undefined> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = chunk as Buffer;
    total += buffer.byteLength;
    if (total > 2 * 1024 * 1024) {
      return undefined;
    }
    chunks.push(buffer);
  }
  if (total === 0) {
    return {};
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    return isPlainObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export async function handleSetup(
  server: WebUIServer,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const current = server.currentConfig();
  const hasPassword = Boolean(current.webui.password || current.webui.password_hash);
  if (hasPassword) {
    writeAdminError(
      response,
      400,
      "already_configured",
      "admin credentials already configured",
    );
    return;
  }
  const body = await readJSON(request);
  if (body === undefined) {
    writeAdminError(
      response,
      400,
      "invalid_request",
      "request body must be a JSON object",
    );
    return;
  }
  const username = stringAt(body, "username").trim() || "admin";
  const password = stringAt(body, "password");
  if (!password) {
    writeAdminError(
      response,
      400,
      "invalid_request",
      "password cannot be empty",
    );
    return;
  }
  const webui = {
    ...current.webui,
    username,
    password_hash: hashPassword(password),
  };
  delete webui.password;
  const updated: Config = { ...current, webui };
  server.gateway.apply(updated);
  if (server.configStore) {
    server.configStore.replace(updated);
    await server.configStore.save();
  }
  server.sessions.dropAll();
  const ttl = updated.webui.session_ttl_minutes || DEFAULT_SESSION_TTL_MINUTES;
  const { token, csrf } = server.sessions.create(
    username,
    authVersionOf(server.currentConfig()),
    ttl,
  );
  response.setHeader(
    "Set-Cookie",
    server.sessionCookie(token, ttl * 60, server.isSecure(request)),
  );
  await server.stateManager?.saveNow().catch(() => undefined);
  writeAdminJSON(
    response,
    200,
    { success: true, username, csrf_token: csrf, expires_in: ttl * 60 },
    true,
  );
}

export async function handleLogin(
  server: WebUIServer,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const current = server.currentConfig();
  const hasPassword = Boolean(current.webui.password || current.webui.password_hash);
  const body = await readJSON(request);
  if (body === undefined) {
    writeAdminError(
      response,
      400,
      "invalid_request",
      "request body must be a JSON object",
    );
    return;
  }
  if (!hasPassword) {
    const username = stringAt(body, "username").trim() || "admin";
    const password = stringAt(body, "password");
    if (!password) {
      writeAdminError(
        response,
        400,
        "invalid_request",
        "password cannot be empty",
      );
      return;
    }
    const webui = {
      ...current.webui,
      username,
      password_hash: hashPassword(password),
    };
    delete webui.password;
    const updated: Config = { ...current, webui };
    server.gateway.apply(updated);
    if (server.configStore) {
      server.configStore.replace(updated);
      await server.configStore.save();
    }
    server.sessions.dropAll();
    const ttl = updated.webui.session_ttl_minutes || DEFAULT_SESSION_TTL_MINUTES;
    const { token, csrf } = server.sessions.create(
      username,
      authVersionOf(server.currentConfig()),
      ttl,
    );
    response.setHeader(
      "Set-Cookie",
      server.sessionCookie(token, ttl * 60, server.isSecure(request)),
    );
    await server.stateManager?.saveNow().catch(() => undefined);
    writeAdminJSON(
      response,
      200,
      { success: true, username, csrf_token: csrf, expires_in: ttl * 60 },
      true,
    );
    return;
  }

  const ip = clientIP(request);
  if (!loginLimiter.allow(ip, LOGIN_LIMIT, LOGIN_WINDOW_MS)) {
    writeAdminError(
      response,
      429,
      "rate_limited",
      "too many login attempts; try again later",
    );
    return;
  }
  const username = stringAt(body, "username");
  const password = stringAt(body, "password");
  if (!server.checkCredentials(username, password)) {
    writeAdminError(
      response,
      401,
      "invalid_credentials",
      "invalid username or password",
    );
    return;
  }
  loginLimiter.reset(ip);
  const ttl =
    server.currentConfig().webui.session_ttl_minutes ||
    DEFAULT_SESSION_TTL_MINUTES;
  const { token, csrf } = server.sessions.create(
    username,
    authVersionOf(server.currentConfig()),
    ttl,
  );
  response.setHeader(
    "Set-Cookie",
    server.sessionCookie(token, ttl * 60, server.isSecure(request)),
  );
  await server.stateManager?.saveNow().catch(() => undefined);
  writeAdminJSON(
    response,
    200,
    { username, csrf_token: csrf, expires_in: ttl * 60 },
    true,
  );
}

export async function handleSession(
  server: WebUIServer,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const session = server.validSession(request);
  const config = server.currentConfig();
  const hasPassword = Boolean(config.webui.password || config.webui.password_hash);
  if (session === undefined) {
    writeAdminJSON(
      response,
      401,
      {
        error: { message: "session expired or invalid" },
        authenticated: false,
        needs_setup: !hasPassword,
      },
      false,
    );
    return;
  }
  const ttl = config.webui.session_ttl_minutes || DEFAULT_SESSION_TTL_MINUTES;
  const remainingMs = session.expires - Date.now();
  const hasCookie = Boolean(request.headers.cookie?.includes(`${SESSION_COOKIE}=`));
  if (hasCookie && remainingMs < (ttl * 60_000) / 2) {
    const token = server.tokenFrom(request);
    server.sessions.renew(token, ttl);
    await server.stateManager?.saveNow().catch(() => undefined);
    response.setHeader(
      "Set-Cookie",
      server.sessionCookie(token, ttl * 60, server.isSecure(request)),
    );
  }
  writeAdminJSON(
    response,
    200,
    {
      authenticated: true,
      username: session.username,
      csrf_token: session.csrf,
      needs_setup: false,
      expires_in: Math.max(
        0,
        Math.floor((session.expires - Date.now()) / 1000),
      ),
    },
    true,
  );
}

export async function handleLogout(
  server: WebUIServer,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const token = server.tokenFrom(request);
  server.sessions.drop(token);
  await server.stateManager?.saveNow().catch(() => undefined);
  response.setHeader("Set-Cookie", server.clearCookie(server.isSecure(request)));
  writeAdminJSON(response, 200, { ok: true });
}
