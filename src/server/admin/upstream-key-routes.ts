import type { Config, ServerKeyMetadata } from "../../types/config.js";
import { fingerprintSecret } from "../../config/secrets.js";
import { isPlainObject, stringAt } from "../../protocol/json-util.js";
import { getEnvGoKeys, getEnvZenKeys } from "../../config/env-keys.js";
import { writeAdminError, writeAdminJSON } from "./responses.js";
import type { WebUIServer } from "./server.js";
import type { IncomingMessageLike, ResponseLike } from "./config-routes.js";

async function readJSON(
  request: IncomingMessageLike,
): Promise<Record<string, unknown> | undefined> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = chunk as Buffer;
    total += buffer.byteLength;
    if (total > 2 * 1024 * 1024) return undefined;
    chunks.push(buffer);
  }
  if (total === 0) return {};
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    return isPlainObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

// handleCreateUpstreamKey adds a new Zen or Go upstream key.
export async function handleCreateUpstreamKey(
  server: WebUIServer,
  request: IncomingMessageLike,
  response: ResponseLike,
): Promise<void> {
  const body = await readJSON(request);
  if (!body) {
    writeAdminError(response, 400, "invalid_request", "body required");
    return;
  }
  const tier = stringAt(body, "tier").toLowerCase();
  if (tier !== "zen" && tier !== "go") {
    writeAdminError(response, 400, "invalid_request", "tier must be zen or go");
    return;
  }
  const key = stringAt(body, "key").trim();
  if (!key) {
    writeAdminError(response, 400, "invalid_request", "key cannot be empty");
    return;
  }
  const name = stringAt(body, "name").trim() || `${tier.toUpperCase()} Key`;
  const config = server.currentConfig();
  const id = fingerprintSecret(key);
  const metadata: ServerKeyMetadata = {
    name,
    created_at: new Date().toISOString(),
  };
  const updated: Config = {
    ...config,
    zen_keys: tier === "zen" ? [...config.zen_keys, key] : [...config.zen_keys],
    go_keys: tier === "go" ? [...config.go_keys, key] : [...config.go_keys],
    server_key_metadata: {
      ...config.server_key_metadata,
      [id]: metadata,
    },
  };
  server.gateway.apply(updated);
  if (server.configStore) {
    server.configStore.replace(updated);
    await server.configStore.save();
  }
  writeAdminJSON(response, 201, { id, key, tier }, true);
}

// handleUpdateUpstreamKey updates metadata or removes a Zen or Go key.
export async function handleUpdateUpstreamKey(
  server: WebUIServer,
  request: IncomingMessageLike,
  response: ResponseLike,
  id: string,
): Promise<void> {
  const config = server.currentConfig();
  const envZen = new Set(getEnvZenKeys());
  const envGo = new Set(getEnvGoKeys());

  const zenIdx = config.zen_keys.findIndex((k) => fingerprintSecret(k) === id);
  const goIdx = config.go_keys.findIndex((k) => fingerprintSecret(k) === id);

  if (zenIdx < 0 && goIdx < 0) {
    writeAdminError(response, 404, "not_found", "upstream key not found");
    return;
  }

  const isZen = zenIdx >= 0;
  const key = isZen ? config.zen_keys[zenIdx]! : config.go_keys[goIdx]!;
  const isEnv = isZen ? envZen.has(key) : envGo.has(key);

  if (request.method === "DELETE") {
    if (isEnv) {
      writeAdminError(
        response,
        400,
        "key_delete_failed",
        "cannot delete an environment variable key",
      );
      return;
    }
    const updated: Config = {
      ...config,
      zen_keys: isZen
        ? config.zen_keys.filter((_, i) => i !== zenIdx)
        : [...config.zen_keys],
      go_keys: !isZen
        ? config.go_keys.filter((_, i) => i !== goIdx)
        : [...config.go_keys],
      server_key_metadata: { ...config.server_key_metadata },
    };
    delete updated.server_key_metadata[id];
    server.gateway.apply(updated);
    writeAdminJSON(response, 200, { ok: true }, true);
    return;
  }

  const body = await readJSON(request);
  if (!body) {
    writeAdminError(response, 400, "invalid_request", "body required");
    return;
  }
  const existing = config.server_key_metadata[id];
  const name = stringAt(body, "name").trim() || existing?.name || (isZen ? "Zen Key" : "Go Key");
  const meta: ServerKeyMetadata = {
    name,
    ...(existing?.created_at ? { created_at: existing.created_at } : {}),
    ...(body["enabled"] === false
      ? { disabled: true }
      : body["enabled"] === true
        ? {}
        : existing?.disabled
          ? { disabled: true }
          : {}),
  };

  const updated: Config = {
    ...config,
    server_key_metadata: {
      ...config.server_key_metadata,
      [id]: meta,
    },
  };
  server.gateway.apply(updated);
  if (server.configStore) {
    server.configStore.replace(updated);
    await server.configStore.save();
  }
  writeAdminJSON(response, 200, { ok: true }, true);
}
