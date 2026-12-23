import type { Config } from "../../types/config.js";
import { fingerprintSecret, maskSecret } from "../../config/secrets.js";
import type { WebUIServer } from "./server.js";
import type { Metrics } from "../../telemetry/metrics.js";
import {
  getEnvClientKeys,
  getEnvGoKeys,
  getEnvZenKeys,
} from "../../config/env-keys.js";
import { APP_VERSION } from "../../config/version.js";

// A secret as the WebUI shows it.
export interface SecretView {
  id: string;
  display: string;
}

// secretView renders a masked secret.
export function secretView(value: string): SecretView {
  return { id: fingerprintSecret(value), display: maskSecret(value) };
}

// configView renders a configuration for the WebUI. The secrets are masked
// and the WebUI password is never exposed.
export function configView(config: Config): Record<string, unknown> {
  return {
    listen: config.listen,
    server_keys: config.server_keys.map(secretView),
    zen_keys: config.zen_keys.map(secretView),
    go_keys: config.go_keys.map(secretView),
    anonymous: config.anonymous,
    proxies: config.proxies.map(secretView),
    proxyfile: config.proxyfile,
    free_proxies: config.free_proxies,
    upstream: config.upstream,
    retry: config.retry,
    models: config.models,
    performance: config.performance,
    logging: config.logging,
    prefer: config.prefer,
    reasoning: config.reasoning,
    webui: {
      enabled: config.webui.enabled,
      listen: config.webui.listen,
      path: config.webui.path ?? "/",
      username: config.webui.username,
      session_ttl_minutes: config.webui.session_ttl_minutes,
    },
    effective: {
      listen: config.listen,
      webui_listen: config.webui.listen,
      webui_enabled: config.webui.enabled,
    },
  };
}

// apiKeyViews renders the local server keys.
export function apiKeyViews(
  config: Config,
  metrics?: Metrics,
): Record<string, unknown>[] {
  const usageSnapshot = metrics?.snapshot().usage;
  const envKeys = new Set(getEnvClientKeys());
  return config.server_keys.map((key, index) => {
    const id = fingerprintSecret(key);
    const meta = config.server_key_metadata[id];
    const lifetime = usageSnapshot?.lifetime.server_keys[id];
    const lastHour = usageSnapshot?.last_hour.server_keys[id];
    const isEnv = envKeys.has(key);
    return {
      id,
      name: meta?.name ?? `Key ${index + 1}`,
      display: maskSecret(key),
      enabled: meta?.disabled !== true,
      source: isEnv ? "env" : "config",
      deletable: !isEnv,
      created_at: meta?.created_at,
      usage: {
        lifetime: { requests: lifetime?.requests ?? 0 },
        last_hour: { requests: lastHour?.requests ?? 0 },
      },
    };
  });
}

// upstreamKeyViews renders the upstream Zen and Go credentials.
export function upstreamKeyViews(config: Config): Record<string, unknown>[] {
  const envZen = new Set(getEnvZenKeys());
  const envGo = new Set(getEnvGoKeys());

  const zenViews = config.zen_keys.map((key, index) => {
    const id = fingerprintSecret(key);
    const meta = config.server_key_metadata[id];
    const isEnv = envZen.has(key);
    return {
      id,
      tier: "zen",
      name: meta?.name ?? `Zen Key ${index + 1}`,
      display: maskSecret(key),
      enabled: meta?.disabled !== true,
      source: isEnv ? "env" : "config",
      deletable: !isEnv,
    };
  });

  const goViews = config.go_keys.map((key, index) => {
    const id = fingerprintSecret(key);
    const meta = config.server_key_metadata[id];
    const isEnv = envGo.has(key);
    return {
      id,
      tier: "go",
      name: meta?.name ?? `Go Key ${index + 1}`,
      display: maskSecret(key),
      enabled: meta?.disabled !== true,
      source: isEnv ? "env" : "config",
      deletable: !isEnv,
    };
  });

  return [...zenViews, ...goViews];
}

// serviceEndpoint turns the proxy listen address into the base URL clients
// should call. Wildcard binds are shown as 127.0.0.1.
export function serviceEndpoint(listen: string): string {
  const value = listen.trim();
  if (value === "") {
    return "http://127.0.0.1:8080";
  }
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value.replace(/\/+$/, "");
  }
  if (value.startsWith(":")) {
    return `http://127.0.0.1${value}`;
  }
  const wildcard = value.match(/^(?:0\.0\.0\.0|\[::\]|\*):(\d+)$/);
  if (wildcard !== null) {
    return `http://127.0.0.1:${wildcard[1]}`;
  }
  if (value === "0.0.0.0" || value === "[::]" || value === "*") {
    return "http://127.0.0.1:8080";
  }
  return `http://${value}`;
}

// primaryClientKey returns the first enabled client API key, falling back to
// the first configured key.
export function primaryClientKey(config: Config): string {
  const enabled = config.server_keys.find(
    (key) => config.server_key_metadata[fingerprintSecret(key)]?.disabled !== true,
  );
  return enabled ?? config.server_keys[0] ?? "";
}

// monitorPayload renders the monitor document.
export function monitorPayload(server: WebUIServer): Record<string, unknown> {
  const config = server.currentConfig();
  const metrics = server.gateway.metrics.snapshot();
  return {
    version: APP_VERSION,
    connection: {
      endpoint: serviceEndpoint(config.listen),
      api_key: primaryClientKey(config),
    },
    metrics,
    usage: metrics.usage,
    upstream: metrics.upstream,
    resources: {
      models: server.gateway.catalog.snapshot(),
      keys: [],
      proxies: [],
      anonymous: config.anonymous,
      metadata: {
        ready: !server.gateway.catalog.snapshot().stale,
        models: server.gateway.catalog.list().length,
        stale: server.gateway.catalog.snapshot().stale,
      },
    },
  };
}

// debugModelsPayload renders the model diagnostics.
export function debugModelsPayload(server: WebUIServer): Record<string, unknown> {
  const config = server.currentConfig();
  const models = server.gateway.catalog.list().map((model) =>
    server.gateway.catalog.diagnostic(
      model,
      "chat",
      server.gateway.hasZenKeys(),
      server.gateway.hasGoKeys(),
      config.anonymous,
    ),
  );
  return {
    models,
    keys: {
      zen: config.zen_keys.map((key, index) => ({
        id: fingerprintSecret(key),
        tier: "zen",
        display: maskSecret(key),
        index,
        failures: 0,
      })),
      go: config.go_keys.map((key, index) => ({
        id: fingerprintSecret(key),
        tier: "go",
        display: maskSecret(key),
        index,
        failures: 0,
      })),
    },
    metadata: {
      ready: !server.gateway.catalog.snapshot().stale,
      models: models.length,
      stale: server.gateway.catalog.snapshot().stale,
    },
    catalog: server.gateway.catalog.snapshot(),
    last_inference: null,
  };
}

// quotaPayload renders the Go quota state.
export function quotaPayload(server: WebUIServer): Record<string, unknown> {
  const config = server.currentConfig();
  const allGoKeys = Array.from(new Set([...config.go_keys, ...getEnvGoKeys()]));
  const accounts = allGoKeys.map((key, index) => {
    const id = fingerprintSecret(key);
    const meta = config.server_key_metadata[id];
    return {
      id,
      name: meta?.name ?? `Go Account ${index + 1}`,
      display: maskSecret(key),
      status: meta?.disabled ? "disabled" : "active",
      windows: {},
    };
  });

  return {
    models: [],
    accounts,
    scope: "shared_subscription",
    source: `${config.upstream.go}/v1/usage`,
    cache_seconds: 60,
    catalog: server.gateway.catalog.snapshot(),
    note:
      "OpenCode returns a shared subscription quota; multiple Go keys may belong to the same plan and cannot be added up.",
  };
}
