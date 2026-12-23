import { dirname, resolve } from "node:path";
import { parseProxyUrl } from "../proxy/proxy-pool.js";
import {
  FREE_PROXY_PROTOCOLS,
  MAX_FREE_PROXY_COUNTRIES,
  MAX_FREE_PROXY_SOURCES,
  isAllowedFreeProxySource,
} from "../proxy/free-proxy-sources.js";
import { DEFAULT_CONFIG } from "./defaults.js";
import type {
  Config,
  FreeProxiesConfig,
  ReasoningEffort,
} from "../types/config.js";
import { DEFAULT_SESSION_TTL_MINUTES } from "../server/admin/session.js";
import { ConfigError } from "./strict-json.js";
import {
  getEnvClientKeys,
  getEnvGoKeys,
  getEnvZenKeys,
  readDotEnv,
} from "./env-keys.js";

const VALID_EFFORTS: ReasoningEffort[] = [
  "",
  "auto",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
  "none",
];

function trimList(values: string[]): string[] {
  return values.map((value) => value.trim()).filter((value) => value.length > 0);
}

function validateUrl(name: string, raw: string): void {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ConfigError(`${name} must be an http or https URL`);
  }
  const scheme = parsed.protocol.replace(":", "").toLowerCase();
  if (scheme !== "http" && scheme !== "https") {
    throw new ConfigError(`${name} must be an http or https URL`);
  }
}

function validateProxyScheme(raw: string): void {
  try {
    parseProxyUrl(raw);
  } catch (error) {
    throw new ConfigError(
      error instanceof Error ? error.message : "invalid proxy URL",
    );
  }
}

function normalizeFreeProxies(
  incoming: Partial<FreeProxiesConfig> | undefined,
): FreeProxiesConfig {
  const defaults = DEFAULT_CONFIG.free_proxies;
  const raw = incoming ?? defaults;

  const sources = trimList(raw.sources ?? defaults.sources);
  if (sources.length > MAX_FREE_PROXY_SOURCES) {
    throw new ConfigError(
      `free_proxies.sources must contain at most ${MAX_FREE_PROXY_SOURCES} URLs`,
    );
  }
  for (const source of sources) {
    if (!isAllowedFreeProxySource(source)) {
      throw new ConfigError(
        "free_proxies.sources must be https JSON or text URLs on an allowlisted host",
      );
    }
  }

  const countries: string[] = [];
  for (const rawCountry of raw.countries ?? defaults.countries) {
    const code = rawCountry.trim().toUpperCase();
    if (code === "") {
      continue;
    }
    if (!/^[A-Z]{2}$/.test(code)) {
      throw new ConfigError(
        "free_proxies.countries must be two-letter country codes",
      );
    }
    if (!countries.includes(code)) {
      if (countries.length >= MAX_FREE_PROXY_COUNTRIES) {
        throw new ConfigError(
          `free_proxies.countries must contain at most ${MAX_FREE_PROXY_COUNTRIES} codes`,
        );
      }
      countries.push(code);
    }
  }

  const protocols: string[] = [];
  for (const rawProtocol of raw.protocols ?? defaults.protocols) {
    const scheme = rawProtocol.trim().toLowerCase();
    if (scheme === "") {
      continue;
    }
    if (!(FREE_PROXY_PROTOCOLS as readonly string[]).includes(scheme)) {
      throw new ConfigError(
        "free_proxies.protocols must be http, https, socks5, or socks5h",
      );
    }
    if (!protocols.includes(scheme)) {
      protocols.push(scheme);
    }
  }

  const enabled = raw.enabled ?? defaults.enabled;
  const refreshSeconds = raw.refresh_seconds ?? defaults.refresh_seconds;
  const testTimeoutMs = raw.test_timeout_ms ?? defaults.test_timeout_ms;
  const testConcurrency = raw.test_concurrency ?? defaults.test_concurrency;
  const maxCandidates = raw.max_candidates ?? defaults.max_candidates;
  const maxActive = raw.max_active ?? defaults.max_active;

  if (refreshSeconds < 10 || refreshSeconds > 86400) {
    throw new ConfigError(
      "free_proxies.refresh_seconds must be between 10 and 86400",
    );
  }
  if (testTimeoutMs < 100 || testTimeoutMs > 60000) {
    throw new ConfigError(
      "free_proxies.test_timeout_ms must be between 100 and 60000",
    );
  }
  if (testConcurrency < 1 || testConcurrency > 200) {
    throw new ConfigError(
      "free_proxies.test_concurrency must be between 1 and 200",
    );
  }
  if (maxCandidates < 1 || maxCandidates > 5000) {
    throw new ConfigError(
      "free_proxies.max_candidates must be between 1 and 5000",
    );
  }
  if (maxActive < 1 || maxActive > 1000) {
    throw new ConfigError("free_proxies.max_active must be between 1 and 1000");
  }
  if (maxActive > maxCandidates) {
    throw new ConfigError(
      "free_proxies.max_active must not exceed max_candidates",
    );
  }
  if (enabled) {
    if (sources.length === 0) {
      throw new ConfigError(
        "free_proxies.sources must contain at least one source URL when free_proxies is enabled",
      );
    }
    if (protocols.length === 0) {
      throw new ConfigError(
        "free_proxies.protocols must contain at least one protocol when free_proxies is enabled",
      );
    }
    if (countries.length === 0 && !sources.some((source) => !source.includes("{cc}"))) {
      throw new ConfigError(
        "free_proxies.countries must be set when free_proxies.sources only contains {cc} templates",
      );
    }
  }

  return {
    enabled,
    sources,
    countries,
    protocols,
    refresh_seconds: refreshSeconds,
    test_timeout_ms: testTimeoutMs,
    test_concurrency: testConcurrency,
    max_candidates: maxCandidates,
    max_active: maxActive,
  };
}

export function normalizeEgressConfig(config: Config): Config {
  const proxies = trimList([...config.proxies]);
  for (const proxy of proxies) {
    if (proxy.toLowerCase() !== "direct") {
      validateProxyScheme(proxy);
    }
  }
  return {
    ...config,
    proxies,
    free_proxies: normalizeFreeProxies(config.free_proxies),
  };
}

export function normalizeConfig(config: Config, configPath = ""): Config {
  const normalized = { ...config };
  normalized.reasoning = {
    effort: normalized.reasoning.effort.trim().toLowerCase() as ReasoningEffort,
    effort_by_model: { ...normalized.reasoning.effort_by_model },
  };

  normalized.server_keys = trimList(normalized.server_keys);
  normalized.zen_keys = trimList(normalized.zen_keys);
  normalized.go_keys = trimList(normalized.go_keys);
  normalized.proxies = trimList(normalized.proxies);
  normalized.proxyfile = normalized.proxyfile.trim();
  normalized.free_proxies = normalizeFreeProxies(normalized.free_proxies);

  const envServerKeys = getEnvClientKeys();
  for (const key of envServerKeys) {
    if (!normalized.server_keys.includes(key)) {
      normalized.server_keys.push(key);
    }
  }
  const envZen = getEnvZenKeys();
  for (const key of envZen) {
    if (!normalized.zen_keys.includes(key)) {
      normalized.zen_keys.push(key);
    }
  }
  const envGo = getEnvGoKeys();
  for (const key of envGo) {
    if (!normalized.go_keys.includes(key)) {
      normalized.go_keys.push(key);
    }
  }

  if (normalized.prefer !== "zen" && normalized.prefer !== "go") {
    throw new ConfigError('prefer must be "zen" or "go"');
  }
  if (!normalized.listen.trim()) {
    throw new ConfigError("listen must not be empty");
  }
  normalized.upstream.zen = normalized.upstream.zen.trim();
  normalized.upstream.go = normalized.upstream.go.trim();
  normalized.upstream.anonymous = normalized.upstream.anonymous.trim();
  if (!normalized.upstream.anonymous) {
    normalized.upstream.anonymous = "https://opencode.ai/inference";
  }
  validateUrl("upstream.zen", normalized.upstream.zen);
  validateUrl("upstream.go", normalized.upstream.go);
  validateUrl("upstream.anonymous", normalized.upstream.anonymous);

  if (
    normalized.server_keys.length === 0 &&
    !normalized.anonymous &&
    !normalized.webui.enabled
  ) {
    throw new ConfigError(
      "server_keys must contain at least one local key",
    );
  }
  if (
    !normalized.anonymous &&
    !normalized.webui.enabled &&
    normalized.zen_keys.length === 0 &&
    normalized.go_keys.length === 0
  ) {
    throw new ConfigError(
      "zen_keys or go_keys must contain at least one upstream key unless anonymous is enabled",
    );
  }
  if (normalized.retry.max_attempts < 1) {
    throw new ConfigError("retry.max_attempts must be at least 1");
  }
  if (normalized.retry.timeout_seconds < 1) {
    throw new ConfigError("retry.timeout_seconds must be at least 1");
  }
  if (normalized.models.refresh_seconds < 1) {
    throw new ConfigError("models.refresh_seconds must be at least 1");
  }
  const perf = normalized.performance;
  if (
    perf.max_idle_conns < 1 ||
    perf.max_idle_conns_per_host < 1 ||
    perf.max_conns_per_host < 0 ||
    perf.idle_conn_timeout_seconds < 1 ||
    perf.connect_timeout_seconds < 1 ||
    perf.failure_cooldown_seconds < 1
  ) {
    throw new ConfigError(
      "performance values must be positive (max_conns_per_host may be zero for unlimited)",
    );
  }
  if (perf.attempt_timeout_seconds < 0) {
    throw new ConfigError(
      "performance.attempt_timeout_seconds must not be negative (0 keeps the retry timeout)",
    );
  }
  if (
    perf.first_event_timeout_seconds < 0 ||
    perf.first_event_timeout_seconds > 86400
  ) {
    throw new ConfigError(
      "performance.first_event_timeout_seconds must be between 0 and 86400",
    );
  }
  if (!["debug", "info", "warn", "error"].includes(normalized.logging.level)) {
    throw new ConfigError("logging.level must be debug, info, warn, or error");
  }
  if (
    normalized.logging.ring_size < 100 ||
    normalized.logging.ring_size > 50000
  ) {
    throw new ConfigError("logging.ring_size must be between 100 and 50000");
  }
  if (normalized.webui.password && normalized.webui.password.length < 10) {
    throw new ConfigError("webui.password must contain at least 10 characters");
  }
  if (normalized.webui.enabled) {
    normalized.webui.listen = normalized.webui.listen.trim();
    normalized.webui.username = normalized.webui.username.trim();
    const envMap = { ...readDotEnv(), ...process.env };
    const envPath = envMap.WEBUI_PATH ?? envMap.ADMIN_PATH;
    if (envPath && (!normalized.webui.path || normalized.webui.path === "/")) {
      normalized.webui.path = envPath.trim();
    }
    normalized.webui.path = (normalized.webui.path ?? "/").trim() || "/";
    if (!normalized.webui.listen) {
      throw new ConfigError(
        "webui.listen must not be empty when webui is enabled",
      );
    }
    if (!normalized.webui.username) {
      throw new ConfigError(
        "webui.username must not be empty when webui is enabled",
      );
    }
    if (!normalized.webui.password && !normalized.webui.password_hash) {
      throw new ConfigError("webui.password is required for first-time setup");
    }
    if (
      normalized.webui.session_ttl_minutes === undefined ||
      Number.isNaN(normalized.webui.session_ttl_minutes)
    ) {
      normalized.webui.session_ttl_minutes = DEFAULT_SESSION_TTL_MINUTES;
    }
    if (
      normalized.webui.session_ttl_minutes < 5 ||
      normalized.webui.session_ttl_minutes > 525600
    ) {
      throw new ConfigError(
        "webui.session_ttl_minutes must be between 5 and 525600",
      );
    }
  }
  for (const proxy of normalized.proxies) {
    if (proxy.toLowerCase() !== "direct") {
      validateProxyScheme(proxy);
    }
  }
  for (const [model, protocol] of Object.entries(normalized.models.protocols)) {
    if (!model.trim() || !["chat", "responses", "anthropic"].includes(protocol)) {
      throw new ConfigError(
        `models.protocols contains an invalid mapping "${model}": "${protocol}"`,
      );
    }
  }
  if (!VALID_EFFORTS.includes(normalized.reasoning.effort)) {
    throw new ConfigError("reasoning.effort is not a valid effort level");
  }
  for (const [model, effort] of Object.entries(normalized.reasoning.effort_by_model)) {
    if (!model.trim()) {
      throw new ConfigError(
        "reasoning.effort_by_model must not contain an empty model ID",
      );
    }
    if (!VALID_EFFORTS.includes(effort.toLowerCase() as ReasoningEffort)) {
      throw new ConfigError(
        `reasoning.effort_by_model["${model}"] is not a valid effort level`,
      );
    }
  }

  if (normalized.proxyfile && configPath) {
    normalized.proxyfile = resolve(dirname(configPath), normalized.proxyfile);
  }
  return normalized;
}
