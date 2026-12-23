import type { IncomingMessage, ServerResponse } from "node:http";
import { writeAdminError, writeAdminJSON } from "./responses.js";
import { constantTimeEquals, type WebUIServer } from "./server.js";
import {
  apiKeyViews,
  configView,
  debugModelsPayload,
  monitorPayload,
  quotaPayload,
  upstreamKeyViews,
} from "./views.js";
import {
  handleAccount,
  handleCreateKey,
  handleReveal,
  handleUpdateConfig,
  type IncomingMessageLike,
  type ResponseLike,
} from "./config-routes.js";
import { handleDebugInference, handleUpdateKey } from "./key-routes.js";
import {
  handleCreateUpstreamKey,
  handleUpdateUpstreamKey,
} from "./upstream-key-routes.js";
import { handleLogs, handleLogStream } from "./log-routes.js";
import { handleCheckUpdate, handleApplyUpdate } from "./update-routes.js";
import {
  handleLogin,
  handleSession,
  handleLogout,
  handleSetup,
} from "./auth-routes.js";

// handleAdminRequest serves one admin API request.
export async function handleAdminRequest(
  server: WebUIServer,
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
): Promise<void> {
  const method = request.method ?? "GET";
  const path = url.pathname;
  if ((path === "/api/auth/setup" || path === "/api/auth/signup") && method === "POST") {
    await handleSetup(server, request, response);
    return;
  }
  if (path === "/api/auth/login" && method === "POST") {
    await handleLogin(server, request, response);
    return;
  }
  if (path === "/api/auth/session" && method === "GET") {
    await handleSession(server, request, response);
    return;
  }
  const session = server.validSession(request);
  if (session === undefined) {
    writeAdminError(response, 401, "authentication_required", "login required");
    return;
  }
  if (method !== "GET" && method !== "HEAD") {
    const csrf = request.headers["x-csrf-token"];
    if (typeof csrf !== "string" || !constantTimeEquals(csrf, session.csrf)) {
      writeAdminError(response, 403, "csrf_failed", "CSRF token mismatch");
      return;
    }
    const origin = request.headers.origin;
    if (typeof origin === "string" && origin !== "") {
      if (!originAllowed(origin, request, server.isSecure(request))) {
        writeAdminError(response, 403, "origin_failed", "origin not allowed");
        return;
      }
    }
  }
  if (path === "/api/auth/logout" && method === "POST") {
    await handleLogout(server, request, response);
    return;
  }
  if (path === "/api/config" && method === "GET") {
    writeAdminJSON(response, 200, configView(server.currentConfig()), true);
    return;
  }
  if (path === "/api/config" && method === "PUT") {
    await handleUpdateConfig(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (path === "/api/config/reload" && method === "POST") {
    writeAdminJSON(response, 200, { applied: true, restart_required: false });
    return;
  }
  if (path === "/api/config/reveal" && method === "POST") {
    await handleReveal(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (path === "/api/account" && method === "PUT") {
    await handleAccount(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (path === "/api/monitor" && method === "GET") {
    writeAdminJSON(response, 200, monitorPayload(server));
    return;
  }
  if (path === "/api/debug/models" && method === "GET") {
    writeAdminJSON(response, 200, debugModelsPayload(server), true);
    return;
  }
  if (path === "/api/models/sync" && method === "POST") {
    const result = await server.refresher?.refresh();
    if (result !== undefined && !result.ok) {
      writeAdminError(
        response,
        503,
        "models_sync_failed",
        result.error ?? "model catalog sync failed",
      );
      return;
    }
    writeAdminJSON(response, 200, {
      synced: true,
      count: server.gateway.catalog.list().length,
    });
    return;
  }
  if (path === "/api/api-keys" && method === "GET") {
    writeAdminJSON(
      response,
      200,
      {
        keys: apiKeyViews(server.currentConfig(), server.gateway.metrics),
        upstream_keys: upstreamKeyViews(server.currentConfig()),
      },
      true,
    );
    return;
  }
  if (path === "/api/upstream-keys" && method === "POST") {
    await handleCreateUpstreamKey(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (
    path.startsWith("/api/upstream-keys/") &&
    (method === "PATCH" || method === "DELETE")
  ) {
    await handleUpdateUpstreamKey(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
      path.slice("/api/upstream-keys/".length),
    );
    return;
  }
  if (path === "/api/api-keys" && method === "POST") {
    await handleCreateKey(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (
    path.startsWith("/api/api-keys/") &&
    (method === "PATCH" || method === "DELETE")
  ) {
    await handleUpdateKey(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
      path.slice("/api/api-keys/".length),
    );
    return;
  }
  if (path === "/api/models/availability" && method === "GET") {
    writeAdminJSON(response, 200, { models: [] }, true);
    return;
  }
  if (path === "/api/model-quotas" && method === "GET") {
    writeAdminJSON(response, 200, quotaPayload(server), true);
    return;
  }
  if (path === "/api/debug/inference" && method === "POST") {
    await handleDebugInference(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  if (path === "/api/logs" && method === "GET") {
    handleLogs(server, response, url);
    return;
  }
  if (path === "/api/logs/stream" && method === "GET") {
    handleLogStream(server, request, response, url);
    return;
  }
  if (path === "/api/update/check" && method === "GET") {
    await handleCheckUpdate(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
      url,
    );
    return;
  }
  if (path === "/api/update/apply" && method === "POST") {
    await handleApplyUpdate(
      server,
      request as unknown as IncomingMessageLike,
      response as unknown as ResponseLike,
    );
    return;
  }
  writeAdminError(
    response,
    404,
    "not_found",
    "management endpoint not found",
  );
}

// originAllowed reports whether a request's origin matches its host.
function originAllowed(
  origin: string,
  request: IncomingMessage,
  secure: boolean,
): boolean {
  try {
    const parsed = new URL(origin);
    const host = request.headers.host ?? "";
    if (parsed.host.toLowerCase() !== host.toLowerCase()) {
      return false;
    }
    return parsed.protocol === (secure ? "https:" : "http:");
  } catch {
    return false;
  }
}
