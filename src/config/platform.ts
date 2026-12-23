import type { Config, LogLevel, ReasoningEffort, Tier } from "../types/config.js";
import { cloneConfig, DEFAULT_CONFIG } from "./defaults.js";
import { getEnvClientKeys, getEnvGoKeys, getEnvZenKeys } from "./env-keys.js";
import { normalizeConfig, normalizeEgressConfig } from "./normalize.js";

function boolEnv(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const value = raw.trim().toLowerCase();
  return !["false", "0", "no", "off"].includes(value);
}

function intEnv(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.floor(parsed) : fallback;
}

function assignKeyList(target: string[], incoming: string[]): void {
  for (const key of incoming) {
    if (!target.includes(key)) {
      target.push(key);
    }
  }
}

function splitListEnv(raw: string | undefined): string[] | undefined {
  if (raw === undefined || raw.trim() === "") {
    return undefined;
  }
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

// applyFreeProxyEnv overlays the free proxy switches shared by configFromEnv
// and applyPlatformEnv.
function applyFreeProxyEnv(
  config: Config,
  env: Record<string, string | undefined>,
): void {
  const fp = config.free_proxies;
  const enabled = env["FREE_PROXIES"];
  if (enabled !== undefined && enabled.trim() !== "") {
    fp.enabled = boolEnv(enabled, fp.enabled);
  }
  const countries = splitListEnv(env["FREE_PROXY_COUNTRIES"]);
  if (countries !== undefined) {
    fp.countries = countries.map((country) => country.toUpperCase());
  }
  const protocols = splitListEnv(env["FREE_PROXY_PROTOCOLS"]);
  if (protocols !== undefined) {
    fp.protocols = protocols.map((protocol) => protocol.toLowerCase());
  }
  const sources = splitListEnv(env["FREE_PROXY_SOURCES"]);
  if (sources !== undefined) {
    fp.sources = sources;
  }
  fp.refresh_seconds = intEnv(
    env["FREE_PROXY_REFRESH_SECONDS"],
    fp.refresh_seconds,
  );
  fp.test_timeout_ms = intEnv(
    env["FREE_PROXY_TIMEOUT_MS"],
    fp.test_timeout_ms,
  );
}

// configFromEnv builds a complete Config from environment variables with the
// same defaults as config.example.json. It lets Vercel, Render, Docker and a
// Linux service run without a config.json file.
export function configFromEnv(
  env: Record<string, string | undefined> = process.env,
): Config {
  const config = cloneConfig(DEFAULT_CONFIG);
  const port = env["PORT"]?.trim();
  const listenEnv = env["LISTEN"]?.trim();
  const hostEnv = env["HOST"]?.trim();
  if (listenEnv !== undefined && listenEnv !== "") {
    config.listen = listenEnv;
  } else if (port !== undefined && port !== "") {
    config.listen = `${hostEnv !== undefined && hostEnv !== "" ? hostEnv : "0.0.0.0"}:${port}`;
  } else if (hostEnv !== undefined && hostEnv !== "") {
    config.listen = `${hostEnv}:8080`;
  }

  config.anonymous = boolEnv(
    env["ANONYMOUS"] ?? env["OPENCODE_ANONYMOUS"],
    config.anonymous,
  );
  const proxiesEnv = env["PROXIES"]?.trim();
  if (proxiesEnv !== undefined && proxiesEnv !== "") {
    config.proxies = proxiesEnv
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry !== "");
  }
  const proxyFileEnv = env["PROXYFILE"]?.trim();
  if (proxyFileEnv !== undefined && proxyFileEnv !== "") {
    config.proxyfile = proxyFileEnv;
  }
  if (env["UPSTREAM_ZEN"]?.trim()) {
    config.upstream.zen = env["UPSTREAM_ZEN"].trim();
  }
  if (env["UPSTREAM_GO"]?.trim()) {
    config.upstream.go = env["UPSTREAM_GO"].trim();
  }
  if (env["UPSTREAM_ANONYMOUS"]?.trim()) {
    config.upstream.anonymous = env["UPSTREAM_ANONYMOUS"].trim();
  }
  applyFreeProxyEnv(config, env);
  const prefer = env["PREFER"]?.trim().toLowerCase();
  if (prefer === "zen" || prefer === "go") {
    config.prefer = prefer as Tier;
  }
  config.retry.max_attempts = intEnv(
    env["RETRY_MAX_ATTEMPTS"],
    config.retry.max_attempts,
  );
  config.retry.timeout_seconds = intEnv(
    env["RETRY_TIMEOUT_SECONDS"],
    config.retry.timeout_seconds,
  );
  config.models.refresh_seconds = intEnv(
    env["MODELS_REFRESH_SECONDS"],
    config.models.refresh_seconds,
  );
  config.models.free_only = boolEnv(
    env["MODELS_FREE_ONLY"],
    config.models.free_only,
  );
  const logLevel = env["LOGGING_LEVEL"] ?? env["LOG_LEVEL"];
  if (
    logLevel === "debug" ||
    logLevel === "info" ||
    logLevel === "warn" ||
    logLevel === "error"
  ) {
    config.logging.level = logLevel as LogLevel;
  }
  const perfCooldown = env["FAILURE_COOLDOWN_SECONDS"];
  if (perfCooldown !== undefined) {
    config.performance.failure_cooldown_seconds = intEnv(
      perfCooldown,
      config.performance.failure_cooldown_seconds,
    );
  }
  config.reasoning.effort = (env["REASONING_EFFORT"]?.trim().toLowerCase() ??
    config.reasoning.effort) as ReasoningEffort;

  const paasPort = port !== undefined && port !== "";
  const webuiDefault = !(env["VERCEL"] !== undefined || paasPort);
  config.webui.enabled = boolEnv(env["WEBUI_ENABLED"], webuiDefault);
  const webuiListen = env["WEBUI_LISTEN"]?.trim();
  if (webuiListen !== undefined && webuiListen !== "") {
    config.webui.listen = webuiListen;
  } else {
    const webuiPort = env["WEBUI_PORT"]?.trim();
    const webuiHost = env["WEBUI_HOST"]?.trim();
    if (webuiPort !== undefined && webuiPort !== "") {
      config.webui.listen = `${webuiHost !== undefined && webuiHost !== "" ? webuiHost : "0.0.0.0"}:${webuiPort}`;
    }
  }
  if (env["WEBUI_PATH"]?.trim() || env["ADMIN_PATH"]?.trim()) {
    config.webui.path = (env["WEBUI_PATH"] ?? env["ADMIN_PATH"] ?? "/").trim() || "/";
  }
  if (env["ADMIN_USERNAME"]?.trim()) {
    config.webui.username = env["ADMIN_USERNAME"].trim();
  }
  const webuiPassword = env["ADMIN_PASSWORD"] ?? env["WEBUI_PASSWORD"];
  if (webuiPassword !== undefined && webuiPassword !== "") {
    config.webui.password = webuiPassword;
  }

  assignKeyList(config.server_keys, getEnvClientKeys(env, false));
  assignKeyList(config.zen_keys, getEnvZenKeys(env, false));
  assignKeyList(config.go_keys, getEnvGoKeys(env, false));

  return normalizeConfig(config, "");
}

// applyPlatformEnv overlays PaaS-style environment variables (PORT/HOST and
// WebUI switches) onto a config loaded from disk. Explicit CLI overrides are
// applied by the start command afterwards.
export function applyPlatformEnv(
  config: Config,
  env: Record<string, string | undefined> = process.env,
): Config {
  const result = cloneConfig(config);
  const port = env["PORT"]?.trim();
  const listenEnv = env["LISTEN"]?.trim();
  const hostEnv = env["HOST"]?.trim();
  if (listenEnv !== undefined && listenEnv !== "") {
    result.listen = listenEnv;
  } else if (port !== undefined && port !== "") {
    const fallbackHost = hostEnv !== undefined && hostEnv !== "" ? hostEnv : "0.0.0.0";
    const index = result.listen.lastIndexOf(":");
    const configuredHost = index === -1 ? "" : result.listen.slice(0, index);
    const host = fallbackHost || configuredHost || "0.0.0.0";
    result.listen = `${host}:${port}`;
  } else if (hostEnv !== undefined && hostEnv !== "") {
    const index = result.listen.lastIndexOf(":");
    const configuredPort = index === -1 ? "8080" : result.listen.slice(index + 1);
    result.listen = `${hostEnv}:${configuredPort}`;
  }

  const webuiEnabled = env["WEBUI_ENABLED"];
  if (webuiEnabled !== undefined && webuiEnabled.trim() !== "") {
    result.webui = {
      ...result.webui,
      enabled: boolEnv(webuiEnabled, result.webui.enabled),
    };
  }
  const webuiListen = env["WEBUI_LISTEN"]?.trim();
  if (webuiListen !== undefined && webuiListen !== "") {
    result.webui = { ...result.webui, listen: webuiListen };
  } else {
    const webuiPort = env["WEBUI_PORT"]?.trim();
    const webuiHost = env["WEBUI_HOST"]?.trim();
    if (webuiPort !== undefined && webuiPort !== "") {
      result.webui = {
        ...result.webui,
        listen: `${webuiHost !== undefined && webuiHost !== "" ? webuiHost : "0.0.0.0"}:${webuiPort}`,
      };
    } else if (webuiHost !== undefined && webuiHost !== "") {
      const index = result.webui.listen.lastIndexOf(":");
      const currentPort = index === -1 ? "8081" : result.webui.listen.slice(index + 1);
      result.webui = { ...result.webui, listen: `${webuiHost}:${currentPort}` };
    }
  }
  const webuiPath = env["WEBUI_PATH"]?.trim() ?? env["ADMIN_PATH"]?.trim();
  if (webuiPath !== undefined && webuiPath !== "") {
    result.webui = { ...result.webui, path: webuiPath };
  }
  if (env["ADMIN_USERNAME"]?.trim()) {
    result.webui = { ...result.webui, username: env["ADMIN_USERNAME"].trim() };
  }
  const proxyFileEnv = env["PROXYFILE"]?.trim();
  if (proxyFileEnv !== undefined && proxyFileEnv !== "") {
    result.proxyfile = proxyFileEnv;
  }
  const proxiesEnv = env["PROXIES"]?.trim();
  if (proxiesEnv !== undefined && proxiesEnv !== "") {
    result.proxies = proxiesEnv
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry !== "");
  }
  applyFreeProxyEnv(result, env);
  const webuiPassword = env["ADMIN_PASSWORD"] ?? env["WEBUI_PASSWORD"];
  if (webuiPassword !== undefined && webuiPassword !== "") {
    const { password_hash: _previousHash, ...webui } = result.webui;
    result.webui = {
      ...webui,
      password: webuiPassword,
    };
  }
  return normalizeEgressConfig(result);
}
