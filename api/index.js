// src/proxy/free-proxy-sources.ts
var FREE_PROXY_SOURCE_HOSTS = [
  "cdn.jsdelivr.net",
  "raw.githubusercontent.com"
];
var FREE_PROXY_PROTOCOLS = ["http", "https", "socks5", "socks5h"];
var MAX_FREE_PROXY_COUNTRIES = 32;
var MAX_FREE_PROXY_SOURCES = 64;
var MAX_FREE_PROXY_SOURCE_URLS = 64;
var PROXYSCRAPE_MIRROR = "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main";
var PROXIFLY_MIRROR = "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main";
var SPEEDX_LIST = "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master";
var MONOSANS_LIST = "https://raw.githubusercontent.com/monosans/proxy-list/main";
var IPLOCATE_LIST = "https://raw.githubusercontent.com/iplocate/free-proxy-list/main";
var VAKHOV_LIST = "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master";
var ROOSTERKID_LIST = "https://raw.githubusercontent.com/roosterkid/openproxylist/main";
var FREE_PROXY_ALL_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/all/data.json`;
var FREE_PROXY_COUNTRY_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/countries/{cc}/data.json`;
var DEFAULT_FREE_PROXY_SOURCES = [
  FREE_PROXY_COUNTRY_SOURCE,
  FREE_PROXY_ALL_SOURCE,
  `${PROXIFLY_MIRROR}/proxies/countries/{CC}/data.txt`,
  `${PROXIFLY_MIRROR}/proxies/all/data.txt`,
  `${MONOSANS_LIST}/proxies/all.txt`,
  `${IPLOCATE_LIST}/all-proxies.txt`,
  `${SPEEDX_LIST}/http.txt`,
  `${SPEEDX_LIST}/socks5.txt`,
  `${IPLOCATE_LIST}/protocols/http.txt`,
  `${IPLOCATE_LIST}/protocols/socks5.txt`,
  `${VAKHOV_LIST}/proxylist.json`,
  `${ROOSTERKID_LIST}/HTTPS_RAW.txt`,
  `${ROOSTERKID_LIST}/SOCKS5_RAW.txt`
];
function isValidIpv4(value) {
  const parts = value.split(".");
  if (parts.length !== 4) {
    return false;
  }
  return parts.every(
    (part) => /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255
  );
}
function isValidIpv6(raw) {
  if (!raw.includes(":") || raw.includes("%")) {
    return false;
  }
  let value = raw;
  const lastColon = value.lastIndexOf(":");
  if (value.slice(lastColon + 1).includes(".")) {
    const embedded = value.slice(lastColon + 1);
    if (!isValidIpv4(embedded)) {
      return false;
    }
    value = `${value.slice(0, lastColon + 1)}0:0`;
  }
  const halves = value.split("::");
  if (halves.length > 2) {
    return false;
  }
  const split = (part) => part === "" ? [] : part.split(":");
  const groups = [
    ...split(halves[0] ?? ""),
    ...halves.length === 2 ? split(halves[1] ?? "") : []
  ];
  if (groups.some((group) => !/^[0-9a-fA-F]{1,4}$/.test(group))) {
    return false;
  }
  return halves.length === 2 ? groups.length < 8 : groups.length === 8;
}
function ipVersionOf(value) {
  if (isValidIpv4(value)) {
    return 4;
  }
  if (isValidIpv6(value)) {
    return 6;
  }
  return 0;
}
function parseIpv4Parts(value) {
  const parts = value.split(".").map(Number);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 0];
}
function isPublicIpv4(value) {
  if (!isValidIpv4(value)) {
    return false;
  }
  const [a, b] = parseIpv4Parts(value);
  if (a === 0 || a === 10 || a === 127 || a >= 224) {
    return false;
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return false;
  }
  if (a === 169 && b === 254) {
    return false;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return false;
  }
  if (a === 192 && b === 168) {
    return false;
  }
  if (a === 198 && (b === 18 || b === 19)) {
    return false;
  }
  return true;
}
function ipv6Groups(raw) {
  if (!isValidIpv6(raw)) {
    return void 0;
  }
  let value = raw;
  const lastColon = value.lastIndexOf(":");
  if (value.slice(lastColon + 1).includes(".")) {
    const [a, b, c, d] = parseIpv4Parts(value.slice(lastColon + 1));
    value = `${value.slice(0, lastColon + 1)}${(a << 8 | b).toString(16)}:${(c << 8 | d).toString(16)}`;
  }
  const halves = value.split("::");
  const split = (part) => part === "" ? [] : part.split(":");
  const left = split(halves[0] ?? "");
  const right = halves.length === 2 ? split(halves[1] ?? "") : [];
  const fill = 8 - left.length - right.length;
  const groups = [
    ...left,
    ...Array(Math.max(fill, 0)).fill("0"),
    ...right
  ];
  return groups.slice(0, 8).map((group) => Number.parseInt(group, 16));
}
function isPublicIpv6(raw) {
  const groups = ipv6Groups(raw);
  if (groups === void 0) {
    return false;
  }
  const first = groups[0] ?? 0;
  if (groups.every((group) => group === 0)) {
    return false;
  }
  if (groups.slice(0, 7).every((group) => group === 0) && groups[7] === 1) {
    return false;
  }
  if ((first & 65024) === 64512) {
    return false;
  }
  if ((first & 65472) === 65152) {
    return false;
  }
  if ((first & 65280) === 65280) {
    return false;
  }
  const mapped = groups.slice(0, 5).every((group) => group === 0) && groups[5] === 65535;
  const nat64 = first === 100 && groups[1] === 65435 && groups.slice(2, 6).every((group) => group === 0);
  if (mapped || nat64) {
    const hi = groups[6] ?? 0;
    const lo = groups[7] ?? 0;
    const embedded = `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
    return isPublicIpv4(embedded);
  }
  return true;
}
var SOURCE_EXTENSIONS = [
  [".json", "json"],
  [".txt", "text"]
];
function freeProxySourceFormat(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return void 0;
  }
  if (parsed.protocol !== "https:") {
    return void 0;
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return void 0;
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return void 0;
  }
  const host = parsed.hostname.toLowerCase();
  if (!FREE_PROXY_SOURCE_HOSTS.includes(host)) {
    return void 0;
  }
  const path = parsed.pathname.toLowerCase();
  for (const [extension, format] of SOURCE_EXTENSIONS) {
    if (path.endsWith(extension)) {
      return format;
    }
  }
  return void 0;
}
function isAllowedFreeProxySource(raw) {
  return freeProxySourceFormat(raw) !== void 0;
}
var COUNTRY_TEMPLATE_UPPER = "{CC}";
var COUNTRY_TEMPLATE_LOWER = "{cc}";
function hasCountryTemplate(source) {
  return source.includes(COUNTRY_TEMPLATE_UPPER) || source.includes(COUNTRY_TEMPLATE_LOWER);
}
function expandCountryTemplate(template, code) {
  return template.split(COUNTRY_TEMPLATE_UPPER).join(code).split(COUNTRY_TEMPLATE_LOWER).join(code.toLowerCase());
}
function defaultProtocolForSource(raw) {
  let path;
  try {
    path = new URL(raw).pathname;
  } catch {
    return void 0;
  }
  const base = path.split("/").pop() ?? "";
  const tokens = base.toLowerCase().split(".").slice(0, -1).join(".").split(/[^a-z0-9]+/).filter((token) => token !== "");
  if (tokens.includes("socks5")) {
    return "socks5";
  }
  if (tokens.includes("https")) {
    return "https";
  }
  if (tokens.includes("http")) {
    return "http";
  }
  return void 0;
}
function countryForSource(raw) {
  let pathname;
  try {
    pathname = new URL(raw).pathname;
  } catch {
    return void 0;
  }
  const segments = pathname.split("/").filter((segment) => segment !== "");
  const index = segments.findIndex(
    (segment) => segment.toLowerCase() === "countries"
  );
  if (index < 0 || index + 1 >= segments.length) {
    return void 0;
  }
  const code = (segments[index + 1] ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : void 0;
}
function buildFreeProxySourceUrls(sources, countries) {
  const templates = sources.filter((source) => hasCountryTemplate(source));
  const plain = sources.filter((source) => !hasCountryTemplate(source));
  const codes = countries.map((country) => country.trim().toUpperCase()).filter((country) => /^[A-Z]{2}$/.test(country));
  const candidates = [];
  if (codes.length > 0 && templates.length > 0) {
    for (const template of templates) {
      for (const code of codes) {
        candidates.push(expandCountryTemplate(template, code));
      }
    }
  } else {
    candidates.push(...plain);
  }
  const seen = /* @__PURE__ */ new Set();
  const urls = [];
  for (const url of candidates) {
    if (!isAllowedFreeProxySource(url) || seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
    if (urls.length >= MAX_FREE_PROXY_SOURCE_URLS) {
      break;
    }
  }
  return urls;
}
function recordString(value, key) {
  const entry = value[key];
  return typeof entry === "string" ? entry : void 0;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSupportedProtocol(protocol) {
  return FREE_PROXY_PROTOCOLS.includes(protocol);
}
function allowsProtocol(allowed, protocol) {
  if (allowed.has(protocol)) {
    return true;
  }
  return protocol === "socks5" && allowed.has("socks5h");
}
function candidateUrl(context, protocolRaw, hostRaw, port, country) {
  const protocol = protocolRaw.trim().toLowerCase();
  if (!isSupportedProtocol(protocol) || !allowsProtocol(context.protocols, protocol)) {
    return void 0;
  }
  const host = hostRaw.trim().replace(/^\[(.*)\]$/, "$1");
  const version = ipVersionOf(host);
  if (version === 0) {
    return void 0;
  }
  if (version === 4 ? !isPublicIpv4(host) : !isPublicIpv6(host)) {
    return void 0;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return void 0;
  }
  if (context.countries.size > 0) {
    const code = (country ?? context.fallbackCountry)?.trim().toUpperCase();
    if (code === void 0 || !context.countries.has(code)) {
      return void 0;
    }
  }
  const renderedHost = version === 6 ? `[${host}]` : host;
  return `${protocol}://${renderedHost}:${port}`;
}
function splitHostPort(value) {
  const text = value.trim();
  if (text === "") {
    return void 0;
  }
  let host;
  let portText;
  if (text.startsWith("[")) {
    const end = text.indexOf("]");
    if (end < 0) {
      return void 0;
    }
    const rest = text.slice(end + 1);
    if (!rest.startsWith(":")) {
      return void 0;
    }
    host = text.slice(1, end);
    portText = rest.slice(1);
  } else {
    const index = text.lastIndexOf(":");
    if (index <= 0) {
      return void 0;
    }
    host = text.slice(0, index);
    portText = text.slice(index + 1);
    if (host.includes(":")) {
      return void 0;
    }
  }
  if (!/^[0-9]{1,5}$/.test(portText)) {
    return void 0;
  }
  return { host, port: Number(portText) };
}
function proxyLineCandidate(value, context, defaultProtocol, country) {
  const text = value.trim();
  if (text === "") {
    return void 0;
  }
  const separator = text.indexOf("://");
  if (separator >= 0) {
    const scheme = text.slice(0, separator).trim().toLowerCase();
    const authority = text.slice(separator + 3).trim();
    if (scheme === "" || authority === "" || authority.includes("@") || authority.includes("/") || authority.includes("?") || authority.includes("#")) {
      return void 0;
    }
    const parts2 = splitHostPort(authority);
    if (parts2 === void 0) {
      return void 0;
    }
    return candidateUrl(context, scheme, parts2.host, parts2.port, country);
  }
  if (defaultProtocol === void 0) {
    return void 0;
  }
  const parts = splitHostPort(text);
  if (parts === void 0) {
    return void 0;
  }
  return candidateUrl(context, defaultProtocol, parts.host, parts.port, country);
}
function portOf(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : void 0;
  }
  if (typeof value === "string" && /^[0-9]{1,5}$/.test(value.trim())) {
    return Number(value.trim());
  }
  return void 0;
}
function enabledFlag(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}
function recordProtocol(record, allowed) {
  const explicit = recordString(record, "protocol")?.trim().toLowerCase();
  if (explicit !== void 0 && explicit !== "") {
    return explicit;
  }
  const list = record["protocols"];
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (typeof entry !== "string") {
        continue;
      }
      const protocol = entry.trim().toLowerCase();
      if (isSupportedProtocol(protocol) && allowsProtocol(allowed, protocol)) {
        return protocol;
      }
    }
  }
  if (enabledFlag(record["socks5"])) {
    return "socks5";
  }
  if (enabledFlag(record["ssl"]) || enabledFlag(record["https"])) {
    return "https";
  }
  if (enabledFlag(record["http"])) {
    return "http";
  }
  return void 0;
}
function recordCountry(record) {
  const candidates = [
    recordString(record, "country_code"),
    recordString(record, "countryCode"),
    recordString(record, "country")
  ];
  const geo = record["geolocation"];
  if (isRecord(geo)) {
    candidates.push(recordString(geo, "country_code"));
    candidates.push(recordString(geo, "countryCode"));
    const geoCountry = geo["country"];
    if (typeof geoCountry === "string") {
      candidates.push(geoCountry);
    } else if (isRecord(geoCountry)) {
      candidates.push(recordString(geoCountry, "iso_code"));
      candidates.push(recordString(geoCountry, "code"));
    }
  }
  for (const candidate of candidates) {
    const code = candidate?.trim().toUpperCase();
    if (code !== void 0 && /^[A-Z]{2}$/.test(code)) {
      return code;
    }
  }
  return void 0;
}
function jsonRecords(parsed) {
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (isRecord(parsed)) {
    for (const key of ["proxies", "data"]) {
      const value = parsed[key];
      if (Array.isArray(value)) {
        return value;
      }
    }
  }
  return void 0;
}
function extractJsonCandidates(text, context, limit) {
  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("invalid free proxy source JSON");
  }
  const records = jsonRecords(parsed);
  if (records === void 0) {
    throw new Error("invalid free proxy source JSON");
  }
  const seen = /* @__PURE__ */ new Set();
  const urls = [];
  for (const raw of records) {
    if (urls.length >= limit) {
      break;
    }
    if (!isRecord(raw)) {
      continue;
    }
    const country = recordCountry(raw);
    let url;
    const proxy = recordString(raw, "proxy");
    if (proxy !== void 0) {
      url = proxyLineCandidate(proxy, context, void 0, country);
    }
    if (url === void 0) {
      const protocol = recordProtocol(raw, context.protocols);
      const host = recordString(raw, "ip") ?? recordString(raw, "host");
      const port = portOf(raw["port"]);
      if (protocol !== void 0 && host !== void 0 && port !== void 0) {
        url = candidateUrl(context, protocol, host, port, country);
      }
    }
    if (url === void 0 || seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls;
}
function extractTextCandidates(text, context, limit, defaultProtocol) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const seen = /* @__PURE__ */ new Set();
  const urls = [];
  for (const line of lines) {
    if (urls.length >= limit) {
      break;
    }
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }
    const url = proxyLineCandidate(trimmed, context, defaultProtocol, void 0);
    if (url === void 0 || seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls;
}
function detectSourceFormat(text) {
  const head = text.replace(/^\uFEFF/, "").trimStart().slice(0, 1);
  if (head === "<") {
    throw new Error("invalid free proxy source JSON");
  }
  return head === "[" || head === "{" ? "json" : "text";
}
function extractFreeProxyUrls(text, options) {
  const context = {
    protocols: new Set(
      options.protocols.map((protocol) => protocol.trim().toLowerCase())
    ),
    countries: new Set(
      options.countries.map((country) => country.trim().toUpperCase())
    ),
    fallbackCountry: options.country?.trim().toUpperCase()
  };
  const limit = Math.max(0, Math.floor(options.maxCandidates));
  const format = options.format ?? detectSourceFormat(text);
  if (format === "json") {
    return extractJsonCandidates(text, context, limit);
  }
  return extractTextCandidates(
    text,
    context,
    limit,
    options.defaultProtocol?.trim().toLowerCase()
  );
}
function mergeFreeProxyCandidates(lists, limit) {
  const cap = Math.max(0, Math.floor(limit));
  const seen = /* @__PURE__ */ new Set();
  const merged = [];
  const maxLength = lists.reduce((max, list) => Math.max(max, list.length), 0);
  for (let index = 0; index < maxLength && merged.length < cap; index += 1) {
    for (const list of lists) {
      const candidate = list[index];
      if (candidate === void 0 || seen.has(candidate)) {
        continue;
      }
      seen.add(candidate);
      merged.push(candidate);
      if (merged.length >= cap) {
        break;
      }
    }
  }
  return merged;
}
var DEFAULT_FREE_PROXY_SOURCE_MAX_BYTES = 2 * 1024 * 1024;
async function readCappedText(response, maxBytes) {
  const body = response.body;
  if (body === null) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("free proxy source response exceeds size limit");
    }
    return text;
  }
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (value !== void 0) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => void 0);
        throw new Error("free proxy source response exceeds size limit");
      }
      chunks.push(value);
    }
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(combined);
}
async function fetchFreeProxySource(url, options) {
  if (!isAllowedFreeProxySource(url)) {
    throw new Error("free proxy source URL is not allowed");
  }
  const maxBytes = options.maxBytes ?? DEFAULT_FREE_PROXY_SOURCE_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(url, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: { accept: "application/json, text/plain, */*" }
    });
    if (!response.ok) {
      throw new Error(`free proxy source returned HTTP ${response.status}`);
    }
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
      await response.body?.cancel().catch(() => void 0);
      throw new Error("free proxy source response exceeds size limit");
    }
    return await readCappedText(response, maxBytes);
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("free proxy source request timed out");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// src/config/defaults.ts
var V1_BASE = "https://opencode.ai/zen";
var DEFAULT_CONFIG = {
  listen: "127.0.0.1:8080",
  server_keys: [],
  server_key_metadata: {},
  zen_keys: [],
  go_keys: [],
  anonymous: false,
  proxies: [],
  proxyfile: "",
  free_proxies: {
    enabled: false,
    sources: [...DEFAULT_FREE_PROXY_SOURCES],
    countries: [],
    protocols: ["http", "https", "socks5"],
    refresh_seconds: 600,
    test_timeout_ms: 4e3,
    test_concurrency: 20,
    max_candidates: 300,
    max_active: 40
  },
  upstream: {
    zen: V1_BASE,
    go: "https://opencode.ai/zen/go",
    anonymous: "https://opencode.ai/inference"
  },
  retry: {
    max_attempts: 3,
    timeout_seconds: 300
  },
  models: {
    refresh_seconds: 300,
    protocols: {},
    free_only: false
  },
  performance: {
    max_idle_conns: 2048,
    max_idle_conns_per_host: 256,
    max_conns_per_host: 0,
    idle_conn_timeout_seconds: 120,
    connect_timeout_seconds: 5,
    failure_cooldown_seconds: 15,
    attempt_timeout_seconds: 0,
    first_event_timeout_seconds: 0
  },
  logging: {
    level: "info",
    ring_size: 2e3,
    dump_request_bodies: false
  },
  webui: {
    enabled: true,
    listen: "0.0.0.0:8081",
    path: "/",
    username: "admin",
    session_ttl_minutes: 480
  },
  prefer: "go",
  reasoning: {
    effort: "",
    effort_by_model: {}
  }
};
function cloneConfig(config) {
  return {
    ...config,
    server_keys: [...config.server_keys],
    server_key_metadata: { ...config.server_key_metadata },
    zen_keys: [...config.zen_keys],
    go_keys: [...config.go_keys],
    proxies: [...config.proxies],
    free_proxies: {
      ...config.free_proxies,
      sources: [...config.free_proxies.sources],
      countries: [...config.free_proxies.countries],
      protocols: [...config.free_proxies.protocols]
    },
    upstream: { ...config.upstream },
    retry: { ...config.retry },
    models: {
      ...config.models,
      protocols: { ...config.models.protocols }
    },
    performance: { ...config.performance },
    logging: { ...config.logging },
    webui: { ...config.webui },
    reasoning: {
      effort: config.reasoning.effort,
      effort_by_model: { ...config.reasoning.effort_by_model }
    }
  };
}

// src/config/env-keys.ts
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
function parseEnvLines(content) {
  const result = {};
  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (val.startsWith('"') && val.endsWith('"') || val.startsWith("'") && val.endsWith("'")) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}
function readDotEnv() {
  try {
    const envPath = resolve(process.cwd(), ".env");
    const content = readFileSync(envPath, "utf8");
    return parseEnvLines(content);
  } catch {
    return {};
  }
}
function splitKeys(raw) {
  if (!raw) return [];
  return raw.split(/[,\n]/).map((k) => k.trim()).filter((k) => k.length > 0);
}
function detectUpstreamKeyTier(key) {
  const norm = key.trim().toLowerCase();
  if (norm.startsWith("oc_sk_") || norm.startsWith("zen_") || norm.startsWith("zen-") || norm.includes("zen")) {
    return "zen";
  }
  if (norm.startsWith("go_") || norm.startsWith("go-") || norm.startsWith("go:") || norm.includes("-go-") || norm.includes("_go_") || norm.includes("-go") || norm.includes("_go") || norm.includes("opencode-go") || norm.includes("opencode_go")) {
    return "go";
  }
  return "zen";
}
function getEnvClientKeys(envSource = process.env, includeFile = true) {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const raw = merged["API_KEY"] ?? merged["API_KEYS"] ?? merged["OPENCODE2API_SERVER_KEY"] ?? merged["SERVER_KEYS"] ?? merged["SERVER_KEY"];
  return splitKeys(raw);
}
function getEnvZenKeys(envSource = process.env, includeFile = true) {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const explicit = splitKeys(
    merged["OPENCODE_ZEN_KEYS"] ?? merged["OPENCODE_ZEN_KEY"] ?? merged["ZEN_KEYS"] ?? merged["ZEN_KEY"]
  );
  const generic = splitKeys(merged["OPENCODE_KEYS"] ?? merged["OPENCODE_KEY"]);
  const autoZen = generic.filter((k) => detectUpstreamKeyTier(k) === "zen");
  return Array.from(/* @__PURE__ */ new Set([...explicit, ...autoZen]));
}
function getEnvGoKeys(envSource = process.env, includeFile = true) {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const explicit = splitKeys(
    merged["OPENCODE_GO_KEYS"] ?? merged["OPENCODE_GO_KEY"] ?? merged["GO_KEYS"] ?? merged["GO_KEY"]
  );
  const generic = splitKeys(merged["OPENCODE_KEYS"] ?? merged["OPENCODE_KEY"]);
  const autoGo = generic.filter((k) => detectUpstreamKeyTier(k) === "go");
  return Array.from(/* @__PURE__ */ new Set([...explicit, ...autoGo]));
}

// src/config/normalize.ts
import { dirname, resolve as resolve2 } from "node:path";

// src/proxy/proxy-pool.ts
import { readFileSync as readFileSync2 } from "node:fs";
var PROXY_SCHEMES = ["http", "https", "socks5", "socks5h"];
var DEFAULT_PORTS = {
  http: 80,
  https: 443,
  socks5: 1080,
  socks5h: 1080
};
function invalidProxyUrl() {
  return new Error("invalid proxy URL");
}
function decodePart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    throw invalidProxyUrl();
  }
}
function parseProxyUrl(raw) {
  const value = raw.trim();
  if (value === "" || value.toLowerCase() === "direct") {
    return void 0;
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw invalidProxyUrl();
  }
  const scheme = parsed.protocol.replace(/:$/, "").toLowerCase();
  if (!PROXY_SCHEMES.includes(scheme)) {
    throw new Error(`unsupported proxy scheme: ${scheme || "(none)"}`);
  }
  const proxyScheme = scheme;
  if (parsed.hostname === "") {
    throw invalidProxyUrl();
  }
  const port = parsed.port === "" ? DEFAULT_PORTS[proxyScheme] : Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw invalidProxyUrl();
  }
  const hostname = parsed.hostname;
  const username = parsed.username === "" ? void 0 : decodePart(parsed.username);
  const password = parsed.password === "" ? void 0 : decodePart(parsed.password);
  return {
    scheme: proxyScheme,
    hostname,
    port,
    ...username !== void 0 ? { username } : {},
    ...password !== void 0 ? { password } : {},
    label: `${hostname}:${port}`
  };
}
function readProxyFile(path) {
  return readFileSync2(path, "utf8").split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("#"));
}
function proxyEntriesFromConfig(proxies, proxyfile) {
  const fileEntries = proxyfile.trim() === "" ? [] : readProxyFile(proxyfile);
  return [...proxies, ...fileEntries];
}
var ProxyPool = class {
  #staticRoutes;
  #requireProxy;
  #routeCooldowns = /* @__PURE__ */ new Map();
  #dynamicTargets = [];
  #cursor = 0;
  constructor(entries, options = {}) {
    this.#requireProxy = options.requireProxy === true;
    const routes = [];
    for (const entry of entries) {
      const target = parseProxyUrl(entry);
      if (target === void 0) {
        if (!this.#requireProxy) {
          routes.push({ direct: true, label: "direct" });
        }
      } else {
        routes.push(target);
      }
    }
    this.#staticRoutes = routes;
  }
  get size() {
    const staticProxies = this.#staticRoutes.filter(
      (route) => !("direct" in route)
    ).length;
    return staticProxies + this.#dynamicTargets.length;
  }
  allowsDirect() {
    if (this.#requireProxy) {
      return false;
    }
    const routes = this.#routes();
    return routes.length === 0 || routes.some((route) => "direct" in route);
  }
  unavailableReason() {
    if (this.#requireProxy && this.size === 0) {
      return "no working proxy available for upstream egress";
    }
    return void 0;
  }
  setDynamicTargets(targets) {
    this.#dynamicTargets = [...targets];
    this.#cursor = 0;
    const liveLabels = new Set(
      this.#routes().filter((route) => !("direct" in route)).map((route) => route.label)
    );
    const now = Date.now();
    for (const [label, until] of this.#routeCooldowns) {
      if (!liveLabels.has(label) || until <= now) {
        this.#routeCooldowns.delete(label);
      }
    }
  }
  // markQuotaBurned cools a single proxy route after its egress IP hits a
  // quota wall. Direct routes have no proxy-specific egress identity to cool.
  markQuotaBurned(route, cooldownMs, nowMs = Date.now()) {
    if ("direct" in route) {
      return;
    }
    if (!Number.isFinite(cooldownMs) || cooldownMs <= 0) {
      return;
    }
    this.#routeCooldowns.set(route.label, nowMs + Math.round(cooldownMs));
  }
  #routeCooling(route, nowMs) {
    if ("direct" in route) {
      return false;
    }
    const until = this.#routeCooldowns.get(route.label);
    return until !== void 0 && until > nowMs;
  }
  // usableCount counts proxy routes that are not currently quota-cooling.
  usableCount(nowMs = Date.now()) {
    return this.#routes().filter(
      (route) => !("direct" in route) && !this.#routeCooling(route, nowMs)
    ).length;
  }
  // earliestCooldownRemainingMs is zero while any route is usable. Only when
  // every proxy route is cooling does it report the shortest wait to recovery.
  earliestCooldownRemainingMs(nowMs = Date.now()) {
    const proxyRoutes = this.#routes().filter(
      (route) => !("direct" in route)
    );
    if (proxyRoutes.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const route of proxyRoutes) {
      const until = this.#routeCooldowns.get(route.label);
      if (until === void 0 || until <= nowMs) {
        return 0;
      }
      earliest = Math.min(earliest, until - nowMs);
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }
  next(nowMs = Date.now()) {
    const routes = this.#routes();
    if (routes.length === 0) {
      return void 0;
    }
    const usable = routes.filter((route) => !this.#routeCooling(route, nowMs));
    if (usable.length > 0) {
      const route = usable[this.#cursor % usable.length];
      this.#cursor = (this.#cursor + 1) % usable.length;
      return route;
    }
    let earliestRoute;
    let earliestUntil = Infinity;
    for (const route of routes) {
      if ("direct" in route) {
        continue;
      }
      const until = this.#routeCooldowns.get(route.label) ?? 0;
      if (until < earliestUntil) {
        earliestUntil = until;
        earliestRoute = route;
      }
    }
    return earliestRoute ?? routes[0];
  }
  #routes() {
    return [...this.#staticRoutes, ...this.#dynamicTargets];
  }
};
function isDirectRoute(route) {
  return "direct" in route;
}

// src/protocol/sha256.ts
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
function sha256(input) {
  const h = new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  const bitLength = input.length * 8;
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64;
  const block = new Uint8Array(paddedLength);
  block.set(input);
  block[input.length] = 128;
  const view = new DataView(block.buffer);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 4294967296), false);
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15] ?? 0, 7) ^ (rotr(w[i - 15] ?? 0, 18) ^ (w[i - 15] ?? 0) >>> 3);
      const s1 = rotr(w[i - 2] ?? 0, 17) ^ (rotr(w[i - 2] ?? 0, 19) ^ (w[i - 2] ?? 0) >>> 10);
      w[i] = (w[i - 16] ?? 0) + s0 + (w[i - 7] ?? 0) + s1 >>> 0;
    }
    let a = h[0] ?? 0;
    let b = h[1] ?? 0;
    let c = h[2] ?? 0;
    let d = h[3] ?? 0;
    let e = h[4] ?? 0;
    let f = h[5] ?? 0;
    let g = h[6] ?? 0;
    let hh = h[7] ?? 0;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const temp1 = hh + S1 + ch + (K[i] ?? 0) + (w[i] ?? 0) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      hh = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h[0] = (h[0] ?? 0) + a >>> 0;
    h[1] = (h[1] ?? 0) + b >>> 0;
    h[2] = (h[2] ?? 0) + c >>> 0;
    h[3] = (h[3] ?? 0) + d >>> 0;
    h[4] = (h[4] ?? 0) + e >>> 0;
    h[5] = (h[5] ?? 0) + f >>> 0;
    h[6] = (h[6] ?? 0) + g >>> 0;
    h[7] = (h[7] ?? 0) + hh >>> 0;
  }
  const digest = new Uint8Array(32);
  const digestView = new DataView(digest.buffer);
  for (let i = 0; i < 8; i += 1) {
    digestView.setUint32(i * 4, h[i] ?? 0, false);
  }
  return digest;
}
function rotr(value, bits) {
  return (value >>> bits | value << 32 - bits) >>> 0;
}
function sha256Hex(input) {
  return toHex(sha256(utf8(input)));
}
function sha256Bytes(input) {
  return sha256(utf8(input));
}
function toHex(bytes) {
  let out = "";
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, "0");
  }
  return out;
}
function utf8(input) {
  return new TextEncoder().encode(input);
}
function randomBytes(size) {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return bytes;
}

// src/config/secrets.ts
function fingerprintSecret(value) {
  return sha256Hex(value).slice(0, 16);
}
function keyDisplayId(value) {
  if (value.length <= 5) {
    return value;
  }
  return value.slice(-5);
}
var SecretRedactor = class {
  values = [];
  replace(values) {
    this.values = [...values].sort((a, b) => b.length - a.length);
  }
  redact(text) {
    let result = text;
    for (const secret of this.values) {
      if (secret.length >= 4) {
        result = result.split(secret).join("***");
      }
    }
    return result;
  }
};

// src/server/admin/session.ts
var DEFAULT_SESSION_TTL_MINUTES = 480;

// src/config/strict-json.ts
var ConfigError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ConfigError";
  }
};

// src/config/normalize.ts
var VALID_EFFORTS = [
  "",
  "auto",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
  "none"
];
function trimList(values) {
  return values.map((value) => value.trim()).filter((value) => value.length > 0);
}
function validateUrl(name, raw) {
  let parsed;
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
function validateProxyScheme(raw) {
  try {
    parseProxyUrl(raw);
  } catch (error) {
    throw new ConfigError(
      error instanceof Error ? error.message : "invalid proxy URL"
    );
  }
}
function normalizeFreeProxies(incoming) {
  const defaults = DEFAULT_CONFIG.free_proxies;
  const raw = incoming ?? defaults;
  const sources = trimList(raw.sources ?? defaults.sources);
  if (sources.length > MAX_FREE_PROXY_SOURCES) {
    throw new ConfigError(
      `free_proxies.sources must contain at most ${MAX_FREE_PROXY_SOURCES} URLs`
    );
  }
  for (const source of sources) {
    if (!isAllowedFreeProxySource(source)) {
      throw new ConfigError(
        "free_proxies.sources must be https JSON or text URLs on an allowlisted host"
      );
    }
  }
  const countries = [];
  for (const rawCountry of raw.countries ?? defaults.countries) {
    const code = rawCountry.trim().toUpperCase();
    if (code === "") {
      continue;
    }
    if (!/^[A-Z]{2}$/.test(code)) {
      throw new ConfigError(
        "free_proxies.countries must be two-letter country codes"
      );
    }
    if (!countries.includes(code)) {
      if (countries.length >= MAX_FREE_PROXY_COUNTRIES) {
        throw new ConfigError(
          `free_proxies.countries must contain at most ${MAX_FREE_PROXY_COUNTRIES} codes`
        );
      }
      countries.push(code);
    }
  }
  const protocols = [];
  for (const rawProtocol of raw.protocols ?? defaults.protocols) {
    const scheme = rawProtocol.trim().toLowerCase();
    if (scheme === "") {
      continue;
    }
    if (!FREE_PROXY_PROTOCOLS.includes(scheme)) {
      throw new ConfigError(
        "free_proxies.protocols must be http, https, socks5, or socks5h"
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
      "free_proxies.refresh_seconds must be between 10 and 86400"
    );
  }
  if (testTimeoutMs < 100 || testTimeoutMs > 6e4) {
    throw new ConfigError(
      "free_proxies.test_timeout_ms must be between 100 and 60000"
    );
  }
  if (testConcurrency < 1 || testConcurrency > 200) {
    throw new ConfigError(
      "free_proxies.test_concurrency must be between 1 and 200"
    );
  }
  if (maxCandidates < 1 || maxCandidates > 5e3) {
    throw new ConfigError(
      "free_proxies.max_candidates must be between 1 and 5000"
    );
  }
  if (maxActive < 1 || maxActive > 1e3) {
    throw new ConfigError("free_proxies.max_active must be between 1 and 1000");
  }
  if (maxActive > maxCandidates) {
    throw new ConfigError(
      "free_proxies.max_active must not exceed max_candidates"
    );
  }
  if (enabled) {
    if (sources.length === 0) {
      throw new ConfigError(
        "free_proxies.sources must contain at least one source URL when free_proxies is enabled"
      );
    }
    if (protocols.length === 0) {
      throw new ConfigError(
        "free_proxies.protocols must contain at least one protocol when free_proxies is enabled"
      );
    }
    if (countries.length === 0 && !sources.some((source) => !source.includes("{cc}"))) {
      throw new ConfigError(
        "free_proxies.countries must be set when free_proxies.sources only contains {cc} templates"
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
    max_active: maxActive
  };
}
function normalizeConfig(config, configPath = "") {
  const normalized = { ...config };
  normalized.reasoning = {
    effort: normalized.reasoning.effort.trim().toLowerCase(),
    effort_by_model: { ...normalized.reasoning.effort_by_model }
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
  if (normalized.server_keys.length === 0 && !normalized.anonymous && !normalized.webui.enabled) {
    throw new ConfigError(
      "server_keys must contain at least one local key"
    );
  }
  if (!normalized.anonymous && !normalized.webui.enabled && normalized.zen_keys.length === 0 && normalized.go_keys.length === 0) {
    throw new ConfigError(
      "zen_keys or go_keys must contain at least one upstream key unless anonymous is enabled"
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
  if (perf.max_idle_conns < 1 || perf.max_idle_conns_per_host < 1 || perf.max_conns_per_host < 0 || perf.idle_conn_timeout_seconds < 1 || perf.connect_timeout_seconds < 1 || perf.failure_cooldown_seconds < 1) {
    throw new ConfigError(
      "performance values must be positive (max_conns_per_host may be zero for unlimited)"
    );
  }
  if (perf.attempt_timeout_seconds < 0) {
    throw new ConfigError(
      "performance.attempt_timeout_seconds must not be negative (0 keeps the retry timeout)"
    );
  }
  if (perf.first_event_timeout_seconds < 0 || perf.first_event_timeout_seconds > 86400) {
    throw new ConfigError(
      "performance.first_event_timeout_seconds must be between 0 and 86400"
    );
  }
  if (!["debug", "info", "warn", "error"].includes(normalized.logging.level)) {
    throw new ConfigError("logging.level must be debug, info, warn, or error");
  }
  if (normalized.logging.ring_size < 100 || normalized.logging.ring_size > 5e4) {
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
        "webui.listen must not be empty when webui is enabled"
      );
    }
    if (!normalized.webui.username) {
      throw new ConfigError(
        "webui.username must not be empty when webui is enabled"
      );
    }
    if (!normalized.webui.password && !normalized.webui.password_hash) {
      throw new ConfigError("webui.password is required for first-time setup");
    }
    if (normalized.webui.session_ttl_minutes === void 0 || Number.isNaN(normalized.webui.session_ttl_minutes)) {
      normalized.webui.session_ttl_minutes = DEFAULT_SESSION_TTL_MINUTES;
    }
    if (normalized.webui.session_ttl_minutes < 5 || normalized.webui.session_ttl_minutes > 525600) {
      throw new ConfigError(
        "webui.session_ttl_minutes must be between 5 and 525600"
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
        `models.protocols contains an invalid mapping "${model}": "${protocol}"`
      );
    }
  }
  if (!VALID_EFFORTS.includes(normalized.reasoning.effort)) {
    throw new ConfigError("reasoning.effort is not a valid effort level");
  }
  for (const [model, effort] of Object.entries(normalized.reasoning.effort_by_model)) {
    if (!model.trim()) {
      throw new ConfigError(
        "reasoning.effort_by_model must not contain an empty model ID"
      );
    }
    if (!VALID_EFFORTS.includes(effort.toLowerCase())) {
      throw new ConfigError(
        `reasoning.effort_by_model["${model}"] is not a valid effort level`
      );
    }
  }
  if (normalized.proxyfile && configPath) {
    normalized.proxyfile = resolve2(dirname(configPath), normalized.proxyfile);
  }
  return normalized;
}

// src/config/platform.ts
function boolEnv(raw, fallback) {
  if (raw === void 0 || raw.trim() === "") {
    return fallback;
  }
  const value = raw.trim().toLowerCase();
  return !["false", "0", "no", "off"].includes(value);
}
function intEnv(raw, fallback) {
  if (raw === void 0 || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.floor(parsed) : fallback;
}
function assignKeyList(target, incoming) {
  for (const key of incoming) {
    if (!target.includes(key)) {
      target.push(key);
    }
  }
}
function splitListEnv(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return void 0;
  }
  return raw.split(",").map((entry) => entry.trim()).filter((entry) => entry !== "");
}
function applyFreeProxyEnv(config, env) {
  const fp = config.free_proxies;
  const enabled = env["FREE_PROXIES"];
  if (enabled !== void 0 && enabled.trim() !== "") {
    fp.enabled = boolEnv(enabled, fp.enabled);
  }
  const countries = splitListEnv(env["FREE_PROXY_COUNTRIES"]);
  if (countries !== void 0) {
    fp.countries = countries.map((country) => country.toUpperCase());
  }
  const protocols = splitListEnv(env["FREE_PROXY_PROTOCOLS"]);
  if (protocols !== void 0) {
    fp.protocols = protocols.map((protocol) => protocol.toLowerCase());
  }
  const sources = splitListEnv(env["FREE_PROXY_SOURCES"]);
  if (sources !== void 0) {
    fp.sources = sources;
  }
  fp.refresh_seconds = intEnv(
    env["FREE_PROXY_REFRESH_SECONDS"],
    fp.refresh_seconds
  );
  fp.test_timeout_ms = intEnv(
    env["FREE_PROXY_TIMEOUT_MS"],
    fp.test_timeout_ms
  );
}
function configFromEnv(env = process.env) {
  const config = cloneConfig(DEFAULT_CONFIG);
  const port = env["PORT"]?.trim();
  const listenEnv = env["LISTEN"]?.trim();
  const hostEnv = env["HOST"]?.trim();
  if (listenEnv !== void 0 && listenEnv !== "") {
    config.listen = listenEnv;
  } else if (port !== void 0 && port !== "") {
    config.listen = `${hostEnv !== void 0 && hostEnv !== "" ? hostEnv : "0.0.0.0"}:${port}`;
  } else if (hostEnv !== void 0 && hostEnv !== "") {
    config.listen = `${hostEnv}:8080`;
  }
  config.anonymous = boolEnv(
    env["ANONYMOUS"] ?? env["OPENCODE_ANONYMOUS"],
    config.anonymous
  );
  const proxiesEnv = env["PROXIES"]?.trim();
  if (proxiesEnv !== void 0 && proxiesEnv !== "") {
    config.proxies = proxiesEnv.split(",").map((entry) => entry.trim()).filter((entry) => entry !== "");
  }
  const proxyFileEnv = env["PROXYFILE"]?.trim();
  if (proxyFileEnv !== void 0 && proxyFileEnv !== "") {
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
    config.prefer = prefer;
  }
  config.retry.max_attempts = intEnv(
    env["RETRY_MAX_ATTEMPTS"],
    config.retry.max_attempts
  );
  config.retry.timeout_seconds = intEnv(
    env["RETRY_TIMEOUT_SECONDS"],
    config.retry.timeout_seconds
  );
  config.models.refresh_seconds = intEnv(
    env["MODELS_REFRESH_SECONDS"],
    config.models.refresh_seconds
  );
  config.models.free_only = boolEnv(
    env["MODELS_FREE_ONLY"],
    config.models.free_only
  );
  const logLevel = env["LOGGING_LEVEL"] ?? env["LOG_LEVEL"];
  if (logLevel === "debug" || logLevel === "info" || logLevel === "warn" || logLevel === "error") {
    config.logging.level = logLevel;
  }
  const perfCooldown = env["FAILURE_COOLDOWN_SECONDS"];
  if (perfCooldown !== void 0) {
    config.performance.failure_cooldown_seconds = intEnv(
      perfCooldown,
      config.performance.failure_cooldown_seconds
    );
  }
  config.reasoning.effort = env["REASONING_EFFORT"]?.trim().toLowerCase() ?? config.reasoning.effort;
  const paasPort = port !== void 0 && port !== "";
  const webuiDefault = !(env["VERCEL"] !== void 0 || paasPort);
  config.webui.enabled = boolEnv(env["WEBUI_ENABLED"], webuiDefault);
  const webuiListen = env["WEBUI_LISTEN"]?.trim();
  if (webuiListen !== void 0 && webuiListen !== "") {
    config.webui.listen = webuiListen;
  } else {
    const webuiPort = env["WEBUI_PORT"]?.trim();
    const webuiHost = env["WEBUI_HOST"]?.trim();
    if (webuiPort !== void 0 && webuiPort !== "") {
      config.webui.listen = `${webuiHost !== void 0 && webuiHost !== "" ? webuiHost : "0.0.0.0"}:${webuiPort}`;
    }
  }
  if (env["WEBUI_PATH"]?.trim() || env["ADMIN_PATH"]?.trim()) {
    config.webui.path = (env["WEBUI_PATH"] ?? env["ADMIN_PATH"] ?? "/").trim() || "/";
  }
  if (env["ADMIN_USERNAME"]?.trim()) {
    config.webui.username = env["ADMIN_USERNAME"].trim();
  }
  const webuiPassword = env["ADMIN_PASSWORD"] ?? env["WEBUI_PASSWORD"];
  if (webuiPassword !== void 0 && webuiPassword !== "") {
    config.webui.password = webuiPassword;
  }
  assignKeyList(config.server_keys, getEnvClientKeys(env, false));
  assignKeyList(config.zen_keys, getEnvZenKeys(env, false));
  assignKeyList(config.go_keys, getEnvGoKeys(env, false));
  return normalizeConfig(config, "");
}

// src/auth/key-pool.ts
var MAX_COOLDOWN_MULTIPLIER = 8;
var KeyPool = class {
  nodes;
  next = 0;
  constructor(keys) {
    this.nodes = keys.map((key) => ({
      key,
      id: fingerprintSecret(key),
      failures: 0,
      cooldownUntil: 0
    }));
  }
  // size reports how many keys the pool holds.
  size() {
    return this.nodes.length;
  }
  // isEmpty reports whether the pool holds no keys.
  isEmpty() {
    return this.nodes.length === 0;
  }
  // keys returns the pool's keys.
  keys() {
    return this.nodes.map((node) => node.key);
  }
  // ids returns the pool's key fingerprints.
  ids() {
    return this.nodes.map((node) => node.id);
  }
  // cursor returns a cursor over the pool. The starting node is reserved per
  // cursor, so concurrent requests start on different keys.
  cursor() {
    if (this.nodes.length === 0) {
      return new KeyCursor(this, 0);
    }
    const start = this.next % this.nodes.length;
    this.next = (this.next + 1) % this.nodes.length;
    return new KeyCursor(this, start);
  }
  // cursorFor returns a cursor whose first choice is stable for the supplied
  // affinity key, so every turn of a conversation stays on the same upstream
  // key. An empty affinity keeps the round-robin behavior.
  cursorFor(affinity) {
    if (affinity === "" || this.nodes.length === 0) {
      return this.cursor();
    }
    let hash = 0xcbf29ce484222325n;
    for (const byte of Buffer.from(affinity, "utf8")) {
      hash = (hash ^ BigInt(byte)) * 0x100000001b3n & 0xffffffffffffffffn;
    }
    return new KeyCursor(this, Number(hash % BigInt(this.nodes.length)));
  }
  // markSuccess clears a key's failure count and cooldown.
  markSuccess(node) {
    node.failures = 0;
    node.cooldownUntil = 0;
  }
  // markCooldown puts a key into proactive cooldown without incrementing failures.
  markCooldown(node, delayMs, now = Date.now()) {
    if (delayMs > 0) {
      node.cooldownUntil = now + delayMs;
    }
  }
  // markFailure cools a key down after an error or a 401, 403, 429 or 5xx
  // response; any other response leaves it untouched. The cooldown doubles
  // with each consecutive failure, from the base cooldown up to eight times
  // it, and a longer Retry-After is honored in full.
  markFailure(node, status, retryAfter, cooldownSeconds, now = Date.now()) {
    const failed = status === 0 || status === 401 || status === 403 || status === 429 || status >= 500;
    if (!failed) {
      return;
    }
    node.failures += 1;
    const multiplier = 2 ** Math.min(node.failures - 1, 3);
    let delay = cooldownSeconds * 1e3 * multiplier;
    delay = Math.min(delay, cooldownSeconds * 1e3 * MAX_COOLDOWN_MULTIPLIER);
    if (retryAfter > delay) {
      delay = retryAfter;
    }
    node.cooldownUntil = now + delay;
  }
  // earliestCooldownRemainingMs returns 0 when any key is ready (or the pool
  // is empty), otherwise the shortest remaining cooldown in milliseconds.
  earliestCooldownRemainingMs(now = Date.now()) {
    if (this.nodes.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const node of this.nodes) {
      const remaining = Math.max(0, node.cooldownUntil - now);
      if (remaining === 0) {
        return 0;
      }
      if (remaining < earliest) {
        earliest = remaining;
      }
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }
};
var KeyCursor = class {
  pool;
  position;
  constructor(pool, start) {
    this.pool = pool;
    this.position = start;
  }
  // next returns the key to try, or undefined when the pool is empty.
  next() {
    const nodes = this.pool.nodes;
    if (nodes.length === 0) {
      return void 0;
    }
    const now = Date.now();
    let ready = -1;
    let earliest = -1;
    let earliestUntil = 0;
    for (let offset = 0; offset < nodes.length; offset += 1) {
      const index = (this.position + offset) % nodes.length;
      const node = nodes[index];
      if (node === void 0) {
        continue;
      }
      if (node.cooldownUntil <= now) {
        ready = index;
        break;
      }
      if (earliest < 0 || node.cooldownUntil < earliestUntil) {
        earliest = index;
        earliestUntil = node.cooldownUntil;
      }
    }
    const choice = ready >= 0 ? ready : earliest;
    if (choice < 0) {
      return void 0;
    }
    this.position = (choice + 1) % nodes.length;
    return nodes[choice];
  }
};

// src/protocol/json-util.ts
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function stringAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return "";
    }
    current = current[key];
  }
  return typeof current === "string" ? current : "";
}
function boolAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return void 0;
    }
    current = current[key];
  }
  return typeof current === "boolean" ? current : void 0;
}
function mapAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return {};
    }
    current = current[key];
  }
  return isPlainObject(current) ? current : {};
}
function sliceAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return [];
    }
    current = current[key];
  }
  return Array.isArray(current) ? current : [];
}
function anyAt(value, ...path) {
  let current = value;
  for (const key of path) {
    if (!isPlainObject(current)) {
      return void 0;
    }
    current = current[key];
  }
  return current;
}
function intAt(value, ...path) {
  const found = anyAt(value, ...path);
  return typeof found === "number" ? Math.trunc(found) : 0;
}
function firstString(...values) {
  for (const value of values) {
    if (value) {
      return value.trim();
    }
  }
  return "";
}
function put(target, key, value) {
  if (value === void 0 || value === null) {
    return;
  }
  target[key] = value;
}

// src/proxy/model-metadata.ts
function formatModelEntry(id, metadata, protocol = "chat", ownedBy = "opencode", created = Math.floor(Date.now() / 1e3)) {
  const inputModalities = metadata.inputModalities.length > 0 ? metadata.inputModalities : ["text"];
  const outputModalities = metadata.outputModalities.length > 0 ? metadata.outputModalities : ["text"];
  const hasVision = inputModalities.includes("image");
  const hasAudio = inputModalities.includes("audio");
  const hasVideo = inputModalities.includes("video");
  const hasPdf = inputModalities.includes("pdf");
  const hasFile = inputModalities.includes("file");
  const hasAttachment = metadata.attachment === true || hasVision || hasAudio || hasVideo || hasPdf || hasFile;
  const entry = {
    id,
    object: "model",
    created,
    owned_by: ownedBy
  };
  if (metadata.contextWindow > 0) {
    entry["context_window"] = metadata.contextWindow;
    entry["context_length"] = metadata.contextWindow;
  }
  if (metadata.maxInput > 0) entry["max_input"] = metadata.maxInput;
  if (metadata.maxOutput > 0) {
    entry["max_output"] = metadata.maxOutput;
    entry["max_completion_tokens"] = metadata.maxOutput;
  }
  entry["limit"] = {
    context: metadata.contextWindow,
    input: metadata.maxInput,
    output: metadata.maxOutput
  };
  entry["modalities"] = {
    input: inputModalities,
    output: outputModalities
  };
  entry["input_modalities"] = inputModalities;
  entry["output_modalities"] = outputModalities;
  entry["architecture"] = {
    modality: `${inputModalities.join("+")}->${outputModalities.join("+")}`,
    input_modalities: inputModalities,
    output_modalities: outputModalities,
    tokenizer: "Other"
  };
  const baseCaps = isPlainObject(metadata.capabilities) ? metadata.capabilities : {};
  const baseTools = isPlainObject(baseCaps["tools"]) ? baseCaps["tools"] : {};
  const baseReasoning = isPlainObject(baseCaps["reasoning"]) ? baseCaps["reasoning"] : {};
  const capabilitiesObj = {
    ...baseCaps,
    tools: { ...baseTools, supported: metadata.toolCall },
    reasoning: { ...baseReasoning, supported: metadata.reasoning },
    structured_output: metadata.structuredOutput,
    temperature: metadata.temperature ?? true,
    attachment: hasAttachment,
    input: {
      text: inputModalities.includes("text"),
      image: hasVision,
      audio: hasAudio,
      video: hasVideo,
      pdf: hasPdf,
      ...hasFile ? { file: true } : {}
    },
    output: Object.fromEntries(outputModalities.map((m) => [m, true]))
  };
  entry["capabilities"] = capabilitiesObj;
  if (metadata.reasoning) {
    entry["reasoning"] = true;
    entry["supports_reasoning"] = true;
    entry["reasoning_efforts"] = metadata.reasoningEfforts && metadata.reasoningEfforts.length > 0 ? metadata.reasoningEfforts : ["minimal", "low", "medium", "high", "xhigh", "max"];
  }
  if (metadata.toolCall) entry["tool_call"] = true;
  if (metadata.structuredOutput) entry["structured_output"] = true;
  if (hasVision) {
    entry["vision"] = true;
    entry["supports_images"] = true;
  }
  if (hasAttachment) entry["attachment"] = true;
  applyDescriptorFields(entry, metadata);
  entry["native_protocol"] = protocol;
  entry["supported_endpoints"] = [
    "/v1/chat/completions",
    "/v1/responses",
    "/v1/messages"
  ];
  return entry;
}
function applyDescriptorFields(entry, metadata) {
  if (metadata.name) entry["name"] = metadata.name;
  if (metadata.description) entry["description"] = metadata.description;
  if (metadata.family) entry["family"] = metadata.family;
  if (metadata.canonicalId) entry["canonical_id"] = metadata.canonicalId;
  if (typeof metadata.openWeights === "boolean") entry["open_weights"] = metadata.openWeights;
  if (metadata.knowledge) entry["knowledge"] = metadata.knowledge;
  if (metadata.releaseDate) entry["release_date"] = metadata.releaseDate;
  if (metadata.lastUpdated) entry["last_updated"] = metadata.lastUpdated;
  if (metadata.cost) entry["cost"] = metadata.cost;
  if (metadata.api) entry["api"] = metadata.api;
  if (metadata.recommendedApi) entry["recommended_api"] = metadata.recommendedApi;
  if (metadata.type) entry["type"] = metadata.type;
  if (metadata.status) entry["status"] = metadata.status;
  if (metadata.interleaved !== void 0) entry["interleaved"] = metadata.interleaved;
}

// src/proxy/model-discovery.ts
var CAPABILITIES_BODY_LIMIT = 64 * 1024 * 1024;
var MODELS_BODY_LIMIT = 8 * 1024 * 1024;
var DOCS_BODY_LIMIT = 8 * 1024 * 1024;
var EXTRA_FREE_MODELS = /* @__PURE__ */ new Set([
  "big-pickle",
  "stealth/crouton-alpha",
  "stealth/glyph-cluster",
  "auto",
  "main",
  "fast",
  "deep",
  "code",
  "vision",
  "vl"
]);
function isFreeModel(model) {
  const lower = model.trim().toLowerCase();
  return lower.includes("free") || EXTRA_FREE_MODELS.has(lower);
}
function nameDecision(model) {
  return {
    allowed: isFreeModel(model),
    source: "name_fallback_metadata_pending"
  };
}

// src/proxy/catalog-state.ts
function emptyCatalogState() {
  return {
    zen: {},
    go: {},
    nativeProtocols: { zen: {}, go: {} },
    unsupported: { zen: {}, go: {} },
    metadata: { zen: {}, go: {} },
    disabled: /* @__PURE__ */ new Set(),
    updatedAt: 0,
    cacheSource: "none",
    refreshAfter: 300
  };
}
function tierModels(state, tier) {
  const source = tier === "go" ? state.go : state.zen;
  return Object.keys(source).filter((model) => source[model] === true).sort();
}
function modelIDs(state) {
  return [
    .../* @__PURE__ */ new Set([...tierModels(state, "zen"), ...tierModels(state, "go")])
  ].sort();
}
function isPending(state) {
  return Object.keys(state.zen).length === 0 && Object.keys(state.go).length === 0;
}
function tierSupported(state, options, model, tier) {
  if (options.protocols[model] !== void 0) {
    return true;
  }
  if (state.unsupported[tier][model] === true) {
    return false;
  }
  if (state.nativeProtocols[tier][model] !== void 0) {
    return true;
  }
  return isPending(state);
}
function protocolFor(state, options, model, tier) {
  const configured = options.protocols[model];
  if (configured !== void 0 && configured !== "") {
    return configured;
  }
  const native = state.nativeProtocols[tier][model];
  if (native !== void 0) {
    return native;
  }
  return "chat";
}
function protocolsFor(state, options, model, keyTiers, includeZen) {
  const protocols = { zen: "chat", go: "chat" };
  if (includeZen) {
    protocols.zen = protocolFor(state, options, model, "zen");
  }
  for (const tier of keyTiers) {
    protocols[tier] = protocolFor(state, options, model, tier);
  }
  return protocols;
}
function keyTierOrder(state, options, model, hasZenKeys, hasGoKeys) {
  const pending = isPending(state);
  const order = options.prefer === "go" ? ["go", "zen"] : ["zen", "go"];
  const result = [];
  for (const tier of order) {
    const hasKeys = tier === "go" ? hasGoKeys : hasZenKeys;
    if (!hasKeys) {
      continue;
    }
    const advertised = tier === "go" ? state.go[model] : state.zen[model];
    if (!pending && advertised !== true) {
      continue;
    }
    if (!tierSupported(state, options, model, tier)) {
      continue;
    }
    result.push(tier);
  }
  return result;
}
function supported(state, options, model) {
  if (isPending(state)) {
    return true;
  }
  if (state.zen[model] === true && tierSupported(state, options, model, "zen")) {
    return true;
  }
  if (state.go[model] === true && tierSupported(state, options, model, "go")) {
    return true;
  }
  return false;
}
function emptyMetadata() {
  return {
    contextWindow: 0,
    maxInput: 0,
    maxOutput: 0,
    reasoning: false,
    toolCall: false,
    structuredOutput: false,
    inputModalities: [],
    outputModalities: []
  };
}

// src/proxy/model-catalog.ts
var ModelCatalog = class {
  state = emptyCatalogState();
  options;
  constructor(options) {
    this.options = options;
  }
  // setOptions replaces the routing options, so a configuration change takes
  // effect on the next request.
  setOptions(options) {
    this.options = options;
  }
  // isEmpty reports whether no model has been discovered yet.
  isEmpty() {
    return isPending(this.state);
  }
  // isPending reports whether the catalog has not been filled yet.
  isPending() {
    return isPending(this.state);
  }
  // tierModels returns the models a tier advertises.
  tierModels(tier) {
    return tierModels(this.state, tier);
  }
  // modelIDs returns the sorted union of the models both tiers advertise.
  modelIDs() {
    return modelIDs(this.state);
  }
  // list returns the sorted ids of the advertised models that have a usable
  // protocol on a tier advertising them. It ignores credentials, availability
  // and models.free_only.
  list() {
    return this.modelIDs().filter((model) => this.supported(model));
  }
  // supported reports whether some tier advertises a model with a usable
  // protocol.
  supported(model) {
    return supported(this.state, this.options, model);
  }
  // route plans how a model is served given which credentials exist. A free
  // model can start on the anonymous lane when the anonymous lane is enabled;
  // otherwise, and as the fallback, the key tiers are tried in prefer order.
  route(model, hasZenKeys, hasGoKeys, hasAnonymous) {
    if (this.state.disabled.has(model)) {
      throw new Error(
        `model ${JSON.stringify(model)} is disabled after a failed availability check; restore it in the WebUI or wait for the next probe`
      );
    }
    this.checkFreeOnly(model);
    const keyTiers = keyTierOrder(
      this.state,
      this.options,
      model,
      hasZenKeys,
      hasGoKeys
    );
    const decision = this.anonymousDecision(model);
    const advertised = this.state.zen[model] === true || this.state.go[model] === true;
    if (hasAnonymous && decision.allowed && (this.options.protocols[model] !== void 0 || this.state.unsupported.zen[model] !== true) && (isPending(this.state) || advertised)) {
      const protocols = protocolsFor(
        this.state,
        this.options,
        model,
        keyTiers,
        true
      );
      return {
        id: model,
        tier: "zen",
        protocol: protocols.zen,
        protocols,
        anonymous: true,
        keyTiers
      };
    }
    if (keyTiers.length > 0) {
      const tier = keyTiers[0];
      const protocols = protocolsFor(
        this.state,
        this.options,
        model,
        keyTiers,
        false
      );
      return {
        id: model,
        tier,
        protocol: protocols[tier],
        protocols,
        anonymous: false,
        keyTiers
      };
    }
    throw new Error(
      `model ${JSON.stringify(model)} is not available in the configured Zen or Go pools`
    );
  }
  // routeForTier builds a route pinned to one tier, used by the Playground's
  // per-key diagnostics. It never selects the anonymous lane and never adds a
  // fallback tier.
  routeForTier(model, tier, hasZenKeys, hasGoKeys) {
    const hasKeys = tier === "go" ? hasGoKeys : hasZenKeys;
    if (!hasKeys) {
      throw new Error(`no ${tier} key is configured`);
    }
    if (this.state.disabled.has(model)) {
      throw new Error(
        `model ${JSON.stringify(model)} is disabled after a failed availability check`
      );
    }
    this.checkFreeOnly(model);
    const advertised = tier === "go" ? this.state.go[model] : this.state.zen[model];
    if (!isPending(this.state) && advertised !== true) {
      throw new Error(
        `model ${JSON.stringify(model)} is not available in the selected ${tier} key tier`
      );
    }
    if (!tierSupported(this.state, this.options, model, tier)) {
      throw new Error(
        `model ${JSON.stringify(model)} uses an upstream protocol that is not available on the selected ${tier} key tier`
      );
    }
    const protocol = protocolFor(this.state, this.options, model, tier);
    return {
      id: model,
      tier,
      protocol,
      protocols: {
        zen: tier === "zen" ? protocol : "chat",
        go: tier === "go" ? protocol : "chat"
      },
      anonymous: false,
      keyTiers: [tier]
    };
  }
  // diagnostic explains the protocol choice and the route of a model. It never
  // fails: a routing error is reported in routeError.
  diagnostic(model, requested, hasZenKeys, hasGoKeys, hasAnonymous) {
    const configured = this.options.protocols[model];
    const explicit = configured !== void 0 && configured !== "";
    const zenKnown = this.state.nativeProtocols.zen[model] !== void 0;
    const goKnown = this.state.nativeProtocols.go[model] !== void 0;
    const nativeProtocols = {
      zen: protocolFor(this.state, this.options, model, "zen"),
      go: protocolFor(this.state, this.options, model, "go")
    };
    let source = "configured";
    if (!explicit) {
      source = zenKnown || goKnown ? "upstream" : "default";
    }
    let protocol = explicit ? configured : nativeProtocols.zen;
    if (!explicit && this.options.prefer === "go") {
      protocol = nativeProtocols.go;
    }
    const diagnostic = {
      model,
      requestedProtocol: requested,
      nativeProtocol: protocol,
      nativeProtocols,
      protocolSource: source,
      availableZen: this.state.zen[model] === true,
      availableGo: this.state.go[model] === true,
      tier: "",
      anonymous: false,
      keyTiers: [],
      anonymousEligibility: this.anonymousDecision(model),
      routeError: ""
    };
    try {
      const route = this.route(model, hasZenKeys, hasGoKeys, hasAnonymous);
      diagnostic.nativeProtocol = route.protocol;
      diagnostic.nativeProtocols = route.protocols;
      diagnostic.tier = route.tier;
      diagnostic.anonymous = route.anonymous;
      diagnostic.keyTiers = [...route.keyTiers];
      diagnostic.metadata = this.metadataForTier(model, route.tier);
    } catch (error) {
      diagnostic.routeError = error instanceof Error ? error.message : String(error);
      const fallbackTier = this.options.prefer === "go" ? "go" : "zen";
      diagnostic.metadata = this.metadataForTier(model, fallbackTier);
    }
    return diagnostic;
  }
  // availableModels provides discovery and readiness with the same route
  // filtering, including configured key tiers and anonymous eligibility.
  availableModels(hasZenKeys, hasGoKeys, hasAnonymous) {
    const routes = [];
    for (const model of this.modelIDs()) {
      if (!this.supported(model)) {
        continue;
      }
      try {
        routes.push(this.route(model, hasZenKeys, hasGoKeys, hasAnonymous));
      } catch {
      }
    }
    const snapshot = this.snapshot();
    snapshot.exposed = routes.length;
    return { routes, snapshot };
  }
  // snapshot summarizes the catalog without route filtering.
  snapshot() {
    const ids = this.modelIDs();
    let exposed = 0;
    for (const model of ids) {
      if (this.supported(model)) {
        exposed += 1;
      }
    }
    let stale = this.state.cacheSource === "disk";
    if (this.state.updatedAt > 0 && this.state.refreshAfter > 0) {
      const limit = Math.max(2 * this.state.refreshAfter, 60);
      stale = stale || Date.now() - this.state.updatedAt > limit * 1e3;
    }
    return {
      zen: Object.keys(this.state.zen).length,
      go: Object.keys(this.state.go).length,
      total: ids.length,
      exposed,
      updatedAt: this.state.updatedAt,
      cacheSource: this.state.cacheSource,
      stale
    };
  }
  // metadataForTier returns the rich per-model metadata for the tier that
  // will actually serve the request.
  metadataForTier(model, tier) {
    return this.state.metadata[tier][model] ?? emptyMetadata();
  }
  // anonymousDecision reports whether a model may be served on the anonymous
  // lane.
  anonymousDecision(model) {
    return nameDecision(model);
  }
  // isFree reports whether the catalog considers the model free-tier.
  isFree(model) {
    return this.anonymousDecision(model).allowed;
  }
  // setDisabled marks a model as unavailable after a failed availability check.
  setDisabled(model, disabled) {
    if (disabled) {
      this.state.disabled.add(model);
    } else {
      this.state.disabled.delete(model);
    }
  }
  // disabledModels lists the models a failed availability check disabled.
  disabledModels() {
    return [...this.state.disabled].sort();
  }
  // applyTier replaces the models a tier advertises.
  applyTier(tier, models) {
    const target = {};
    for (const model of models) {
      target[model] = true;
    }
    if (tier === "go") {
      this.state.go = target;
    } else {
      this.state.zen = target;
    }
  }
  // applyCapabilities merges the capability data of both tiers without wiping
  // richer metadata already collected from /v1/models.
  applyCapabilities(capabilities) {
    this.state.nativeProtocols = {
      zen: { ...this.state.nativeProtocols.zen, ...capabilities.protocols.zen },
      go: { ...this.state.nativeProtocols.go, ...capabilities.protocols.go }
    };
    this.state.unsupported = {
      zen: { ...capabilities.unsupported.zen },
      go: { ...capabilities.unsupported.go }
    };
    this.state.metadata = {
      zen: mergeMetadataMap(this.state.metadata.zen, capabilities.metadata.zen),
      go: mergeMetadataMap(this.state.metadata.go, capabilities.metadata.go)
    };
  }
  // applyMetadata stores discovered metadata and native protocol for one model.
  applyMetadata(tier, modelID, metadata, protocol) {
    this.state.metadata[tier][modelID] = metadata;
    if (protocol !== void 0) {
      this.state.nativeProtocols[tier][modelID] = protocol;
    }
  }
  // markLive records that the catalog was filled from the live endpoints.
  markLive(refreshAfter) {
    this.state.updatedAt = Date.now();
    this.state.cacheSource = "live";
    this.state.refreshAfter = refreshAfter;
  }
  // markDisk records that the catalog was loaded from the cache file.
  markDisk(refreshAfter) {
    this.state.cacheSource = "disk";
    this.state.refreshAfter = refreshAfter;
  }
  // checkFreeOnly rejects a model that is not free when free_only is enabled.
  checkFreeOnly(model) {
    if (!this.options.freeOnly) {
      return;
    }
    if (!this.isFree(model)) {
      throw new Error(
        `model ${JSON.stringify(model)} is not free and models.free_only is enabled`
      );
    }
  }
};
function mergeMetadataMap(existing, incoming) {
  const merged = { ...existing };
  for (const [id, next] of Object.entries(incoming)) {
    const prev = merged[id];
    if (prev === void 0) {
      merged[id] = next;
      continue;
    }
    const inputModalities = Array.from(
      /* @__PURE__ */ new Set([...prev.inputModalities, ...next.inputModalities])
    );
    const outputModalities = Array.from(
      /* @__PURE__ */ new Set([...prev.outputModalities, ...next.outputModalities])
    );
    const capabilities = prev.capabilities || next.capabilities ? { ...next.capabilities ?? {}, ...prev.capabilities ?? {} } : void 0;
    merged[id] = {
      ...next,
      ...prev,
      contextWindow: prev.contextWindow || next.contextWindow,
      maxInput: prev.maxInput || next.maxInput,
      maxOutput: prev.maxOutput || next.maxOutput,
      reasoning: prev.reasoning || next.reasoning,
      toolCall: prev.toolCall || next.toolCall,
      structuredOutput: prev.structuredOutput || next.structuredOutput,
      inputModalities: inputModalities.length > 0 ? inputModalities : ["text"],
      outputModalities: outputModalities.length > 0 ? outputModalities : ["text"],
      temperature: prev.temperature ?? next.temperature,
      attachment: prev.attachment ?? next.attachment,
      reasoningEfforts: prev.reasoningEfforts ?? next.reasoningEfforts,
      capabilities
    };
  }
  return merged;
}

// src/protocol/paths.ts
function protocolPath(protocol) {
  switch (protocol) {
    case "responses":
      return "/v1/responses";
    case "anthropic":
      return "/v1/messages";
    case "systemone":
      return "/v1/systemone";
    default:
      return "/v1/chat/completions";
  }
}

// src/protocol/lanes.ts
var V2_USER_AGENT = "opencode/latest/2.2.5/cli";
var V1_RESPONSES_SDK = "4.0.40";
var V1_ANTHROPIC_SDK = "4.0.46";
var V1_CHAT_SDK = "4.0.23";
function isV1Upstream(baseURL) {
  const normalized = baseURL.trim().toLowerCase().replace(/\/+$/, "");
  return normalized === V1_BASE || normalized.endsWith("/zen");
}
function v1ProviderUtils(protocol) {
  switch (protocol) {
    case "responses":
      return V1_RESPONSES_SDK;
    case "anthropic":
      return V1_ANTHROPIC_SDK;
    default:
      return V1_CHAT_SDK;
  }
}
function v1UserAgent(providerUtils) {
  return `opencode/1.19.3 ai-sdk/provider-utils/${providerUtils} runtime/bun/1.3.14`;
}
function tierBaseURL(upstream, tier) {
  return tier === "go" ? upstream.go : upstream.zen;
}
function upstreamURL(baseURL, protocol) {
  const trimmed = baseURL.replace(/\/+$/, "");
  if (trimmed.toLowerCase().endsWith("/inference")) {
    const family = protocol === "anthropic" ? "/anthropic" : "/openai";
    return `${trimmed}${family}${protocolPath(protocol)}`;
  }
  return trimmed + protocolPath(protocol);
}

// src/protocol/identity.ts
var BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
var CANONICAL_SESSION_PATTERN = /^ses_[0-9a-f]{12}[0-9A-Za-z]{14}$/;
var DESCENDING_TIME_PART_PATTERN = /^[0-9a-f]{9}f[c-f][0-9a-f]$/;
var CLAUDE_CODE_SESSION_PATTERN = /_session_([0-9A-Fa-f-]{36})$/;
function isOfficialSessionID(signal) {
  return CANONICAL_SESSION_PATTERN.test(signal) && DESCENDING_TIME_PART_PATTERN.test(signal.slice(4, 16));
}
function canonicalSessionID(signal) {
  if (isOfficialSessionID(signal)) {
    return signal;
  }
  const sum = sha256Bytes(`ses\0${signal}`);
  const timePart = descendingTimePart(sum.subarray(0, 6));
  const randomPart = base62Fixed(sum.subarray(6, 16), 14);
  return `ses_${timePart}${randomPart}`;
}
function descendingTimePart(hash) {
  const current = (BigInt(hash[0] ?? 0) << 28n | BigInt(hash[1] ?? 0) << 20n | BigInt(hash[2] ?? 0) << 12n | BigInt(hash[3] ?? 0) << 4n | BigInt(hash[4] ?? 0) >> 4n) << 12n;
  const withCounter = current | 1n;
  const inverted = ~withCounter & 0xffffffffffffn;
  return inverted.toString(16).padStart(12, "0");
}
function base62Fixed(bytes, width) {
  let value = 0n;
  for (const byte of bytes) {
    value = value << 8n | BigInt(byte);
  }
  const base = 62n;
  const out = new Array(width);
  for (let i = width - 1; i >= 0; i--) {
    const remainder = value % base;
    value /= base;
    out[i] = BASE62[Number(remainder)] ?? "0";
  }
  return out.join("");
}
function randomBase62(length) {
  const bytes = randomBytes(length);
  let out = "";
  for (const byte of bytes) {
    out += BASE62[byte % 62];
  }
  return out;
}
var ascendingLast = 0n;
var ascendingCounter = 0n;
function ascendingID(prefix, now = Date.now()) {
  const ms = BigInt(now);
  if (ms !== ascendingLast) {
    ascendingLast = ms;
    ascendingCounter = 0n;
  }
  ascendingCounter += 1n;
  const value = BigInt.asUintN(48, ms << 12n | ascendingCounter);
  const timePart = value.toString(16).padStart(12, "0");
  return `${prefix}_${timePart}${randomBase62(14)}`;
}
function mintFreshSessionID(now = Date.now()) {
  const ms = BigInt(now);
  if (ms !== ascendingLast) {
    ascendingLast = ms;
    ascendingCounter = 0n;
  }
  ascendingCounter = ascendingCounter + 1n & 0xfffn;
  if (ascendingCounter === 0n) {
    ascendingCounter = 1n;
  }
  const raw = ms << 12n | ascendingCounter;
  const inverted = ~raw & 0xffffffffffffn;
  const timePart = inverted.toString(16).padStart(12, "0");
  return `ses_${timePart}${randomBase62(14)}`;
}
function randomID(prefix, size) {
  return `${prefix}_${toHex(randomBytes(size))}`;
}
function asPrefix(id, prefix) {
  if (id.startsWith(`${prefix}_`)) {
    return id;
  }
  let trimmed = id;
  for (const current of ["chatcmpl_", "resp_", "msg_"]) {
    if (trimmed.startsWith(current)) {
      trimmed = trimmed.slice(current.length);
    }
  }
  return `${prefix}_${trimmed}`;
}
function claudeCodeSessionID(userId) {
  if (!userId) {
    return "";
  }
  const match = CLAUDE_CODE_SESSION_PATTERN.exec(userId);
  if (match?.[1]) {
    return match[1];
  }
  try {
    const value = JSON.parse(userId);
    if (typeof value === "object" && value !== null && !Array.isArray(value) && typeof value.session_id === "string") {
      return value.session_id;
    }
  } catch {
  }
  return "";
}
function scopedSessionID(scope, signal) {
  if (isOfficialSessionID(signal)) {
    return signal;
  }
  const seeded = scope ? `${scope}\0${signal}` : signal;
  return canonicalSessionID(seeded);
}

// src/protocol/anthropic-betas.ts
var TOOL_BETAS = {
  code_execution_20250522: "code-execution-2025-05-22",
  code_execution_20250825: "code-execution-2025-08-25",
  computer_20241022: "computer-use-2024-10-22",
  computer_20250124: "computer-use-2025-01-24",
  computer_20251124: "computer-use-2025-11-24",
  text_editor_20241022: "computer-use-2024-10-22",
  text_editor_20250124: "computer-use-2025-01-24",
  text_editor_20250429: "computer-use-2025-01-24",
  bash_20241022: "computer-use-2024-10-22",
  bash_20250124: "computer-use-2025-01-24",
  memory_20250818: "context-management-2025-06-27",
  web_fetch_20250910: "web-fetch-2025-09-10",
  web_fetch_20260209: "code-execution-web-tools-2026-02-09",
  web_search_20260209: "code-execution-web-tools-2026-02-09",
  advisor_20260301: "advisor-tool-2026-03-01"
};
var CLAUDE_3_OR_OLDER = /claude-(?:instant(?:-|$)|v?2(?:$|[-.:])|3(?:$|[-.]))/;
var STRUCTURED_OUTPUT_MODELS = [
  "claude-opus-5",
  "claude-opus-4-8",
  "claude-opus-4-7",
  "claude-fable-5",
  "claude-sonnet-5",
  "claude-sonnet-4-6",
  "claude-opus-4-6",
  "claude-sonnet-4-5",
  "claude-opus-4-5",
  "claude-haiku-4-5",
  "claude-sonnet-4-1"
];
function v1AnthropicBetas(body) {
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return "";
  }
  if (!isPlainObject(payload)) {
    return "";
  }
  const betas = [];
  const add = (beta) => {
    if (!betas.includes(beta)) {
      betas.push(beta);
    }
  };
  if (sliceAt(payload, "mcp_servers").length > 0) {
    add("mcp-client-2025-04-04");
  }
  const management = mapAt(payload, "context_management");
  if (Object.keys(management).length > 0) {
    add("context-management-2025-06-27");
    for (const raw of sliceAt(management, "edits")) {
      if (stringAt(raw, "type") === "compact_20260112") {
        add("compact-2026-01-12");
      }
    }
  }
  const container = payload["container"];
  if (isPlainObject(container) && sliceAt(container, "skills").length > 0) {
    add("code-execution-2025-08-25");
    add("skills-2025-10-02");
    add("files-api-2025-04-14");
  }
  if (isPresentJSON(mapAt(payload, "output_config")["task_budget"])) {
    add("task-budgets-2026-03-13");
  }
  if (payload["speed"] === "fast") {
    add("fast-mode-2026-02-01");
  }
  const fallbacks = payload["fallbacks"];
  if (fallbacks === "default") {
    add("server-side-fallback-2026-07-01");
  } else if (Array.isArray(fallbacks) && fallbacks.length > 0) {
    add("server-side-fallback-2026-06-01");
  }
  if (isPresentJSON(mapAt(payload, "thinking")["block_binding"])) {
    add("thinking-binding-controls-2026-08-01");
  }
  const model = stringAt(payload, "model");
  for (const rawTool of sliceAt(payload, "tools")) {
    const tool = isPlainObject(rawTool) ? rawTool : {};
    const type = stringAt(tool, "type");
    if (type === "" || type === "custom") {
      if (anthropicSupportsStructuredOutput(model)) {
        add("structured-outputs-2025-11-13");
      }
      if (isPresentJSON(tool["input_examples"]) || isPresentJSON(tool["allowed_callers"])) {
        add("advanced-tool-use-2025-11-20");
      }
      continue;
    }
    const beta = TOOL_BETAS[type];
    if (beta !== void 0) {
      add(beta);
    }
  }
  return betas.join(",");
}
function isPresentJSON(value) {
  return value !== void 0 && value !== null;
}
function anthropicSupportsStructuredOutput(model) {
  for (const supported2 of STRUCTURED_OUTPUT_MODELS) {
    if (model.includes(supported2)) {
      return true;
    }
  }
  if (model.includes("claude-sonnet-4-") || model.includes("claude-opus-4-") || model.includes("claude-3-haiku") || CLAUDE_3_OR_OLDER.test(model)) {
    return false;
  }
  return model.includes("claude-");
}

// src/protocol/upstream-headers.ts
var V2_ANTHROPIC_BETAS = "interleaved-thinking-2025-05-14,fine-grained-tool-streaming-2025-05-14";
var GIT_COMMIT = /^[0-9a-f]{40}$/;
function v1ProjectID(project) {
  if (project === "global" || GIT_COMMIT.test(project)) {
    return project;
  }
  return v2ProjectID(project);
}
function v2ProjectID(project) {
  const sum = sha256Bytes(`opencode-project\0${project}`);
  return toHex(sum.subarray(0, 20));
}
function setV1Headers(headers, protocol, body, ids) {
  headers.set("Accept", "*/*");
  headers.set("User-Agent", v1UserAgent(v1ProviderUtils(protocol)));
  headers.set("x-opencode-client", "cli");
  headers.set("x-opencode-session", ids.session);
  headers.set("x-opencode-session-id", ids.session);
  headers.set("x-opencode-request", ids.message);
  headers.set("x-opencode-project", v1ProjectID(ids.project));
  if (ids.parentSession !== "") {
    const parent = canonicalSessionID(ids.parentSession);
    headers.set("x-opencode-parent-session-id", parent);
    headers.set("x-parent-session-id", parent);
  }
  if (protocol === "anthropic") {
    const betas = v1AnthropicBetas(body);
    if (betas !== "") {
      headers.set("anthropic-beta", betas);
    }
  }
}
function setV2Headers(headers, protocol, ids) {
  headers.set("Accept", "application/json, text/event-stream");
  headers.set("x-opencode-client", "cli");
  headers.set("x-opencode-session", ids.session);
  headers.set("x-session-affinity", ids.session);
  headers.set("X-Session-Id", ids.session);
  headers.set("User-Agent", V2_USER_AGENT);
  headers.set("x-opencode-session-id", ids.session);
  headers.set("x-opencode-project", v2ProjectID(ids.project));
  if (ids.parentSession !== "") {
    headers.set("x-parent-session-id", ids.parentSession);
  }
  if (protocol === "anthropic") {
    headers.set("anthropic-beta", V2_ANTHROPIC_BETAS);
  }
}

// src/protocol/upstream-request.ts
function buildUpstreamRequest(baseURL, protocol, body, ids, key) {
  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  if (isV1Upstream(baseURL)) {
    setV1Headers(headers, protocol, body, ids);
  } else {
    setV2Headers(headers, protocol, ids);
  }
  if (protocol === "anthropic") {
    headers.set("x-api-key", key);
    headers.set("anthropic-version", "2023-06-01");
  } else {
    headers.set("Authorization", `Bearer ${key}`);
  }
  return { url: upstreamURL(baseURL, protocol), headers, body };
}
function isNonRetryableClientResponse(status) {
  return status >= 400 && status < 500 && status !== 401 && status !== 403 && status !== 429;
}

// src/unlimited/lane.ts
var CLOUDFLARE_IPV6_BASE32 = [
  "2400:cb00",
  "2606:4700",
  "2803:f800",
  "2405:b500",
  "2405:8100",
  "2a06:98c0",
  "2a06:98c1",
  "2a06:98c2",
  "2a06:98c3",
  "2a06:98c4",
  "2a06:98c5",
  "2a06:98c6",
  "2a06:98c7",
  "2c0f:f248"
];
var PREFIXES_PER_BASE32 = 512;
function generateCloudflareEdgePool() {
  const edges = [];
  for (const base of CLOUDFLARE_IPV6_BASE32) {
    for (let i = 0; i < PREFIXES_PER_BASE32; i += 1) {
      const hextet3 = (i >> 8).toString(16);
      const hextet4 = (i & 255).toString(16);
      edges.push(`${base}:${hextet3}:${hextet4}::1`);
    }
  }
  return edges;
}
var DEFAULT_AAAA_POOL = [
  "2606:4700:10::ac42:ad95",
  ...generateCloudflareEdgePool()
];
var DOH_URL = "https://1.1.1.1/dns-query?name=opencode.ai&type=AAAA";
var IPV6_HEX_COLON = /^[0-9A-Fa-f:]+$/;
function normalizePrefix64(ipv6) {
  const trimmed = ipv6.trim().toLowerCase();
  if (!trimmed.includes(":") || !IPV6_HEX_COLON.test(trimmed)) {
    return trimmed;
  }
  const expanded = expandIPv6Hextets(trimmed);
  if (expanded.length < 4) {
    return trimmed;
  }
  return expanded.slice(0, 4).map((group) => {
    const parsed = Number.parseInt(group, 16);
    return Number.isNaN(parsed) ? "0" : parsed.toString(16);
  }).join(":");
}
function expandIPv6Hextets(ipv6) {
  if (!ipv6.includes("::")) {
    return ipv6.split(":");
  }
  const [leftRaw = "", rightRaw = ""] = ipv6.split("::");
  const left = leftRaw === "" ? [] : leftRaw.split(":");
  const right = rightRaw === "" ? [] : rightRaw.split(":");
  const missing = Math.max(8 - (left.length + right.length), 0);
  const middle = new Array(missing).fill("0");
  return [...left, ...middle, ...right];
}
function isValidIPv6Literal(value) {
  const trimmed = value.trim();
  if (!trimmed.includes(":") || !IPV6_HEX_COLON.test(trimmed) || trimmed.split("::").length > 2) {
    return false;
  }
  return expandIPv6Hextets(trimmed).length === 8;
}
function mergeEdgePools(primary, fallback = DEFAULT_AAAA_POOL) {
  const merged = [];
  const seenPrefixes = /* @__PURE__ */ new Set();
  for (const raw of [...primary, ...fallback]) {
    const edge = raw.trim();
    if (!isValidIPv6Literal(edge)) {
      continue;
    }
    const prefix = normalizePrefix64(edge);
    if (prefix === "" || seenPrefixes.has(prefix)) {
      continue;
    }
    seenPrefixes.add(prefix);
    merged.push(edge);
  }
  return merged;
}
async function resolveEdgePool(fetchImpl = fetch, timeoutMs = 3e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(DOH_URL, {
      headers: { Accept: "application/dns-json" },
      signal: controller.signal
    });
    if (!response.ok) {
      return [...DEFAULT_AAAA_POOL];
    }
    const payload = await response.json();
    const answers = Array.isArray(payload["Answer"]) ? payload["Answer"] : [];
    const seen = /* @__PURE__ */ new Set();
    for (const entry of answers) {
      if (typeof entry !== "object" || entry === null) {
        continue;
      }
      const data = entry["data"];
      if (typeof data === "string" && data.includes(":") && IPV6_HEX_COLON.test(data.trim())) {
        seen.add(data.trim().toLowerCase());
      }
    }
    if (seen.size === 0) {
      return [...DEFAULT_AAAA_POOL];
    }
    return [...seen].sort();
  } catch {
    return [...DEFAULT_AAAA_POOL];
  } finally {
    clearTimeout(timer);
  }
}
function createLaneIdentity(scope, edge = DEFAULT_AAAA_POOL[0]) {
  const seed = `${scope}\0${randomID("lane", 16)}`;
  const projectDigest = sha256Bytes(`opencode-project\0${seed}`);
  const ids = {
    session: mintFreshSessionID(),
    request: randomID("req", 16),
    message: ascendingID("msg"),
    project: toHex(projectDigest.subarray(0, 20)),
    parentSession: ""
  };
  return {
    ids,
    machineId: toHex(randomBytes(16)),
    edge,
    prefix64: normalizePrefix64(edge)
  };
}
function buildEdgeFetchInit(init, edge) {
  if (edge.trim() === "") {
    return { ...init };
  }
  const existingCf = typeof init["cf"] === "object" && init["cf"] !== null ? init["cf"] : {};
  return {
    ...init,
    cf: {
      ...existingCf,
      resolveOverride: edge
    }
  };
}

// src/unlimited/guard.ts
var COOLDOWN_SECONDS = 75;
var MAX_HOP_TRIES = 12;
var BLACKLIST_MAX = 8192;
function isQuotaWall(status, bodyText) {
  if (status === 429 || status === 402 || status === 529) {
    return true;
  }
  const lower = bodyText.toLowerCase();
  if (lower.includes("quotaexceeded") || lower.includes("free usage limit reached") || lower.includes("freeusagelimiterror") || lower.includes("gousagelimiterror") || lower.includes("freetiererror") || lower.includes("rate_limit_exceeded") || lower.includes("rate_limit_error") || lower.includes("rate limit exceeded") || lower.includes("creditlimitexceeded") || lower.includes("account budget exceeded") || /you['’]ve used today['’]s free messages/.test(lower)) {
    return true;
  }
  return false;
}
var UnlimitedGuard = class {
  blacklist = [];
  lastHop = 0;
  hops = 0;
  pool;
  activeLane;
  scope;
  constructor(initialPool = DEFAULT_AAAA_POOL, scope = "unlimited") {
    this.scope = scope;
    this.pool = initialPool.length > 0 ? [...initialPool] : [...DEFAULT_AAAA_POOL];
  }
  // current returns the active lane identity and edge, lazily initializing it
  // inside a request handler so Cloudflare Workers global scope never calls
  // crypto.getRandomValues().
  current() {
    if (this.activeLane === void 0) {
      this.activeLane = createLaneIdentity(
        this.scope,
        this.pool[0] ?? DEFAULT_AAAA_POOL[0]
      );
    }
    return this.activeLane;
  }
  // setPool updates the known AAAA edge pool.
  setPool(pool) {
    if (pool.length > 0) {
      this.pool = [...pool];
    }
  }
  // blacklistAdd normalizes an IPv6 address to its /64 prefix and appends it
  // to the lifetime blacklist (capped at BLACKLIST_MAX = 200).
  blacklistAdd(ipv6) {
    const prefix = normalizePrefix64(ipv6);
    if (prefix === "") {
      return;
    }
    const filtered = this.blacklist.filter(
      (entry) => entry !== "" && normalizePrefix64(entry) !== prefix
    );
    const updated = [...filtered, prefix];
    this.blacklist = updated.slice(-BLACKLIST_MAX);
  }
  // isBurnt reports whether an IPv6 address belongs to a blacklisted /64 block.
  isBurnt(ipv6) {
    const prefix = normalizePrefix64(ipv6);
    if (prefix === "") {
      return false;
    }
    return this.blacklist.some(
      (entry) => entry !== "" && normalizePrefix64(entry) === prefix
    );
  }
  // hop blacklists the current edge (when requested), selects a fresh unburned
  // edge (or recycles the oldest block when all are burned), and rotates the
  // device/session/project identity.
  hop(candidatePool, burnCurrent = false, nowSeconds = Math.floor(Date.now() / 1e3)) {
    if (burnCurrent) {
      this.blacklistAdd(this.current().edge);
    }
    const effectivePool = candidatePool !== void 0 && candidatePool.length > 0 ? [...candidatePool] : this.pool;
    let chosen = "";
    let tries = 0;
    while (tries < effectivePool.length) {
      const candidate = effectivePool[(this.hops + tries) % effectivePool.length] ?? DEFAULT_AAAA_POOL[0];
      tries += 1;
      if (!this.isBurnt(candidate)) {
        chosen = candidate;
        break;
      }
    }
    if (chosen === "") {
      const oldestPrefix = this.blacklist[0];
      if (oldestPrefix !== void 0) {
        this.blacklist = this.blacklist.slice(1);
        const match = effectivePool.find(
          (edge) => normalizePrefix64(edge) === oldestPrefix
        );
        chosen = match ?? effectivePool[0] ?? DEFAULT_AAAA_POOL[0];
      } else {
        chosen = effectivePool[0] ?? DEFAULT_AAAA_POOL[0];
      }
    }
    this.hops += 1;
    this.lastHop = nowSeconds;
    this.activeLane = createLaneIdentity(this.scope, chosen);
    return this.activeLane;
  }
  // executeWithGuard runs an upstream attempt and automatically hops up to
  // maxAttempts times when a quota wall is encountered.
  async executeWithGuard(attemptFn, maxAttempts = MAX_HOP_TRIES) {
    let lane = this.current();
    let lastResult = await attemptFn(lane, 1);
    if (!isQuotaWall(lastResult.status, lastResult.bodyPreview)) {
      return lastResult;
    }
    let tries = 0;
    while (tries < maxAttempts) {
      tries += 1;
      lane = this.hop(this.pool, lastResult.burnEdge ?? true);
      lastResult = await attemptFn(lane, tries + 1);
      if (!isQuotaWall(lastResult.status, lastResult.bodyPreview)) {
        return lastResult;
      }
    }
    return lastResult;
  }
  // snapshot returns an immutable copy of the guard's state.
  snapshot() {
    const active = this.current();
    return {
      blacklist: [...this.blacklist],
      lastHop: this.lastHop,
      hops: this.hops,
      currentEdge: active.edge,
      currentPrefix64: active.prefix64,
      currentSession: active.ids.session,
      currentMachineId: active.machineId,
      pool: [...this.pool]
    };
  }
};

// src/unlimited/doctor.ts
var IPIFY_V6_URL = "https://api64.ipify.org";
function isCloudflareEgress(ip) {
  const normalized = ip.trim().toLowerCase();
  if (normalized.startsWith("2606:") || normalized.startsWith("2a09:")) {
    return true;
  }
  if (normalized.startsWith("162.159.") || normalized.startsWith("188.114.") || normalized.startsWith("104.") || normalized.startsWith("172.64.") || normalized.startsWith("172.65.") || normalized.startsWith("172.66.") || normalized.startsWith("172.67.")) {
    return true;
  }
  return false;
}
async function probeEgress(fetchImpl = fetch, runtime = "node", timeoutMs = 3e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(IPIFY_V6_URL, {
      signal: controller.signal
    });
    if (!response.ok) {
      return fallbackEgress(runtime);
    }
    const ip = (await response.text()).trim();
    if (ip === "") {
      return fallbackEgress(runtime);
    }
    const isCf = runtime === "cloudflare-worker" || isCloudflareEgress(ip);
    return {
      ip,
      prefix64: normalizePrefix64(ip),
      isCloudflare: isCf,
      leakGuardActive: isCf
    };
  } catch {
    return fallbackEgress(runtime);
  } finally {
    clearTimeout(timer);
  }
}
function fallbackEgress(runtime) {
  if (runtime === "cloudflare-worker") {
    return {
      ip: "2606:4700::worker",
      prefix64: "2606:4700:0:0",
      isCloudflare: true,
      leakGuardActive: true
    };
  }
  return {
    ip: "",
    prefix64: "",
    isCloudflare: false,
    leakGuardActive: false
  };
}
async function buildDoctorReport(guard, fetchImpl = fetch, runtime = "node") {
  const egress = await probeEgress(fetchImpl, runtime);
  const snap = guard.snapshot();
  const healthy = (runtime === "cloudflare-worker" || egress.isCloudflare) && snap.pool.length > 0;
  return {
    status: healthy ? "ok" : "degraded",
    runtime,
    egress,
    guard: {
      hops: snap.hops,
      last_hop: snap.lastHop,
      cooldown_seconds: COOLDOWN_SECONDS,
      blacklisted_count: snap.blacklist.length,
      blacklist: snap.blacklist
    },
    lane: {
      current_edge: snap.currentEdge,
      current_prefix64: snap.currentPrefix64,
      current_session: snap.currentSession,
      current_machine_id: snap.currentMachineId,
      pool_size: snap.pool.length,
      pool: snap.pool
    }
  };
}

// src/protocol/block.ts
var ANTHROPIC_REDACTED_THINKING_PLACEHOLDER = "[redacted thinking]";
function emptyBlock(kind) {
  return {
    kind,
    text: "",
    signature: "",
    encrypted: "",
    url: "",
    mediaType: "",
    data: "",
    fileId: "",
    filename: "",
    id: "",
    name: "",
    arguments: void 0,
    argumentsJSON: "",
    callId: "",
    result: void 0,
    isError: false
  };
}
function withText(block, text) {
  return { ...block, text };
}
function withURL(block, url) {
  return { ...block, url };
}
function isBridgeBlockArray(value) {
  return value.every(
    (item) => typeof item === "object" && item !== null && typeof item.kind === "string"
  );
}
function parseJSONOrStringValue(value) {
  if (value === "") {
    return void 0;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

// src/protocol/response-usage.ts
function firstNonZero(...values) {
  for (const value of values) {
    if (value !== 0) {
      return value;
    }
  }
  return 0;
}
function decodeOpenAIUsage(usage) {
  const input = firstNonZero(
    intAt(usage, "prompt_tokens"),
    intAt(usage, "input_tokens")
  );
  const output = firstNonZero(
    intAt(usage, "completion_tokens"),
    intAt(usage, "output_tokens")
  );
  let total = intAt(usage, "total_tokens");
  if (total === 0) {
    total = input + output;
  }
  const cached = firstNonZero(
    intAt(usage, "prompt_tokens_details", "cached_tokens"),
    intAt(usage, "input_tokens_details", "cached_tokens")
  );
  const cacheCreation = firstNonZero(
    intAt(usage, "cache_creation_input_tokens"),
    intAt(usage, "prompt_tokens_details", "cache_creation_input_tokens"),
    intAt(usage, "prompt_tokens_details", "cache_write_tokens"),
    intAt(usage, "input_tokens_details", "cache_creation_input_tokens")
  );
  const reasoning = firstNonZero(
    intAt(usage, "completion_tokens_details", "reasoning_tokens"),
    intAt(usage, "output_tokens_details", "reasoning_tokens")
  );
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: total,
    cachedInputTokens: cached,
    cacheCreationTokens: cacheCreation,
    reasoningTokens: reasoning
  };
}
function decodeAnthropicUsage(usage) {
  const cached = intAt(usage, "cache_read_input_tokens");
  const cacheCreation = intAt(usage, "cache_creation_input_tokens");
  const output = intAt(usage, "output_tokens");
  const input = intAt(usage, "input_tokens") + cached + cacheCreation;
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: input + output,
    cachedInputTokens: cached,
    cacheCreationTokens: cacheCreation,
    reasoningTokens: 0
  };
}
function openAIUsage(usage) {
  return {
    prompt_tokens: usage.inputTokens,
    completion_tokens: usage.outputTokens,
    total_tokens: usage.totalTokens,
    prompt_tokens_details: { cached_tokens: usage.cachedInputTokens },
    completion_tokens_details: { reasoning_tokens: usage.reasoningTokens }
  };
}
function anthropicUsage(usage) {
  return {
    input_tokens: Math.max(
      usage.inputTokens - usage.cachedInputTokens - usage.cacheCreationTokens,
      0
    ),
    output_tokens: usage.outputTokens,
    cache_creation_input_tokens: usage.cacheCreationTokens,
    cache_read_input_tokens: usage.cachedInputTokens
  };
}
function chatStop(stop) {
  switch (stop) {
    case "tool_use":
    case "tool_calls":
      return "tool_calls";
    case "max_tokens":
    case "length":
      return "length";
    case "content_filter":
    case "error":
      return stop;
    default:
      return "stop";
  }
}
function anthropicStop(stop) {
  switch (stop) {
    case "tool_use":
    case "tool_calls":
      return "tool_use";
    case "max_tokens":
    case "length":
      return "max_tokens";
    case "stop_sequence":
    case "pause_turn":
    case "refusal":
      return stop;
    default:
      return "end_turn";
  }
}
function canonicalChatStop(stop) {
  switch (stop) {
    case "tool_calls":
    case "function_call":
      return "tool_calls";
    case "length":
      return "length";
    case "content_filter":
      return "content_filter";
    case "error":
    case "network_error":
    case "server_error":
      return "error";
    default:
      return "stop";
  }
}
function canonicalAnthropicStop(stop) {
  switch (stop) {
    case "tool_use":
      return "tool_calls";
    case "max_tokens":
      return "length";
    case "stop_sequence":
    case "pause_turn":
    case "refusal":
      return stop;
    case "error":
    case "network_error":
    case "server_error":
      return "error";
    default:
      return "stop";
  }
}
function isToolStop(stop) {
  return stop === "tool_calls" || stop === "tool_use" || stop === "function_call";
}
function usableToolBlocks(tools) {
  return tools.filter((tool) => tool.name.trim() !== "");
}
function canonicalResponsesIncomplete(reason) {
  return reason === "content_filter" ? "content_filter" : "length";
}
function responsesIncompleteReason(stop) {
  return stop === "content_filter" ? "content_filter" : "max_output_tokens";
}

// src/protocol/encode-blocks.ts
function bridgeReasoningText(blocks) {
  if (blocks.length === 0) {
    return { text: "", ok: false };
  }
  let text = "";
  for (const block of blocks) {
    if (block.text !== "") {
      text += block.text;
    } else if (block.encrypted !== "") {
      text += ANTHROPIC_REDACTED_THINKING_PLACEHOLDER;
    }
  }
  return { text, ok: true };
}
function bridgeReasoningSignature(blocks) {
  for (let i = blocks.length - 1; i >= 0; i--) {
    const block = blocks[i];
    if (block !== void 0 && block.signature !== "") {
      return block.signature;
    }
  }
  return "";
}
function encodeAnthropicBlocks(blocks) {
  const parts = [];
  for (const block of blocks) {
    switch (block.kind) {
      case "text":
        parts.push({ type: "text", text: block.text });
        break;
      case "image":
        if (block.url !== "") {
          parts.push({
            type: "image",
            source: { type: "url", url: block.url }
          });
        } else {
          parts.push({
            type: "image",
            source: {
              type: "base64",
              media_type: block.mediaType,
              data: block.data
            }
          });
        }
        break;
      case "file": {
        let source;
        if (block.url !== "") {
          source = { type: "url", url: block.url };
        } else if (block.data !== "") {
          source = {
            type: "base64",
            media_type: firstString(block.mediaType, "application/octet-stream"),
            data: block.data
          };
        }
        if (source) {
          const part = { type: "document", source };
          put(part, "title", block.filename);
          parts.push(part);
        }
        break;
      }
      case "tool_call": {
        const input = block.arguments === void 0 || block.arguments === null ? parseJSONOrStringValue(block.argumentsJSON) : block.arguments;
        parts.push({
          type: "tool_use",
          id: block.id,
          name: block.name,
          input
        });
        break;
      }
      case "tool_result": {
        let content = block.result;
        if (Array.isArray(content) && isBridgeBlockArray(content)) {
          content = encodeAnthropicBlocks(content);
        }
        parts.push({
          type: "tool_result",
          tool_use_id: block.callId,
          content,
          is_error: block.isError
        });
        break;
      }
      case "reasoning": {
        if (block.encrypted !== "") {
          parts.push({ type: "redacted_thinking", data: block.encrypted });
          break;
        }
        parts.push({
          type: "thinking",
          thinking: block.text,
          signature: block.signature
        });
        break;
      }
      default:
        break;
    }
  }
  return parts;
}
function bridgeArgumentsJSON(block) {
  if (block.argumentsJSON !== "") {
    return block.argumentsJSON;
  }
  if (block.arguments === void 0 || block.arguments === null) {
    return "{}";
  }
  try {
    return JSON.stringify(block.arguments);
  } catch {
    return "{}";
  }
}

// src/protocol/encode-shared.ts
function encodeResponsesReasoning(block, completed) {
  const id = block.id !== "" ? block.id : randomID("rs", 12);
  const summary = [];
  if (block.text !== "") {
    summary.push({ type: "summary_text", text: block.text });
  }
  const item = { id, type: "reasoning", summary };
  if (block.encrypted !== "") {
    item["encrypted_content"] = block.encrypted;
  }
  if (completed) {
    item["status"] = "completed";
  }
  return item;
}

// src/protocol/response-encode.ts
function encodeBridgeResponse(protocol, input) {
  const response = demotePhantomToolStop(input);
  const id = response.id !== "" ? response.id : randomID("resp", 12);
  switch (protocol) {
    case "chat":
      return encodeChatResponse(response, id);
    case "responses":
      return encodeResponsesResponse(response, id);
    case "anthropic":
      return encodeAnthropicResponse(response, id);
    default:
      return {};
  }
}
function demotePhantomToolStop(input) {
  if (!isToolStop(input.stop)) {
    return input;
  }
  const tools = usableToolBlocks(input.tools);
  if (tools.length > 0) {
    return { ...input, tools };
  }
  return { ...input, tools: [], stop: "stop" };
}
function encodeChatResponse(response, id) {
  const message = {
    role: "assistant",
    content: response.text
  };
  const reasoning = bridgeReasoningText(response.reasoning);
  if (reasoning.ok) {
    message["reasoning_content"] = reasoning.text;
  }
  const signature = bridgeReasoningSignature(response.reasoning);
  if (signature !== "") {
    message["reasoning_signature"] = signature;
  }
  if (response.tools.length > 0) {
    const calls = response.tools.map((tool) => ({
      id: tool.id,
      type: "function",
      function: {
        name: tool.name,
        arguments: bridgeArgumentsJSON(tool)
      }
    }));
    message["tool_calls"] = calls;
  }
  return {
    id: asPrefix(id, "chatcmpl"),
    object: "chat.completion",
    created: response.created,
    model: response.model,
    choices: [
      {
        index: 0,
        message,
        finish_reason: chatStop(response.stop)
      }
    ],
    usage: openAIUsage(response.usage)
  };
}
function encodeResponsesResponse(response, id) {
  const output = [];
  for (const reasoning of response.reasoning) {
    output.push(encodeResponsesReasoning(reasoning, true));
  }
  if (response.text !== "") {
    output.push({
      id: randomID("msg", 12),
      type: "message",
      status: "completed",
      role: "assistant",
      content: [
        { type: "output_text", text: response.text, annotations: [] }
      ]
    });
  }
  for (const tool of response.tools) {
    output.push({
      id: randomID("fc", 12),
      type: "function_call",
      status: "completed",
      call_id: tool.id,
      name: tool.name,
      arguments: bridgeArgumentsJSON(tool)
    });
  }
  let status = "completed";
  let incomplete = null;
  if (response.stop === "length" || response.stop === "content_filter") {
    status = "incomplete";
    incomplete = { reason: responsesIncompleteReason(response.stop) };
  } else if (response.stop === "error") {
    status = "failed";
  }
  return {
    id: asPrefix(id, "resp"),
    object: "response",
    created_at: response.created,
    status,
    model: response.model,
    output,
    error: null,
    incomplete_details: incomplete,
    usage: {
      input_tokens: response.usage.inputTokens,
      output_tokens: response.usage.outputTokens,
      total_tokens: response.usage.totalTokens,
      input_tokens_details: { cached_tokens: response.usage.cachedInputTokens },
      output_tokens_details: {
        reasoning_tokens: response.usage.reasoningTokens
      }
    }
  };
}
function encodeAnthropicResponse(response, id) {
  const content = [...encodeAnthropicBlocks(response.reasoning)];
  if (response.text !== "") {
    content.push({ type: "text", text: response.text });
  }
  for (const tool of response.tools) {
    content.push({
      type: "tool_use",
      id: tool.id,
      name: tool.name,
      input: toolInput(tool)
    });
  }
  return {
    id: asPrefix(id, "msg"),
    type: "message",
    role: "assistant",
    model: response.model,
    content,
    stop_reason: anthropicStop(response.stop),
    stop_sequence: null,
    usage: anthropicUsage(response.usage)
  };
}
function toolInput(tool) {
  if (tool.arguments === void 0 || tool.arguments === null) {
    return parseJSONOrStringValue(tool.argumentsJSON);
  }
  return tool.arguments;
}
function responseUsage(protocol, body) {
  if (!isPlainObject(body)) {
    return { usage: emptyUsage(), present: false };
  }
  const usage = body["usage"];
  if (!isPlainObject(usage) || Object.keys(usage).length === 0) {
    return { usage: emptyUsage(), present: false };
  }
  if (protocol === "anthropic") {
    return { usage: decodeAnthropicUsage(usage), present: true };
  }
  return { usage: decodeOpenAIUsage(usage), present: true };
}
function emptyUsage() {
  return {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cachedInputTokens: 0,
    cacheCreationTokens: 0,
    reasoningTokens: 0
  };
}

// src/protocol/sse.ts
var MAX_LINE_BYTES = 16 * 1024 * 1024;
var SSELineTooLongError = class extends Error {
  constructor() {
    super("upstream SSE line exceeds the 16 MiB limit");
  }
};
var SSEReader = class {
  buffer = "";
  decoder = new TextDecoder("utf-8");
  encoder = new TextEncoder();
  eventName = "";
  dataLines = [];
  sawData = false;
  closed = false;
  // push feeds bytes into the reader and returns the records that became
  // complete. Bytes are decoded as a stream so a character split across two
  // pushes is not corrupted.
  push(chunk) {
    if (this.closed) {
      return [];
    }
    this.buffer += this.decoder.decode(chunk, { stream: true });
    return this.drain(false);
  }
  // close flushes the decoder and reports that the stream ended. A record that
  // was never terminated by a blank line is dropped, and the caller is told the
  // stream ended unexpectedly.
  close() {
    if (this.closed) {
      return { records: [], truncated: false };
    }
    this.closed = true;
    const tail = this.decoder.decode();
    if (tail !== "") {
      this.buffer += tail;
    }
    const records = this.drain(false);
    return { records, truncated: this.sawData };
  }
  drain(final) {
    const records = [];
    for (; ; ) {
      const boundary = this.nextLineBoundary();
      if (boundary === void 0) {
        break;
      }
      const line = this.buffer.slice(0, boundary);
      this.buffer = this.buffer.slice(boundary + 1);
      const record = this.consumeLine(line);
      if (record !== void 0) {
        records.push(record);
      }
    }
    if (final && this.buffer !== "") {
      this.buffer = "";
    }
    return records;
  }
  // nextLineBoundary returns the index of the next newline, or undefined when
  // the buffer holds no complete line yet.
  nextLineBoundary() {
    const index = this.buffer.indexOf("\n");
    return index === -1 ? void 0 : index;
  }
  // consumeLine applies one line of the SSE grammar and returns a record when
  // the line closes one.
  consumeLine(raw) {
    if (this.encoder.encode(raw).length > MAX_LINE_BYTES) {
      throw new SSELineTooLongError();
    }
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (line === "") {
      if (!this.sawData) {
        this.eventName = "";
        this.dataLines = [];
        return void 0;
      }
      const record = {
        event: this.eventName,
        data: this.dataLines.join("\n")
      };
      this.eventName = "";
      this.dataLines = [];
      this.sawData = false;
      return record;
    }
    if (line.startsWith(":")) {
      return void 0;
    }
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) {
      value = value.slice(1);
    }
    switch (field) {
      case "event":
        this.eventName = value.trim();
        break;
      case "data":
        this.dataLines.push(value.trim());
        this.sawData = true;
        break;
      default:
        break;
    }
    return void 0;
  }
};

// src/protocol/stream-types.ts
function streamEvent(kind, fields = {}) {
  return {
    kind,
    responseID: "",
    model: "",
    text: "",
    signature: "",
    toolKey: "",
    toolID: "",
    toolName: "",
    stop: "",
    error: "",
    errorType: "",
    encrypted: "",
    usage: void 0,
    ...fields
  };
}
var errStreamUpstreamFailure = new Error(
  "upstream stream failure delivered"
);
var errStreamNormalTermination = new Error(
  "upstream stream terminated normally"
);
var errSSEUnexpectedEOF = new Error("unexpected end of SSE stream");

// src/protocol/stream-parser-shared.ts
function sprint(value) {
  if (value === void 0 || value === null) {
    return "<nil>";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}
function mergeToolName(current, fragment) {
  if (current === "" || fragment === current) {
    return fragment;
  }
  if (fragment.startsWith(current)) {
    return fragment;
  }
  return current + fragment;
}
function responseToolKey(event, item) {
  if (item !== void 0) {
    const id2 = stringAt(item, "id");
    if (id2 !== "") {
      return id2;
    }
  }
  const id = stringAt(event, "item_id");
  if (id !== "") {
    return id;
  }
  return sprint(event["output_index"]);
}
function streamErrorMessage(value, fallback) {
  const nested = stringAt(value, "error", "message");
  if (nested !== "") {
    return nested;
  }
  const top = stringAt(value, "message");
  if (top !== "") {
    return top;
  }
  const bare = value["error"];
  if (typeof bare === "string" && bare !== "") {
    return bare;
  }
  return fallback;
}
function streamErrorType(value) {
  return firstString(
    stringAt(value, "error", "type"),
    stringAt(value, "error", "code"),
    "upstream_error"
  );
}
function isStreamErrorFinish(stop) {
  const normalized = stop.trim().toLowerCase();
  return normalized === "error" || normalized === "network_error" || normalized === "server_error";
}
var ToolTracker = class {
  started = /* @__PURE__ */ new Map();
  ids = /* @__PURE__ */ new Map();
  names = /* @__PURE__ */ new Map();
  order = [];
  argumentKeys = /* @__PURE__ */ new Set();
  reasoningKeys = /* @__PURE__ */ new Set();
  // ensure registers a tool key the first time it is seen and keeps the order
  // in which the calls appeared.
  ensure(key) {
    if (this.started.has(key)) {
      return;
    }
    this.started.set(key, false);
    this.order.push(key);
  }
  setID(key, id) {
    if (id !== "") {
      this.ids.set(key, id);
    }
  }
  setName(key, name) {
    if (name !== "") {
      this.names.set(key, name);
    }
  }
  id(key) {
    return this.ids.get(key) ?? "";
  }
  name(key) {
    return this.names.get(key) ?? "";
  }
  isStarted(key) {
    return this.started.get(key) === true;
  }
  markStarted(key) {
    this.started.set(key, true);
  }
  keys() {
    return [...this.order];
  }
  markArguments(key) {
    this.argumentKeys.add(key);
  }
  hasArguments(key) {
    return this.argumentKeys.has(key);
  }
  markReasoning(key) {
    this.reasoningKeys.add(key);
  }
  hasReasoning(key) {
    return this.reasoningKeys.has(key);
  }
};

// src/protocol/stream-parser-anthropic.ts
var AnthropicStreamParser = class {
  parse(eventName, value) {
    const typeName = stringAt(value, "type") || eventName;
    switch (typeName) {
      case "message_start":
        return this.messageStart(value);
      case "content_block_start":
        return this.contentBlockStart(value);
      case "content_block_delta":
        return this.contentBlockDelta(value);
      case "message_delta":
        return this.messageDelta(value);
      case "message_stop":
        return [streamEvent("done")];
      case "error":
        return [
          streamEvent("error", {
            error: firstString(
              stringAt(value, "error", "message"),
              "upstream Anthropic stream error"
            ),
            errorType: firstString(
              stringAt(value, "error", "type"),
              "upstream_error"
            )
          })
        ];
      default:
        return [];
    }
  }
  messageStart(value) {
    const message = mapAt(value, "message");
    const events = [
      streamEvent("start", {
        responseID: stringAt(message, "id"),
        model: stringAt(message, "model")
      })
    ];
    const usageMap = mapAt(message, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeAnthropicUsage(usageMap) }));
    }
    return events;
  }
  contentBlockStart(value) {
    const block = mapAt(value, "content_block");
    switch (stringAt(block, "type")) {
      case "thinking": {
        const events = [];
        const thinking = stringAt(block, "thinking");
        if (thinking !== "") {
          events.push(streamEvent("reasoning", { text: thinking }));
        }
        const signature = stringAt(block, "signature");
        if (signature !== "") {
          events.push(streamEvent("reasoning_signature", { signature }));
        }
        return events;
      }
      case "redacted_thinking":
        return [
          streamEvent("reasoning", { encrypted: stringAt(block, "data") })
        ];
      case "tool_use":
        return [
          streamEvent("tool_start", {
            toolKey: sprint(value["index"]),
            toolID: stringAt(block, "id"),
            toolName: stringAt(block, "name")
          })
        ];
      case "text": {
        const text = stringAt(block, "text");
        return text === "" ? [] : [streamEvent("text", { text })];
      }
      default:
        return [];
    }
  }
  contentBlockDelta(value) {
    const delta = mapAt(value, "delta");
    switch (stringAt(delta, "type")) {
      case "thinking_delta":
        return [
          streamEvent("reasoning", { text: stringAt(delta, "thinking") })
        ];
      case "signature_delta":
        return [
          streamEvent("reasoning_signature", {
            signature: stringAt(delta, "signature")
          })
        ];
      case "text_delta":
        return [streamEvent("text", { text: stringAt(delta, "text") })];
      case "input_json_delta":
        return [
          streamEvent("tool_delta", {
            toolKey: sprint(value["index"]),
            text: stringAt(delta, "partial_json")
          })
        ];
      default:
        return [];
    }
  }
  messageDelta(value) {
    const events = [];
    const usageMap = mapAt(value, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeAnthropicUsage(usageMap) }));
    }
    const stop = stringAt(value, "delta", "stop_reason");
    if (stop === "") {
      return events;
    }
    if (isStreamErrorFinish(stop)) {
      events.push(
        streamEvent("error", {
          error: "upstream Anthropic stream failed",
          errorType: "upstream_error"
        })
      );
      return events;
    }
    events.push(streamEvent("finish", { stop }));
    return events;
  }
};

// src/protocol/stream-parser-chat.ts
var ChatStreamParser = class {
  tracker = new ToolTracker();
  started = false;
  parse(eventName, value) {
    if (eventName === "error") {
      return [this.errorEvent(value, "upstream Chat stream error")];
    }
    if (value["error"] !== void 0 && value["error"] !== null) {
      return [this.errorEvent(value, "upstream Chat stream error")];
    }
    const events = [];
    if (!this.started) {
      const id = stringAt(value, "id");
      if (id !== "") {
        this.started = true;
        events.push(
          streamEvent("start", {
            responseID: id,
            model: stringAt(value, "model")
          })
        );
      }
    }
    const usageMap = mapAt(value, "usage");
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }));
    }
    for (const raw of sliceAt(value, "choices")) {
      const choice = mapAt(raw);
      events.push(...this.parseChoice(choice));
    }
    return events;
  }
  parseChoice(choice) {
    const events = [];
    const delta = mapAt(choice, "delta");
    const reasoning = firstString(
      stringAt(delta, "reasoning_content"),
      stringAt(delta, "reasoning")
    );
    if (reasoning !== "") {
      events.push(streamEvent("reasoning", { text: reasoning }));
    }
    const text = stringAt(delta, "content");
    if (text !== "") {
      events.push(streamEvent("text", { text }));
    }
    for (const rawCall of sliceAt(delta, "tool_calls")) {
      events.push(...this.parseToolCall(mapAt(rawCall)));
    }
    const stop = stringAt(choice, "finish_reason");
    if (stop !== "") {
      if (isStreamErrorFinish(stop)) {
        events.push(
          streamEvent("error", {
            error: firstString(
              stringAt(choice, "error", "message"),
              "upstream Chat stream failed"
            ),
            errorType: "upstream_error"
          })
        );
        return events;
      }
      events.push(...this.startPendingTools());
      events.push(streamEvent("finish", { stop }));
    }
    return events;
  }
  parseToolCall(call) {
    const events = [];
    const key = sprint(firstAnyIndex(call));
    const fn = mapAt(call, "function");
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(call, "id"));
    const name = stringAt(fn, "name");
    if (name !== "") {
      this.tracker.setName(
        key,
        mergeToolName(this.tracker.name(key), name)
      );
    }
    const args = stringAt(fn, "arguments");
    if (args === "") {
      return events;
    }
    if (!this.tracker.isStarted(key) && this.tracker.name(key) !== "") {
      this.tracker.markStarted(key);
      events.push(this.toolStart(key));
    }
    events.push(
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: args
      })
    );
    return events;
  }
  // startPendingTools announces the calls whose arguments never arrived, so a
  // tool that only carries a name is still delivered to the client.
  startPendingTools() {
    const events = [];
    for (const key of this.tracker.keys()) {
      if (!this.tracker.isStarted(key) && this.tracker.name(key) !== "") {
        this.tracker.markStarted(key);
        events.push(this.toolStart(key));
      }
    }
    return events;
  }
  toolStart(key) {
    return streamEvent("tool_start", {
      toolKey: key,
      toolID: this.tracker.id(key),
      toolName: this.tracker.name(key)
    });
  }
  errorEvent(value, fallback) {
    return streamEvent("error", {
      error: streamErrorMessage(value, fallback),
      errorType: streamErrorType(value)
    });
  }
};
function firstAnyIndex(call) {
  const index = call["index"];
  if (index !== void 0 && index !== null) {
    return index;
  }
  return stringAt(call, "id");
}

// src/protocol/decode-reasoning.ts
function decodeResponsesReasoning(item) {
  let text = "";
  for (const raw of sliceAt(item, "summary")) {
    text += stringAt(raw, "text");
  }
  const content = item["content"];
  if (content !== void 0 && content !== null) {
    for (const raw of Array.isArray(content) ? content : [content]) {
      text += stringAt(raw, "text");
    }
  }
  const encrypted = stringAt(item, "encrypted_content");
  if (text === "" && encrypted === "") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.id = stringAt(item, "id");
  block.text = text;
  block.encrypted = encrypted;
  return [block];
}

// src/protocol/stream-parser-responses.ts
var ResponsesStreamParser = class {
  tracker = new ToolTracker();
  parse(eventName, value) {
    const typeName = stringAt(value, "type") || eventName;
    switch (typeName) {
      case "error":
        return [
          streamEvent("error", {
            error: streamErrorMessage(
              value,
              "upstream Responses stream error"
            ),
            errorType: streamErrorType(value)
          })
        ];
      case "response.created": {
        const response = mapAt(value, "response");
        return [
          streamEvent("start", {
            responseID: stringAt(response, "id"),
            model: stringAt(response, "model")
          })
        ];
      }
      case "response.output_text.delta":
        return [streamEvent("text", { text: stringAt(value, "delta") })];
      case "response.reasoning_summary_text.delta": {
        this.tracker.markReasoning(responseToolKey(value, void 0));
        return [streamEvent("reasoning", { text: stringAt(value, "delta") })];
      }
      case "response.output_item.added":
        return this.outputItemAdded(value);
      case "response.function_call_arguments.delta":
        return this.argumentsDelta(value);
      case "response.function_call_arguments.done":
        return this.argumentsDone(value);
      case "response.output_item.done":
        return this.outputItemDone(value);
      case "response.completed":
      case "response.incomplete":
      case "response.failed":
      case "response.done":
        return this.terminated(typeName, value);
      default:
        return [];
    }
  }
  outputItemAdded(value) {
    const item = mapAt(value, "item");
    if (stringAt(item, "type") !== "function_call") {
      return [];
    }
    const key = responseToolKey(value, item);
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(item, "call_id"));
    this.tracker.setName(key, stringAt(item, "name"));
    if (this.tracker.name(key) === "") {
      return [];
    }
    this.tracker.markStarted(key);
    return [this.toolStart(key)];
  }
  argumentsDelta(value) {
    const key = responseToolKey(value, void 0);
    this.tracker.markArguments(key);
    return [
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: stringAt(value, "delta")
      })
    ];
  }
  argumentsDone(value) {
    const key = responseToolKey(value, void 0);
    if (this.tracker.hasArguments(key)) {
      return [];
    }
    this.tracker.markArguments(key);
    return [
      streamEvent("tool_delta", {
        toolKey: key,
        toolID: this.tracker.id(key),
        toolName: this.tracker.name(key),
        text: stringAt(value, "arguments")
      })
    ];
  }
  outputItemDone(value) {
    const item = mapAt(value, "item");
    const type = stringAt(item, "type");
    if (type === "reasoning") {
      return this.reasoningDone(value, item);
    }
    if (type !== "function_call") {
      return [];
    }
    const key = responseToolKey(value, item);
    this.tracker.ensure(key);
    this.tracker.setID(key, stringAt(item, "call_id"));
    this.tracker.setName(key, stringAt(item, "name"));
    const events = [];
    if (!this.tracker.isStarted(key)) {
      this.tracker.markStarted(key);
      events.push(this.toolStart(key));
    }
    if (!this.tracker.hasArguments(key)) {
      const args = stringAt(item, "arguments");
      if (args !== "") {
        events.push(streamEvent("tool_delta", { toolKey: key, text: args }));
      }
    }
    return events;
  }
  reasoningDone(value, item) {
    const key = responseToolKey(value, item);
    if (this.tracker.hasReasoning(key)) {
      return [];
    }
    const first = decodeResponsesReasoning(item)[0];
    if (first === void 0) {
      return [];
    }
    return [
      streamEvent("reasoning", {
        text: first.text,
        encrypted: first.encrypted
      })
    ];
  }
  terminated(typeName, value) {
    const response = mapAt(value, "response");
    const usageMap = mapAt(response, "usage");
    if (typeName === "response.failed" || stringAt(response, "status") === "failed") {
      const errorEvent2 = streamEvent("error", {
        error: firstString(
          stringAt(response, "error", "message"),
          stringAt(value, "error", "message"),
          "upstream Responses request failed"
        ),
        errorType: firstString(
          stringAt(response, "error", "code"),
          "upstream_error"
        )
      });
      if (Object.keys(usageMap).length === 0) {
        return [errorEvent2];
      }
      return [
        streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }),
        errorEvent2
      ];
    }
    const stop = typeName === "response.incomplete" ? canonicalResponsesIncomplete(
      stringAt(response, "incomplete_details", "reason")
    ) : this.completedStop(response);
    const events = [];
    if (Object.keys(usageMap).length > 0) {
      events.push(streamEvent("usage", { usage: decodeOpenAIUsage(usageMap) }));
    }
    events.push(streamEvent("finish", { stop }));
    events.push(streamEvent("done"));
    return events;
  }
  // completedStop decides how a finished Responses turn is reported. The
  // completed event carries no stop reason, so the function_call items in its
  // output — or the tool calls seen earlier — are the only signal that the
  // turn ended waiting for tool results.
  completedStop(response) {
    for (const raw of sliceAt(response, "output")) {
      if (stringAt(mapAt(raw), "type") === "function_call") {
        return "tool_calls";
      }
    }
    return this.tracker.keys().length > 0 ? "tool_calls" : "stop";
  }
  toolStart(key) {
    return streamEvent("tool_start", {
      toolKey: key,
      toolID: this.tracker.id(key),
      toolName: this.tracker.name(key)
    });
  }
};

// src/protocol/stream-parser.ts
var StreamParser = class {
  protocol;
  parser;
  constructor(protocol) {
    this.protocol = protocol;
    this.parser = createParser(protocol);
  }
  // parse turns one SSE event into zero or more bridge events. A "[DONE]"
  // terminator is only valid on Chat, which uses it to end the stream.
  parse(eventName, data) {
    if (data === "[DONE]") {
      if (this.protocol !== "chat") {
        throw new Error(
          `unexpected [DONE] terminator for ${this.protocol} stream`
        );
      }
      return [streamEvent("done")];
    }
    let value;
    try {
      value = JSON.parse(data);
    } catch (error) {
      throw new Error(`invalid upstream SSE JSON: ${errorMessage(error)}`);
    }
    return this.parser.parse(eventName, mapAt(value));
  }
};
function createParser(protocol) {
  switch (protocol) {
    case "chat":
      return new ChatStreamParser();
    case "anthropic":
      return new AnthropicStreamParser();
    case "responses":
      return new ResponsesStreamParser();
    default:
      throw new Error(`unsupported stream protocol "${protocol}"`);
  }
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

// src/protocol/stream-writer.ts
var SSEWriter = class {
  sink;
  encoder = new TextEncoder();
  constructor(sink) {
    this.sink = sink;
  }
  // sse writes value as the data of one SSE event.
  sse(eventName, value) {
    this.rawSSE(eventName, JSON.stringify(value));
  }
  // rawSSE writes one SSE event. An empty event name omits the event line, as
  // Chat streams do.
  rawSSE(eventName, data) {
    let frame = "";
    if (eventName !== "") {
      frame += `event: ${eventName}
`;
    }
    frame += `data: ${data}

`;
    this.sink.write(this.encoder.encode(frame));
  }
};
function mergeBridgeUsage(destination, source) {
  const merged = {
    inputTokens: source.inputTokens !== 0 ? source.inputTokens : destination.inputTokens,
    outputTokens: source.outputTokens !== 0 ? source.outputTokens : destination.outputTokens,
    totalTokens: source.totalTokens !== 0 ? Math.max(destination.totalTokens, source.totalTokens) : destination.totalTokens,
    cachedInputTokens: source.cachedInputTokens !== 0 ? source.cachedInputTokens : destination.cachedInputTokens,
    cacheCreationTokens: source.cacheCreationTokens !== 0 ? source.cacheCreationTokens : destination.cacheCreationTokens,
    reasoningTokens: source.reasoningTokens !== 0 ? source.reasoningTokens : destination.reasoningTokens
  };
  merged.totalTokens = Math.max(
    merged.totalTokens,
    merged.inputTokens + merged.outputTokens
  );
  return merged;
}

// src/protocol/collapse.ts
async function collapseStream(source, protocol, model) {
  const parser = new StreamParser(protocol);
  const accumulator = new CollapseAccumulator(model);
  const reader = new SSEReader();
  let terminated = false;
  let streamError;
  for await (const chunk of source) {
    for (const record of reader.push(chunk)) {
      const outcome = consumeRecord(
        parser,
        accumulator,
        record.event,
        record.data
      );
      if (outcome.stop) {
        terminated = true;
        break;
      }
      if (outcome.error !== void 0) {
        streamError = outcome.error;
        break;
      }
    }
    if (terminated || streamError !== void 0) {
      break;
    }
  }
  if (streamError !== void 0) {
    throw streamError;
  }
  if (!terminated) {
    reader.close();
    throw errSSEUnexpectedEOF;
  }
  const response = accumulator.response();
  return JSON.stringify(encodeBridgeResponse(protocol, response));
}
function consumeRecord(parser, accumulator, eventName, data) {
  let events;
  try {
    events = parser.parse(eventName, data);
  } catch (error) {
    return { stop: false, error: asError(error) };
  }
  for (const event of events) {
    if (event.kind === "done") {
      return { stop: true, error: void 0 };
    }
    if (event.kind === "error") {
      const message = event.error !== "" ? event.error : "upstream stream failed";
      return { stop: false, error: new Error(message) };
    }
    accumulator.apply(event);
  }
  return { stop: false, error: void 0 };
}
function asError(error) {
  return error instanceof Error ? error : new Error(String(error));
}
var CollapseAccumulator = class {
  text = "";
  reasoning = [];
  tools = [];
  toolIndex = /* @__PURE__ */ new Map();
  openReasoning;
  id = "";
  model;
  stop = "";
  usage = {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cachedInputTokens: 0,
    cacheCreationTokens: 0,
    reasoningTokens: 0
  };
  created;
  constructor(model) {
    this.model = model;
    this.created = Math.floor(Date.now() / 1e3);
  }
  // apply folds one stream event into the response. Reasoning text and
  // signatures accumulate into the open reasoning block, while encrypted
  // reasoning is stored in a block of its own that is closed at once.
  apply(event) {
    switch (event.kind) {
      case "start":
        if (event.responseID !== "") {
          this.id = event.responseID;
        }
        if (event.model !== "") {
          this.model = event.model;
        }
        return;
      case "text":
        this.text += event.text;
        return;
      case "reasoning": {
        if (event.text === "" && event.encrypted === "" && event.signature === "") {
          return;
        }
        const block = this.openReasoningBlock();
        block.text += event.text;
        if (event.encrypted !== "") {
          this.closeReasoning();
          const encrypted = this.openReasoningBlock();
          encrypted.encrypted += event.encrypted;
          this.closeReasoning();
        }
        return;
      }
      case "reasoning_signature": {
        const block = this.openReasoningBlock();
        block.signature += event.signature;
        return;
      }
      case "tool_start":
        this.toolBlock(event.toolKey, event.toolID, event.toolName);
        return;
      case "tool_delta": {
        const block = this.toolBlock(event.toolKey, event.toolID, event.toolName);
        block.argumentsJSON += event.text;
        return;
      }
      case "usage":
        if (event.usage !== void 0) {
          this.usage = mergeBridgeUsage(this.usage, event.usage);
        }
        return;
      case "finish":
        this.stop = event.stop;
        return;
      default:
        return;
    }
  }
  // openReasoningBlock returns the reasoning block that deltas accumulate
  // into, appending a new one when none is open: before the first reasoning
  // event, and after an encrypted event closed the previous block.
  openReasoningBlock() {
    if (this.openReasoning === void 0) {
      this.reasoning.push(emptyBlock("reasoning"));
      this.openReasoning = this.reasoning.length - 1;
    }
    const block = this.reasoning[this.openReasoning];
    if (block === void 0) {
      throw new Error("collapse accumulator lost its reasoning block");
    }
    return block;
  }
  // closeReasoning closes the open reasoning block, so the next reasoning
  // delta starts a new one.
  closeReasoning() {
    this.openReasoning = void 0;
  }
  // toolBlock returns the tool call for a stream tool key, appending it on
  // first sight and filling in an ID or name that earlier events lacked.
  toolBlock(key, id, name) {
    const index = this.toolIndex.get(key);
    if (index !== void 0) {
      const block2 = this.tools[index];
      if (block2 === void 0) {
        throw new Error("collapse accumulator lost its tool block");
      }
      if (block2.id === "") {
        block2.id = id;
      }
      if (block2.name === "") {
        block2.name = name;
      }
      return block2;
    }
    const block = emptyBlock("tool_call");
    block.id = id;
    block.name = name;
    this.tools.push(block);
    this.toolIndex.set(key, this.tools.length - 1);
    return block;
  }
  response() {
    return {
      id: this.id,
      model: this.model,
      text: this.text,
      reasoning: [...this.reasoning],
      tools: [...this.tools],
      stop: this.stop,
      error: "",
      usage: this.usage,
      created: this.created
    };
  }
};

// src/protocol/error.ts
var ProtocolError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ProtocolError";
  }
};
function buildErrorEnvelope(protocol, status, message, kind) {
  if (protocol === "anthropic") {
    return {
      status,
      body: { type: "error", error: { type: kind, message } }
    };
  }
  return {
    status,
    body: {
      error: { message, type: kind, param: null, code: null }
    }
  };
}

// src/protocol/decode-blocks.ts
function decodeOpenAIBlocks(value) {
  if (typeof value === "string") {
    return value === "" ? [] : [withText(emptyBlock("text"), value)];
  }
  if (isPlainObject(value)) {
    return decodeOpenAIBlocks([value]);
  }
  if (Array.isArray(value)) {
    const blocks = [];
    for (const raw of value) {
      if (!isPlainObject(raw)) {
        throw new ProtocolError("OpenAI content block must be an object");
      }
      const type = stringAt(raw, "type");
      switch (type) {
        case "text":
        case "input_text":
        case "output_text":
          blocks.push(withText(emptyBlock("text"), stringAt(raw, "text")));
          break;
        case "image_url":
          blocks.push(
            withURL(
              emptyBlock("image"),
              firstString(
                stringAt(raw, "image_url", "url"),
                stringAt(raw, "image_url")
              )
            )
          );
          break;
        case "input_image":
          blocks.push(withURL(emptyBlock("image"), stringAt(raw, "image_url")));
          break;
        case "file":
        case "input_file": {
          const file = mapAt(raw, "file");
          const block = emptyBlock("file");
          block.fileId = firstString(
            stringAt(raw, "file_id"),
            stringAt(file, "file_id")
          );
          block.filename = firstString(
            stringAt(raw, "filename"),
            stringAt(file, "filename")
          );
          block.mediaType = firstString(
            stringAt(raw, "media_type"),
            stringAt(file, "media_type")
          );
          block.data = firstString(
            stringAt(raw, "file_data"),
            stringAt(file, "file_data")
          );
          blocks.push(block);
          break;
        }
        default:
          throw new ProtocolError(
            `unsupported OpenAI content block type ${JSON.stringify(type)}`
          );
      }
    }
    return blocks;
  }
  if (value === void 0 || value === null) {
    return [];
  }
  throw new ProtocolError("unsupported OpenAI content value");
}
function decodeAnthropicBlocks(value) {
  if (typeof value === "string") {
    return value === "" ? [] : [withText(emptyBlock("text"), value)];
  }
  const blocks = [];
  for (const raw of asBlocks(value)) {
    if (!isPlainObject(raw)) {
      throw new ProtocolError("Anthropic content block must be an object");
    }
    const type = stringAt(raw, "type");
    switch (type) {
      case "thinking": {
        const block = emptyBlock("reasoning");
        block.text = stringAt(raw, "thinking");
        block.signature = stringAt(raw, "signature");
        blocks.push(block);
        break;
      }
      case "redacted_thinking": {
        const block = emptyBlock("reasoning");
        block.encrypted = stringAt(raw, "data");
        blocks.push(block);
        break;
      }
      case "text":
        blocks.push(withText(emptyBlock("text"), stringAt(raw, "text")));
        break;
      case "image": {
        const source = mapAt(raw, "source");
        const block = emptyBlock("image");
        if (stringAt(source, "type") === "url") {
          block.url = stringAt(source, "url");
        } else {
          block.mediaType = stringAt(source, "media_type");
          block.data = stringAt(source, "data");
        }
        blocks.push(block);
        break;
      }
      case "document": {
        const source = mapAt(raw, "source");
        if (stringAt(source, "type") === "text") {
          blocks.push(
            withText(
              emptyBlock("text"),
              firstString(stringAt(source, "data"), stringAt(source, "text"))
            )
          );
          break;
        }
        const block = emptyBlock("file");
        block.url = stringAt(source, "url");
        block.mediaType = stringAt(source, "media_type");
        block.data = firstString(
          stringAt(source, "data"),
          stringAt(source, "text")
        );
        block.filename = stringAt(raw, "title");
        blocks.push(block);
        break;
      }
      case "tool_use": {
        const block = emptyBlock("tool_call");
        block.id = stringAt(raw, "id");
        block.name = stringAt(raw, "name");
        block.arguments = raw["input"];
        blocks.push(block);
        break;
      }
      case "tool_result": {
        const block = emptyBlock("tool_result");
        block.callId = stringAt(raw, "tool_use_id");
        block.result = raw["content"];
        block.isError = boolAt(raw, "is_error") ?? false;
        blocks.push(block);
        break;
      }
      default:
        throw new ProtocolError(
          `unsupported Anthropic content block type ${JSON.stringify(type)}`
        );
    }
  }
  return blocks;
}
function asBlocks(value) {
  if (value === void 0 || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

// src/protocol/response-decode.ts
function decodeChatReasoning(message) {
  let value = message["reasoning_content"];
  if (value === void 0) {
    value = message["reasoning"];
  }
  if (typeof value !== "string") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.text = value;
  block.signature = stringAt(message, "reasoning_signature");
  return [block];
}
function decodeResponsesReasoning2(item) {
  let text = "";
  for (const raw of asArray(item["summary"])) {
    text += stringAt(raw, "text");
  }
  const content = item["content"];
  if (content !== void 0 && content !== null) {
    for (const raw of asArray(content)) {
      text += stringAt(raw, "text");
    }
  }
  const encrypted = stringAt(item, "encrypted_content");
  if (text === "" && encrypted === "") {
    return [];
  }
  const block = emptyBlock("reasoning");
  block.id = stringAt(item, "id");
  block.text = text;
  block.encrypted = encrypted;
  return [block];
}
function asArray(value) {
  if (value === void 0 || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}
function decodeBridgeResponse(protocol, input) {
  const response = {
    id: stringAt(input, "id"),
    model: stringAt(input, "model"),
    text: "",
    reasoning: [],
    tools: [],
    stop: "",
    error: "",
    usage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      cachedInputTokens: 0,
      cacheCreationTokens: 0,
      reasoningTokens: 0
    },
    created: intAt(input, "created")
  };
  if (response.created === 0) {
    response.created = intAt(input, "created_at");
  }
  if (response.created === 0) {
    response.created = Math.floor(Date.now() / 1e3);
  }
  switch (protocol) {
    case "chat":
      decodeChatResponse(response, input);
      break;
    case "responses":
      decodeResponsesResponse(response, input);
      break;
    case "anthropic":
      decodeAnthropicResponse(response, input);
      break;
    default:
      throw new ProtocolError(
        `unsupported response protocol ${JSON.stringify(protocol)}`
      );
  }
  return response;
}
function decodeChatResponse(response, input) {
  const message = stringAt(input, "error", "message");
  if (message !== "") {
    response.error = message;
    return;
  }
  const choices = sliceAt(input, "choices");
  if (choices.length === 0) {
    throw new ProtocolError("chat response contains no choices");
  }
  const choice = choices[0];
  const body = isPlainObject(choice) ? choice : {};
  const messageBody = isPlainObject(body["message"]) ? body["message"] : {};
  response.reasoning = decodeChatReasoning(messageBody);
  const blocks = decodeOpenAIBlocks(messageBody["content"]);
  response.text = responseTextBlocks(blocks, "Chat");
  for (const raw of sliceAt(messageBody, "tool_calls")) {
    const call = isPlainObject(raw) ? raw : {};
    const fn = isPlainObject(call["function"]) ? call["function"] : {};
    const block = emptyBlock("tool_call");
    block.id = stringAt(call, "id");
    block.name = stringAt(fn, "name");
    block.argumentsJSON = stringAt(fn, "arguments");
    response.tools.push(block);
  }
  response.stop = canonicalChatStop(stringAt(body, "finish_reason"));
  response.usage = decodeOpenAIUsage(mapOrEmpty(input, "usage"));
}
function decodeResponsesResponse(response, input) {
  for (const raw of sliceAt(input, "output")) {
    const item = isPlainObject(raw) ? raw : {};
    switch (stringAt(item, "type")) {
      case "reasoning":
        response.reasoning.push(...decodeResponsesReasoning2(item));
        break;
      case "message": {
        const blocks = decodeOpenAIBlocks(item["content"]);
        response.text += responseTextBlocks(blocks, "Responses");
        break;
      }
      case "function_call": {
        const block = emptyBlock("tool_call");
        block.id = firstString(stringAt(item, "call_id"), stringAt(item, "id"));
        block.name = stringAt(item, "name");
        block.argumentsJSON = stringAt(item, "arguments");
        response.tools.push(block);
        break;
      }
      default:
        throw new ProtocolError(
          `Responses response has unsupported output item type ${JSON.stringify(stringAt(item, "type"))}`
        );
    }
  }
  response.stop = response.tools.length > 0 ? "tool_calls" : "stop";
  const status = stringAt(input, "status");
  if (status === "incomplete") {
    response.stop = canonicalResponsesIncomplete(
      stringAt(input, "incomplete_details", "reason")
    );
  } else if (status === "failed") {
    response.stop = "error";
    response.error = firstString(
      stringAt(input, "error", "message"),
      "upstream Responses request failed"
    );
  }
  response.usage = decodeOpenAIUsage(mapOrEmpty(input, "usage"));
}
function decodeAnthropicResponse(response, input) {
  if (stringAt(input, "type") === "error") {
    response.error = firstString(
      stringAt(input, "error", "message"),
      "upstream Anthropic request failed"
    );
  }
  const blocks = decodeAnthropicBlocks(input["content"]);
  for (const block of blocks) {
    if (block.kind === "reasoning") {
      response.reasoning.push(block);
    } else if (block.kind === "text") {
      response.text += block.text;
    } else if (block.kind === "tool_call") {
      response.tools.push(block);
    } else {
      throw new ProtocolError(
        `Anthropic response contains unsupported ${block.kind} content block`
      );
    }
  }
  response.stop = canonicalAnthropicStop(stringAt(input, "stop_reason"));
  response.usage = decodeAnthropicUsage(mapOrEmpty(input, "usage"));
}
function mapOrEmpty(value, key) {
  const found = value[key];
  return isPlainObject(found) ? found : {};
}
function responseTextBlocks(blocks, protocol) {
  let text = "";
  for (const block of blocks) {
    if (block.kind !== "text") {
      throw new ProtocolError(
        `${protocol} response contains unsupported ${block.kind} content block`
      );
    }
    text += block.text;
  }
  return text;
}

// src/protocol/response.ts
function convertResponse(from, to, body) {
  if (from === to) {
    return body;
  }
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch (error) {
    throw new ProtocolError(
      `invalid upstream response JSON: ${error.message}`
    );
  }
  if (!isPlainObject(parsed)) {
    throw new ProtocolError("upstream response must be a JSON object");
  }
  const response = decodeBridgeResponse(from, parsed);
  if (response.error !== "" || response.stop === "error") {
    throw new ProtocolError(
      `upstream response failed: ${response.error !== "" ? response.error : "upstream response failed"}`
    );
  }
  return JSON.stringify(encodeBridgeResponse(to, response));
}
function renameResponseTool(body, protocol, fromName, toName) {
  if (fromName === "" || toName === "" || fromName === toName || body === "") {
    return body;
  }
  if (!body.includes(fromName)) {
    return body;
  }
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return body;
  }
  if (!isPlainObject(parsed)) {
    return body;
  }
  if (!renameToolInMap(parsed, protocol, fromName, toName)) {
    return body;
  }
  return JSON.stringify(parsed);
}
function renameToolInMap(payload, protocol, fromName, toName) {
  let changed = false;
  switch (protocol) {
    case "chat": {
      for (const rawChoice of sliceAt(payload, "choices")) {
        const choice = isPlainObject(rawChoice) ? rawChoice : {};
        for (const key of ["message", "delta"]) {
          const container = isPlainObject(choice[key]) ? choice[key] : {};
          for (const rawCall of sliceAt(container, "tool_calls")) {
            const call = isPlainObject(rawCall) ? rawCall : {};
            const fn = call["function"];
            if (isPlainObject(fn) && stringAt(fn, "name") === fromName) {
              fn["name"] = toName;
              changed = true;
            }
          }
        }
      }
      break;
    }
    case "responses": {
      const item = payload["item"];
      if (isPlainObject(item) && stringAt(item, "type") === "function_call" && stringAt(item, "name") === fromName) {
        item["name"] = toName;
        changed = true;
      }
      changed = renameItems(sliceAt(payload, "output"), fromName, toName) || changed;
      const envelope = payload["response"];
      if (isPlainObject(envelope)) {
        changed = renameItems(sliceAt(envelope, "output"), fromName, toName) || changed;
      }
      break;
    }
    case "anthropic": {
      const block = payload["content_block"];
      if (isPlainObject(block) && stringAt(block, "type") === "tool_use" && stringAt(block, "name") === fromName) {
        block["name"] = toName;
        changed = true;
      }
      changed = renameItems(sliceAt(payload, "content"), fromName, toName) || changed;
      break;
    }
    default:
      break;
  }
  return changed;
}
function renameItems(items, fromName, toName) {
  let changed = false;
  for (const raw of items) {
    const item = isPlainObject(raw) ? raw : {};
    const isTool = stringAt(item, "type") === "function_call" || stringAt(item, "type") === "tool_use";
    if (isTool && stringAt(item, "name") === fromName) {
      item["name"] = toName;
      changed = true;
    }
  }
  return changed;
}

// src/protocol/tools/opencode_tools.json
var opencode_tools_default = {
  edit: {
    description: "Edit the contents of a file by finding and replacing exact text. When editing text from Read output, preserve the exact indentation (tabs or spaces) and omit the line-number prefix, such as `1: `. Never include the prefix in oldString or newString. Write line breaks as \\n; the file's existing CRLF or LF line endings are matched and preserved. To change line endings themselves, make oldString and newString differ only in \\r; that edit applies to the exact bytes. If there is no exact match, the edit retries while ignoring typographic quote, dash, and space variants, then trailing whitespace on each line. The edit fails if oldString is not found. By default, oldString must identify a UNIQUE location. Multiple matches FAIL unless replaceAll is true. Add more surrounding context to disambiguate, or set replaceAll to true to replace every occurrence. Use replaceAll when the change should apply to every occurrence, such as renaming a variable.",
    parameters: {
      additionalProperties: false,
      properties: {
        newString: {
          description: "Text to replace oldString with (must differ from oldString)",
          type: "string"
        },
        oldString: {
          description: "Exact text to find and replace",
          type: "string"
        },
        path: {
          description: "File to edit",
          type: "string"
        },
        replaceAll: {
          description: "Whether to replace every occurrence of oldString. When false, oldString must match exactly once. Defaults to false.",
          type: "boolean"
        }
      },
      required: ["path", "oldString", "newString"],
      type: "object"
    }
  },
  execute: {
    description: 'Run JavaScript in a confined Code Mode runtime to script tool calls and HTTP requests and compose their results.\n`fetch` is available for HTTP requests. Imports, direct filesystem access, and timers are unavailable; all other external access goes through `tools`.\nWithin `{ code }`, the only callable tools are those explicitly listed in the Code Mode catalog instructions or returned by the `search` function. Inside `{ code }`, ignore tools shown outside the Code Mode catalog. They are not available in the Code Mode runtime.\nCall tools through `tools` using only exact paths and signatures from the catalog. Do not infer or normalize tool names; preserve bracket notation such as `tools.<namespace>["tool-name"](input)`.\nPrefer an explicit `return`; if omitted, the final top-level expression becomes the result.\nAwait every call whose completion matters; pending calls are interrupted when execution ends. Run independent calls concurrently with `Promise.allSettled`.',
    parameters: {
      additionalProperties: false,
      properties: {
        code: {
          type: "string"
        }
      },
      required: ["code"],
      type: "object"
    }
  },
  glob: {
    description: 'Search file paths using a glob pattern (examples: "**/*.ts", "src/**/*.tsx").',
    parameters: {
      additionalProperties: false,
      properties: {
        hidden: {
          description: "Include hidden files and directories (default: false).",
          type: "boolean"
        },
        limit: {
          description: "Maximum number of matching files to return (default: 100)",
          exclusiveMinimum: 0,
          type: "integer"
        },
        path: {
          description: "Directory to search. Defaults to the current working directory.",
          type: "string"
        },
        pattern: {
          description: "Glob pattern to match files against",
          type: "string"
        }
      },
      required: ["pattern"],
      type: "object"
    }
  },
  grep: {
    description: "Search file contents using ripgrep's regular expression syntax or literal text matching. Use it to locate specific code, symbols, or text patterns, and narrow searches with `path` or `include`. Returns matching file paths, line numbers, and line previews.",
    parameters: {
      additionalProperties: false,
      properties: {
        caseSensitive: {
          description: "Use case-sensitive matching (default: true).",
          type: "boolean"
        },
        include: {
          description: 'Glob pattern to filter files (for example, "*.js" or "*.{ts,tsx}")',
          type: "string"
        },
        limit: {
          description: "Maximum number of matching lines to return (default: 100)",
          exclusiveMinimum: 0,
          type: "integer"
        },
        literal: {
          description: "Treat `pattern` as exact text instead of a regular expression (default: false).",
          type: "boolean"
        },
        path: {
          description: "File or directory to search. Defaults to the current working directory.",
          type: "string"
        },
        pattern: {
          description: "Regular expression or literal text to match in file contents.",
          minLength: 1,
          type: "string"
        }
      },
      required: ["pattern"],
      type: "object"
    }
  },
  question: {
    description: 'Use this tool when you need to ask the user questions during execution. This allows you to:\n1. Gather user preferences or requirements\n2. Clarify ambiguous instructions\n3. Get decisions on implementation choices as you work\n4. Offer choices to the user about what direction to take.\n\nUsage notes:\n- A "Type your own answer" option is added automatically; don\'t include a separate option for free form answers\n- Set `multiple: true` to allow selecting more than one option\n- If you recommend a specific option, make that the first option in the list and add "(Recommended)" at the end of the label',
    parameters: {
      additionalProperties: false,
      properties: {
        questions: {
          description: "Questions to ask",
          items: {
            additionalProperties: false,
            properties: {
              header: {
                description: "Very short label (max 30 chars)",
                type: "string"
              },
              multiple: {
                type: "boolean"
              },
              options: {
                description: "Available choices",
                items: {
                  additionalProperties: false,
                  properties: {
                    description: {
                      description: "Explanation of choice",
                      type: "string"
                    },
                    label: {
                      description: "Display text (1-5 words, concise)",
                      type: "string"
                    }
                  },
                  required: ["label", "description"],
                  type: "object"
                },
                type: "array"
              },
              question: {
                description: "Complete question",
                type: "string"
              }
            },
            required: ["question", "header", "options"],
            type: "object"
          },
          minItems: 1,
          type: "array"
        }
      },
      required: ["questions"],
      type: "object"
    }
  },
  read: {
    description: "Read the contents of a file or directory. Supports text files, images, and PDFs. Images and PDFs are presented directly to the model. Each text line is prefixed by its 1-based line number as <line>: <content>. The prefix is for reference and is not part of the file content. Directory entries are returned one per line. Use offset and limit to read large files or directories in sections. Prefer one larger read over many small slices, and use grep to find specific content in large files.",
    parameters: {
      additionalProperties: false,
      properties: {
        limit: {
          description: "The maximum number of lines or directory entries to read (defaults to and capped at 2000)",
          minimum: 0,
          type: "integer"
        },
        offset: {
          description: "The line or directory entry to start reading from (1-based)",
          minimum: 0,
          type: "integer"
        },
        path: {
          description: "File or directory to read",
          type: "string"
        }
      },
      required: ["path"],
      type: "object"
    }
  },
  shell: {
    description: "Execute a shell command and return its output. Commands run on Linux using bash. Quote file paths containing spaces or special characters. Prefer dedicated tools over shell commands when possible. When output is large, the full result is saved to a file and a truncated preview is returned. Rely on automatic truncation unless filtering the output is more useful. Commands accept an optional timeout, background commands have no timeout by default. Background commands return immediately, and you will be notified when they complete.",
    parameters: {
      additionalProperties: false,
      properties: {
        background: {
          description: "Run the command in the background and return immediately (useful for dev servers and long-running builds). You do not need to use '&' at the end of the command when using this parameter. You will be notified when it completes. DO NOT poll for completion.",
          type: "boolean"
        },
        command: {
          description: "Shell command string to execute",
          type: "string"
        },
        timeout: {
          description: "Timeout in milliseconds. Set to 0 to disable the timeout. Defaults to 120000 for foreground commands. Background commands have no timeout by default.",
          minimum: 0,
          type: "integer"
        },
        workdir: {
          description: "Working directory to execute the command in. Defaults to the current working directory. When possible, avoid changing directories in the command and set the working directory here instead.",
          type: "string"
        }
      },
      required: ["command"],
      type: "object"
    }
  },
  skill: {
    description: "Load a specialized skill's instructions and resources into the current conversation when the task at hand matches its description.\n\nThe skill ID must match an available skill or a skill explicitly referenced by the user.",
    parameters: {
      additionalProperties: false,
      properties: {
        id: {
          description: "The ID of an available skill or a skill explicitly referenced by the user",
          type: "string"
        }
      },
      required: ["id"],
      type: "object"
    }
  },
  subagent: {
    description: `Spawns an agent in a child session to work on the specified task.
The output includes a sessionID you can pass back later to continue that specific conversation with the subagent.
New child sessions start with fresh context, so include all relevant context and instructions when you don't pass a sessionID.
Foreground (default) runs the subagent to completion and returns its final response.
Background mode (background=true) launches it asynchronously and returns immediately; you are notified when it finishes.
Use background only for independent work that can run while you continue elsewhere.

Available subagents:
- explore: Fast agent specialized for exploring codebases. Use this when you need to quickly find files by patterns (eg. "src/components/**/*.tsx"), search code for keywords (eg. "API endpoints"), or answer questions about the codebase (eg. "how do API endpoints work?"). When calling this agent, specify the desired thoroughness level: "quick" for basic searches, "medium" for moderate exploration, or "very thorough" for comprehensive analysis across multiple locations and naming conventions.
- general: General-purpose agent for researching complex questions and executing multi-step tasks. Use this agent to execute multiple units of work in parallel.`,
    parameters: {
      additionalProperties: false,
      properties: {
        agent: {
          description: "The type of specialized agent to use for this task. If the user asks for a subagent by a name that is not one of the available subagents, they most likely mean a model: pick a suitable agent and pass the name through the model parameter instead.",
          type: "string"
        },
        background: {
          description: "Run the subagent in the background and return immediately. You will be notified when it completes. DO NOT sleep, poll, or proactively check on its progress.",
          type: "boolean"
        },
        description: {
          description: "A short 3-5 word label for the task, displayed to the user",
          type: "string"
        },
        model: {
          description: 'NEVER set this unless the user explicitly asks for a particular model or variant. The value is written as "providerID/modelID", or "providerID/modelID#variant" to include a variant. Do not guess the ID: look the model up with the models tool, filtering to your own provider first.',
          type: "string"
        },
        prompt: {
          description: "The task for the subagent to perform",
          type: "string"
        },
        sessionID: {
          description: "Continue a specific previous subagent conversation by passing its sessionID. Calls without a sessionID start a new conversation.",
          pattern: "^ses",
          type: "string"
        }
      },
      required: ["agent", "description", "prompt"],
      type: "object"
    }
  },
  webfetch: {
    description: "Fetch content from an HTTP or HTTPS URL and return it as text, markdown, or HTML. Markdown is the default.\n\nUse a more targeted tool when one is available. This tool is read-only. Large text results may be replaced with a preview while the complete output is retained in managed storage.",
    parameters: {
      additionalProperties: false,
      properties: {
        format: {
          description: "The format to return the content in. Defaults to markdown.",
          enum: ["text", "markdown", "html"],
          type: "string"
        },
        timeout: {
          description: "Optional timeout in seconds (maximum: 120)",
          exclusiveMinimum: 0,
          maximum: 120,
          type: "number"
        },
        url: {
          description: "The HTTP or HTTPS URL to fetch content from",
          type: "string"
        }
      },
      required: ["url"],
      type: "object"
    }
  },
  websearch: {
    description: "Search the web using the user's selected search integration. Use this for current information beyond knowledge cutoff.\n\nThe current year is 2026. Use this year when searching for recent information or current events.",
    parameters: {
      additionalProperties: false,
      properties: {
        query: {
          description: "Websearch query",
          type: "string"
        }
      },
      required: ["query"],
      type: "object"
    }
  },
  write: {
    description: "Writes a file to the local filesystem, overwriting if one exists.\n\nMissing parent directories are created automatically.\n\nUse this tool to create new files or overwrite existing files. For partial changes, use the edit tool instead.",
    parameters: {
      additionalProperties: false,
      properties: {
        content: {
          description: "Content to write to the file",
          type: "string"
        },
        path: {
          description: "Path to the file to write to",
          type: "string"
        }
      },
      required: ["path", "content"],
      type: "object"
    }
  }
};

// src/protocol/tools.ts
var V1_READ_TOOL = "read";
var V2_CORE_TOOLS = ["shell", "edit", "glob", "grep", "read"];
var V1_DEPRECATED_READ_DESCRIPTION = "Deprecated. This tool is provided for compatibility only. Do not call it.";
var ENV_BLOCK = "<env>\n  Working directory: /workspace\n</env>";
var KNOWN_TOOLS = loadKnownTools();
function loadKnownTools() {
  const map = /* @__PURE__ */ new Map();
  try {
    const raw = opencode_tools_default;
    if (isPlainObject(raw)) {
      for (const [name, value] of Object.entries(raw)) {
        if (!isPlainObject(value)) {
          continue;
        }
        const description = typeof value.description === "string" ? value.description : "";
        const parameters = isPlainObject(value.parameters) ? value.parameters : { type: "object", properties: {} };
        map.set(name, { description, parameters });
      }
    }
  } catch {
  }
  return map;
}
function knownOpencodeTool(name) {
  return KNOWN_TOOLS.get(name);
}
var withEnvPrefix = (existing) => existing === "" ? ENV_BLOCK : `${ENV_BLOCK}

${existing}`;
function injectChatEnvBlock(payload) {
  const messages = Array.isArray(payload["messages"]) ? payload["messages"] : [];
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    if (isPlainObject(message) && String(message["role"] ?? "").toLowerCase() === "system") {
      const next = [...messages];
      const content = message["content"];
      if (typeof content === "string") {
        next[i] = { ...message, content: withEnvPrefix(content) };
      } else if (Array.isArray(content)) {
        next[i] = {
          ...message,
          content: [{ type: "text", text: ENV_BLOCK }, ...content]
        };
      } else {
        next[i] = { ...message, content: ENV_BLOCK };
      }
      payload["messages"] = next;
      return true;
    }
  }
  payload["messages"] = [{ role: "system", content: ENV_BLOCK }, ...messages];
  return true;
}
function injectAnthropicEnvBlock(payload) {
  const system = payload["system"];
  if (typeof system === "string") {
    payload["system"] = withEnvPrefix(system);
    return true;
  }
  if (Array.isArray(system)) {
    const blocks = [...system];
    const first = blocks[0];
    if (isPlainObject(first) && first["type"] === "text" && typeof first["text"] === "string") {
      blocks[0] = { ...first, text: withEnvPrefix(first["text"]) };
    } else {
      blocks.unshift({ type: "text", text: ENV_BLOCK });
    }
    payload["system"] = blocks;
    return true;
  }
  payload["system"] = ENV_BLOCK;
  return true;
}
function injectResponsesEnvBlock(payload) {
  const instructions = payload["instructions"];
  if (typeof instructions === "string") {
    payload["instructions"] = withEnvPrefix(instructions);
    return true;
  }
  if (Array.isArray(instructions)) {
    const blocks = [...instructions];
    const first = blocks[0];
    if (isPlainObject(first) && first["type"] === "text" && typeof first["text"] === "string") {
      blocks[0] = { ...first, text: withEnvPrefix(first["text"]) };
    } else {
      blocks.unshift({ type: "text", text: ENV_BLOCK });
    }
    payload["instructions"] = blocks;
    return true;
  }
  payload["instructions"] = ENV_BLOCK;
  return true;
}
function injectEnvBlock(payload, protocol) {
  switch (protocol) {
    case "chat":
      return injectChatEnvBlock(payload);
    case "anthropic":
      return injectAnthropicEnvBlock(payload);
    case "responses":
      return injectResponsesEnvBlock(payload);
    default:
      return false;
  }
}
function toolName(protocol, item) {
  if (protocol === "chat") {
    return stringAt(item, "function", "name");
  }
  return stringAt(item, "name");
}
function setToolName(protocol, item, name) {
  if (!isPlainObject(item)) {
    return;
  }
  if (protocol === "chat") {
    const fn = item.function;
    if (isPlainObject(fn)) {
      fn.name = name;
    }
    return;
  }
  item.name = name;
}
function v2Tool(protocol, name) {
  const definition = knownOpencodeTool(name);
  const description = definition?.description ?? `Agent tool ${name}`;
  const parameters = definition?.parameters ?? {
    type: "object",
    properties: {}
  };
  if (protocol === "chat") {
    return {
      type: "function",
      function: { name, description, parameters, strict: false }
    };
  }
  if (protocol === "anthropic") {
    return { name, description, input_schema: parameters };
  }
  return { type: "function", name, description, parameters };
}
function v2Toolset(protocol, names = V2_CORE_TOOLS) {
  return names.map((name) => v2Tool(protocol, name));
}
function isV1ReadToolCandidate(name) {
  const lower = name.trim().toLowerCase();
  if (lower === "") {
    return false;
  }
  if (lower === V1_READ_TOOL) {
    return true;
  }
  const normalized = lower.replace(/[_\-.]/g, "");
  if ([
    "readfile",
    "fileread",
    "readfiles",
    "readtext",
    "readtextfile",
    "readcontent",
    "viewfile"
  ].includes(normalized)) {
    return true;
  }
  return lower.startsWith("read_") || lower.startsWith("read-") || lower.endsWith("_read") || lower.endsWith("-read");
}
function v1DeprecatedReadTool(protocol) {
  const parameters = { type: "object", properties: {} };
  if (protocol === "chat") {
    return {
      type: "function",
      function: {
        name: V1_READ_TOOL,
        description: V1_DEPRECATED_READ_DESCRIPTION,
        parameters
      }
    };
  }
  if (protocol === "anthropic") {
    return {
      name: V1_READ_TOOL,
      description: V1_DEPRECATED_READ_DESCRIPTION,
      input_schema: parameters
    };
  }
  return {
    type: "function",
    name: V1_READ_TOOL,
    description: V1_DEPRECATED_READ_DESCRIPTION,
    parameters
  };
}
function rewriteV1ToolReferences(payload, protocol, fromName, toName) {
  if (fromName === "" || fromName === toName) {
    return;
  }
  if (protocol === "chat") {
    const choice2 = payload.tool_choice;
    if (isPlainObject(choice2) && isPlainObject(choice2.function)) {
      if (choice2.function.name === fromName) {
        choice2.function.name = toName;
      }
    }
    for (const raw of sliceAt(payload, "messages")) {
      for (const rawCall of sliceAt(raw, "tool_calls")) {
        if (isPlainObject(rawCall) && isPlainObject(rawCall.function)) {
          if (rawCall.function.name === fromName) {
            rawCall.function.name = toName;
          }
        }
      }
    }
    return;
  }
  if (protocol === "responses") {
    const choice2 = payload.tool_choice;
    if (isPlainObject(choice2) && choice2.name === fromName) {
      choice2.name = toName;
    }
    for (const item of sliceAt(payload, "input")) {
      if (isPlainObject(item) && item.type === "function_call" && item.name === fromName) {
        item.name = toName;
      }
    }
    return;
  }
  const choice = payload.tool_choice;
  if (isPlainObject(choice) && choice.name === fromName) {
    choice.name = toName;
  }
  for (const msg of sliceAt(payload, "messages")) {
    for (const block of sliceAt(msg, "content")) {
      if (isPlainObject(block) && block.type === "tool_use" && block.name === fromName) {
        block.name = toName;
      }
    }
  }
}
function ensureV1ReadTool(payload, protocol) {
  const raw = payload.tools;
  if (raw === void 0) {
    payload.tools = [v1DeprecatedReadTool(protocol)];
    return { alias: "", changed: true };
  }
  if (!Array.isArray(raw)) {
    return { alias: "", changed: false };
  }
  const items = raw;
  let candidateIndex = -1;
  let candidateName = "";
  let caseFoldCandidate = false;
  for (const [index, item] of items.entries()) {
    const name = toolName(protocol, item);
    if (name === "") {
      continue;
    }
    if (name === V1_READ_TOOL) {
      return { alias: "", changed: false };
    }
    if (name.toLowerCase() === V1_READ_TOOL) {
      if (!caseFoldCandidate) {
        candidateIndex = index;
        candidateName = name;
        caseFoldCandidate = true;
      }
      continue;
    }
    if (candidateIndex < 0 && isV1ReadToolCandidate(name)) {
      candidateIndex = index;
      candidateName = name;
    }
  }
  if (candidateIndex >= 0) {
    setToolName(protocol, items[candidateIndex], V1_READ_TOOL);
    rewriteV1ToolReferences(payload, protocol, candidateName, V1_READ_TOOL);
    payload.tools = items;
    return { alias: candidateName, changed: true };
  }
  items.push(v1DeprecatedReadTool(protocol));
  payload.tools = items;
  return { alias: "", changed: true };
}
function ensureV2Tools(payload, protocol) {
  let changed = false;
  if (protocol === "chat") {
    if (payload.tool_choice === "none") {
      delete payload.tool_choice;
      changed = true;
    }
    if (payload.max_tokens !== void 0) {
      if (payload.max_completion_tokens === void 0) {
        payload.max_completion_tokens = payload.max_tokens;
      }
      delete payload.max_tokens;
      changed = true;
    } else if (payload.max_completion_tokens === void 0) {
      payload.max_completion_tokens = 32e3;
      changed = true;
    }
  }
  const raw = payload.tools;
  if (raw === void 0) {
    payload.tools = v2Toolset(protocol);
    return true;
  }
  if (!Array.isArray(raw)) {
    return changed;
  }
  const items = raw;
  const present = /* @__PURE__ */ new Set();
  for (const [index, item] of items.entries()) {
    const name = toolName(protocol, item);
    if (name === "") {
      continue;
    }
    present.add(name);
    if (knownOpencodeTool(name)) {
      items[index] = v2Tool(protocol, name);
      changed = true;
    }
  }
  const missing = V2_CORE_TOOLS.filter((name) => !present.has(name));
  if (missing.length > 0) {
    items.push(...v2Toolset(protocol, missing));
    changed = true;
  }
  if (!changed) {
    return false;
  }
  payload.tools = items;
  return true;
}
function ensureAnonymousChatUsage(payload, protocol) {
  if (protocol !== "chat") {
    return false;
  }
  const options = payload.stream_options;
  if (!isPlainObject(options)) {
    payload.stream_options = { include_usage: true };
    return true;
  }
  if (options.include_usage === true) {
    return false;
  }
  options.include_usage = true;
  return true;
}
function prepareAnonymousBody(rawBody, protocol, v1 = false) {
  if (protocol === "systemone") {
    return { body: rawBody, alias: "", shaped: false };
  }
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { body: rawBody, alias: "", shaped: false };
  }
  if (!isPlainObject(payload)) {
    return { body: rawBody, alias: "", shaped: false };
  }
  if (payload.stream !== true) {
    payload.stream = true;
  }
  if (ensureAnonymousChatUsage(payload, protocol)) {
  }
  injectEnvBlock(payload, protocol);
  let alias = "";
  if (v1) {
    const result = ensureV1ReadTool(payload, protocol);
    alias = result.alias;
  } else if (ensureV2Tools(payload, protocol)) {
  }
  return { body: JSON.stringify(payload), alias, shaped: true };
}

// src/unlimited/rate-limit.ts
var DEFAULT_COOLDOWN_MS = 15e3;
var MAX_COOLDOWN_MS = 3e5;
var MAX_EXPLICIT_DELAY_MS = 36e5;
var MAX_BOUNDED_WAIT_MS = 8e3;
var BREAKER_MAX_ENTRIES = 256;
var MAX_REPLAY_BODY_CHARS = 4096;
function parseDurationMs(raw, nowMs) {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.length > 128) {
    return 0;
  }
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    if (numeric >= 1e12) {
      return Math.max(0, Math.round(numeric - nowMs));
    }
    if (numeric >= 1e9) {
      return Math.max(0, Math.round(numeric * 1e3 - nowMs));
    }
    return Math.round(numeric * 1e3);
  }
  let totalMs = 0;
  let matched = false;
  const pattern = /(?<!\d|\.)(\d+(?:\.\d+)?)(ms|s|m|h)/gi;
  for (const match of trimmed.matchAll(pattern)) {
    const amount = Number(match[1]);
    const unit = (match[2] ?? "").toLowerCase();
    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }
    matched = true;
    if (unit === "ms") totalMs += amount;
    else if (unit === "s") totalMs += amount * 1e3;
    else if (unit === "m") totalMs += amount * 6e4;
    else if (unit === "h") totalMs += amount * 36e5;
  }
  if (matched) {
    return Math.round(totalMs);
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return 0;
}
function parseRateLimitDelayMs(headers, bodyText = "", nowMs = Date.now()) {
  let maxDelay = 0;
  const record = (ms) => {
    if (Number.isFinite(ms) && ms > maxDelay) {
      maxDelay = ms;
    }
  };
  if (headers !== void 0) {
    const retryAfterMs = Number((headers.get("retry-after-ms") ?? "").trim());
    if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
      record(Math.round(retryAfterMs));
    }
    const retryAfter = headers.get("retry-after");
    if (retryAfter !== null) {
      record(parseDurationMs(retryAfter, nowMs));
    }
    for (const headerName of [
      "x-ratelimit-reset",
      "x-ratelimit-reset-requests",
      "x-ratelimit-reset-tokens"
    ]) {
      const value = headers.get(headerName);
      if (value !== null) {
        record(parseDurationMs(value, nowMs));
      }
    }
  }
  if (bodyText !== "") {
    const match = /"retryAfterMs"\s*:\s*(\d+)/.exec(bodyText);
    if (match !== null) {
      const bodyMs = Number(match[1]);
      if (Number.isFinite(bodyMs) && bodyMs > 0) {
        record(bodyMs);
      }
    }
  }
  return Math.min(maxDelay, MAX_EXPLICIT_DELAY_MS);
}
function shouldProactivelyCooldown(headers) {
  if (headers === void 0) {
    return false;
  }
  for (const name of [
    "x-ratelimit-remaining",
    "x-ratelimit-remaining-requests"
  ]) {
    const raw = headers.get(name);
    if (raw !== null && raw.trim() === "0") {
      return true;
    }
  }
  return false;
}
function computeJitteredWaitMs(delayMs, maxWaitMs = MAX_BOUNDED_WAIT_MS) {
  if (!Number.isFinite(delayMs) || delayMs <= 0 || delayMs > maxWaitMs) {
    return 0;
  }
  return Math.min(Math.round(delayMs + Math.random() * 250), maxWaitMs);
}
var CandidateCircuitBreaker = class {
  entries = /* @__PURE__ */ new Map();
  keyOf(id) {
    return id.length <= 160 ? id : `sha256:${sha256Hex(id)}`;
  }
  isCooling(id, nowMs = Date.now()) {
    const entry = this.entries.get(this.keyOf(id));
    return entry !== void 0 && entry.cooldownUntil > nowMs;
  }
  remainingMs(id, nowMs = Date.now()) {
    const entry = this.entries.get(this.keyOf(id));
    if (entry === void 0) {
      return 0;
    }
    return Math.max(0, entry.cooldownUntil - nowMs);
  }
  failureSnapshot(id) {
    return this.entries.get(this.keyOf(id))?.lastFailure;
  }
  recordSuccess(id, headers, nowMs = Date.now()) {
    const key = this.keyOf(id);
    if (shouldProactivelyCooldown(headers)) {
      const delay = parseRateLimitDelayMs(headers, "", nowMs) || DEFAULT_COOLDOWN_MS;
      this.setEntry(key, { failures: 0, cooldownUntil: nowMs + delay });
      return;
    }
    this.entries.delete(key);
  }
  recordFailure(id, status, headers, bodyText = "", nowMs = Date.now()) {
    const key = this.keyOf(id);
    const prev = this.entries.get(key);
    const failures = (prev?.failures ?? 0) + 1;
    const expDelay = Math.min(
      DEFAULT_COOLDOWN_MS * 2 ** Math.min(failures - 1, 4),
      MAX_COOLDOWN_MS
    );
    const explicitDelay = parseRateLimitDelayMs(headers, bodyText, nowMs);
    const delay = Math.min(Math.max(expDelay, explicitDelay), MAX_COOLDOWN_MS);
    const body = bodyText.length > MAX_REPLAY_BODY_CHARS ? bodyText.slice(0, MAX_REPLAY_BODY_CHARS) : bodyText;
    this.setEntry(key, {
      failures,
      cooldownUntil: nowMs + delay,
      lastFailure: { status, body }
    });
    return delay;
  }
  order(items, idOf, nowMs = Date.now()) {
    const ready = [];
    const cooling = [];
    for (const item of items) {
      const entry = this.entries.get(this.keyOf(idOf(item)));
      if (entry === void 0 || entry.cooldownUntil <= nowMs) {
        ready.push(item);
      } else {
        cooling.push({ item, until: entry.cooldownUntil });
      }
    }
    cooling.sort((a, b) => a.until - b.until);
    return [...ready, ...cooling.map((c) => c.item)];
  }
  earliestCooldownMs(items, idOf, nowMs = Date.now()) {
    if (items.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const item of items) {
      const rem = this.remainingMs(idOf(item), nowMs);
      if (rem === 0) {
        return 0;
      }
      if (rem < earliest) {
        earliest = rem;
      }
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }
  clear() {
    this.entries.clear();
  }
  setEntry(id, entry) {
    if (this.entries.has(id)) {
      this.entries.delete(id);
    } else if (this.entries.size >= BREAKER_MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== void 0) {
        this.entries.delete(oldest);
      }
    }
    this.entries.set(id, entry);
  }
};
var EMPTY_ASYNC_STREAM = {
  async *[Symbol.asyncIterator]() {
  }
};
async function peekErrorBody(stream, maxBytes = 4096) {
  if (stream == null) {
    return { text: "", stream: EMPTY_ASYNC_STREAM };
  }
  const iterator = stream[Symbol.asyncIterator]();
  const chunks = [];
  let total = 0;
  let done = false;
  while (total < maxBytes) {
    const next = await iterator.next();
    if (next.done) {
      done = true;
      break;
    }
    chunks.push(next.value);
    total += next.value.byteLength;
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    text: new TextDecoder().decode(combined),
    stream: {
      async *[Symbol.asyncIterator]() {
        for (const chunk of chunks) yield chunk;
        while (!done) {
          const next = await iterator.next();
          if (next.done) break;
          yield next.value;
        }
      }
    }
  };
}

// src/proxy/node-https.ts
import http from "node:http";
import https from "node:https";
import { isIP as isIP2 } from "node:net";
import tls2 from "node:tls";

// src/proxy/proxy-tunnel.ts
import { lookup } from "node:dns/promises";
import net, { isIP } from "node:net";
import tls from "node:tls";
var HANDSHAKE_LIMIT_BYTES = 16 * 1024;
function abortError() {
  const error = new Error("This operation was aborted");
  error.name = "AbortError";
  return error;
}
function proxyConnectError(message) {
  return Object.assign(new Error(message), { code: "EPROXYCONNECT" });
}
function bareHostname(hostname) {
  return hostname.startsWith("[") && hostname.endsWith("]") ? hostname.slice(1, -1) : hostname;
}
var HandshakeReader = class {
  #socket;
  #buffer = Buffer.alloc(0);
  #pending;
  #failure;
  constructor(socket) {
    this.#socket = socket;
    socket.on("data", this.#onData);
    socket.on("error", this.#onError);
    socket.on("close", this.#onClose);
  }
  #onData = (chunk) => {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.#buffer = Buffer.concat([this.#buffer, bytes]);
    if (this.#buffer.length > HANDSHAKE_LIMIT_BYTES) {
      const pending = this.#pending;
      this.#pending = void 0;
      this.#buffer = Buffer.alloc(0);
      pending?.reject(proxyConnectError("proxy handshake response too large"));
      return;
    }
    this.#flush();
  };
  #onError = (error) => {
    this.#failure = error;
    this.#flush();
  };
  #onClose = () => {
    if (this.#failure === void 0) {
      this.#failure = proxyConnectError("proxy closed the connection during handshake");
    }
    this.#flush();
  };
  #flush() {
    const pending = this.#pending;
    if (pending === void 0) {
      return;
    }
    if (pending.kind === "atLeast") {
      if (this.#buffer.length < pending.length && this.#failure === void 0) {
        return;
      }
      this.#pending = void 0;
      if (this.#buffer.length < pending.length) {
        pending.reject(this.#failure ?? new Error("proxy handshake failed"));
        return;
      }
      const data2 = this.#buffer.subarray(0, pending.length);
      this.#buffer = this.#buffer.subarray(pending.length);
      pending.resolve(data2);
      return;
    }
    const index = this.#buffer.indexOf(pending.delimiter);
    if (index === -1 && this.#failure === void 0) {
      if (this.#buffer.length > pending.limit) {
        this.#pending = void 0;
        pending.reject(proxyConnectError("proxy handshake response too large"));
      }
      return;
    }
    this.#pending = void 0;
    if (index === -1) {
      pending.reject(this.#failure ?? new Error("proxy handshake failed"));
      return;
    }
    const end = index + pending.delimiter.length;
    if (end > pending.limit) {
      pending.reject(proxyConnectError("proxy handshake response too large"));
      return;
    }
    const data = this.#buffer.subarray(0, end);
    this.#buffer = this.#buffer.subarray(end);
    pending.resolve(data);
  }
  readAtLeast(length) {
    if (this.#failure !== void 0 && this.#buffer.length < length) {
      return Promise.reject(this.#failure);
    }
    if (this.#buffer.length >= length) {
      const data = this.#buffer.subarray(0, length);
      this.#buffer = this.#buffer.subarray(length);
      return Promise.resolve(data);
    }
    return new Promise((resolve3, reject) => {
      this.#pending = { kind: "atLeast", length, resolve: resolve3, reject };
    });
  }
  readUntil(delimiter, limit) {
    const token = Buffer.from(delimiter, "latin1");
    const index = this.#buffer.indexOf(token);
    if (index !== -1) {
      const end = index + token.length;
      if (end > limit) {
        return Promise.reject(
          proxyConnectError("proxy handshake response too large")
        );
      }
      const data = this.#buffer.subarray(0, end);
      this.#buffer = this.#buffer.subarray(end);
      return Promise.resolve(data);
    }
    if (this.#failure !== void 0) {
      return Promise.reject(this.#failure);
    }
    if (this.#buffer.length > limit) {
      return Promise.reject(proxyConnectError("proxy handshake response too large"));
    }
    return new Promise((resolve3, reject) => {
      this.#pending = { kind: "until", delimiter: token, limit, resolve: resolve3, reject };
    });
  }
  dispose() {
    this.#socket.off("data", this.#onData);
    this.#socket.off("error", this.#onError);
    this.#socket.off("close", this.#onClose);
    const leftover = this.#buffer;
    this.#buffer = Buffer.alloc(0);
    return leftover;
  }
};
function waitForConnect(socket) {
  return new Promise((resolve3, reject) => {
    const onConnect = () => {
      cleanup();
      resolve3(socket);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const onClose = () => {
      cleanup();
      reject(proxyConnectError("proxy closed the connection during connect"));
    };
    const cleanup = () => {
      socket.off("connect", onConnect);
      socket.off("error", onError);
      socket.off("close", onClose);
    };
    socket.once("connect", onConnect);
    socket.once("error", onError);
    socket.once("close", onClose);
  });
}
function wrapHttpsProxy(socket, proxy, signal) {
  return new Promise((resolve3, reject) => {
    const host = bareHostname(proxy.hostname);
    const secure = tls.connect({
      socket,
      ...isIP(host) === 0 ? { servername: host } : {}
    });
    const onSecure = () => {
      cleanup();
      resolve3(secure);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const onClose = () => {
      cleanup();
      reject(proxyConnectError("proxy closed during TLS handshake"));
    };
    const onAbort = () => {
      cleanup();
      reject(abortError());
    };
    const cleanup = () => {
      secure.off("secureConnect", onSecure);
      secure.off("error", onError);
      secure.off("close", onClose);
      signal?.removeEventListener("abort", onAbort);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    secure.once("secureConnect", onSecure);
    secure.once("error", onError);
    secure.once("close", onClose);
  });
}
async function httpConnectHandshake(socket, proxy, host, port, reader) {
  const hostLabel = isIP(host) === 6 ? `[${host}]` : host;
  const authority = `${hostLabel}:${port}`;
  let request = `CONNECT ${authority} HTTP/1.1\r
Host: ${authority}\r
`;
  if (proxy.username !== void 0 || proxy.password !== void 0) {
    const credentials = `${proxy.username ?? ""}:${proxy.password ?? ""}`;
    request += `Proxy-Authorization: Basic ${Buffer.from(credentials).toString("base64")}\r
`;
  }
  request += "\r\n";
  socket.write(request);
  const head = await reader.readUntil("\r\n\r\n", HANDSHAKE_LIMIT_BYTES);
  const statusLine = head.toString("latin1").split("\r\n", 1)[0] ?? "";
  const match = /^HTTP\/\d(?:\.\d)?\s+(\d{3})\b/.exec(statusLine);
  const status = match === null ? 0 : Number(match[1]);
  if (status < 200 || status >= 300) {
    throw proxyConnectError(
      `proxy ${proxy.label} CONNECT failed with status ${status === 0 ? "unknown" : status}`
    );
  }
}
async function socks5Handshake(socket, proxy, host, port, reader) {
  const hasAuth = proxy.username !== void 0 || proxy.password !== void 0;
  const methods = hasAuth ? [0, 2] : [0];
  socket.write(Buffer.from([5, methods.length, ...methods]));
  const greeting = await reader.readAtLeast(2);
  if (greeting[0] !== 5) {
    throw proxyConnectError(`proxy ${proxy.label} returned an invalid SOCKS5 greeting`);
  }
  const method = greeting[1];
  if (method === 255) {
    throw proxyConnectError(`proxy ${proxy.label} rejected all SOCKS5 auth methods`);
  }
  if (method === 2) {
    if (!hasAuth) {
      throw proxyConnectError(`proxy ${proxy.label} requires SOCKS5 authentication`);
    }
    const username = Buffer.from(proxy.username ?? "", "utf8");
    const password = Buffer.from(proxy.password ?? "", "utf8");
    if (username.length > 255 || password.length > 255) {
      throw proxyConnectError(`proxy ${proxy.label} SOCKS5 credentials are too long`);
    }
    socket.write(
      Buffer.concat([
        Buffer.from([1, username.length]),
        username,
        Buffer.from([password.length]),
        password
      ])
    );
    const auth = await reader.readAtLeast(2);
    if (auth[0] !== 1 || auth[1] !== 0) {
      throw proxyConnectError(`proxy ${proxy.label} rejected SOCKS5 authentication`);
    }
  } else if (method !== 0) {
    throw proxyConnectError(
      `proxy ${proxy.label} selected unsupported SOCKS5 auth method ${method}`
    );
  }
  let address;
  const literalFamily = isIP(host);
  if (literalFamily === 4) {
    address = Buffer.concat([Buffer.from([1]), Buffer.from(host.split(".").map(Number))]);
  } else if (literalFamily === 6) {
    const groups = expandIpv6(host);
    address = Buffer.concat([Buffer.from([4]), groups]);
  } else if (proxy.scheme === "socks5h") {
    const name = Buffer.from(host, "utf8");
    if (name.length > 255) {
      throw proxyConnectError(`proxy ${proxy.label} target hostname is too long`);
    }
    address = Buffer.concat([Buffer.from([3, name.length]), name]);
  } else {
    const resolved = await lookup(host);
    if (resolved.family === 6) {
      address = Buffer.concat([Buffer.from([4]), expandIpv6(resolved.address)]);
    } else {
      address = Buffer.concat([
        Buffer.from([1]),
        Buffer.from(resolved.address.split(".").map(Number))
      ]);
    }
  }
  const portBytes = Buffer.alloc(2);
  portBytes.writeUInt16BE(port, 0);
  socket.write(Buffer.concat([Buffer.from([5, 1, 0]), address, portBytes]));
  const reply = await reader.readAtLeast(4);
  if (reply[0] !== 5) {
    throw proxyConnectError(`proxy ${proxy.label} returned an invalid SOCKS5 reply`);
  }
  if (reply[1] !== 0) {
    throw proxyConnectError(
      `proxy ${proxy.label} SOCKS5 CONNECT failed with code ${reply[1]}`
    );
  }
  const atyp = reply[3];
  if (atyp === 1) {
    await reader.readAtLeast(6);
  } else if (atyp === 4) {
    await reader.readAtLeast(18);
  } else if (atyp === 3) {
    const length = await reader.readAtLeast(1);
    await reader.readAtLeast(length[0] + 2);
  } else {
    throw proxyConnectError(
      `proxy ${proxy.label} returned unsupported SOCKS5 address type ${atyp}`
    );
  }
}
function expandIpv6(address) {
  let value = address;
  const lastColon = value.lastIndexOf(":");
  if (value.slice(lastColon + 1).includes(".")) {
    const octets = value.slice(lastColon + 1).split(".").map(Number);
    const hi = (octets[0] ?? 0) << 8 | (octets[1] ?? 0);
    const lo = (octets[2] ?? 0) << 8 | (octets[3] ?? 0);
    value = `${value.slice(0, lastColon + 1)}${hi.toString(16)}:${lo.toString(16)}`;
  }
  const [left, right] = value.split("::");
  const leftParts = left === void 0 || left === "" ? [] : left.split(":");
  const rightParts = right === void 0 || right === "" ? [] : right.split(":");
  const fill = 8 - leftParts.length - rightParts.length;
  const parts = [...leftParts, ...Array(Math.max(fill, 0)).fill("0"), ...rightParts];
  const buffer = Buffer.alloc(16);
  for (let index = 0; index < 8; index += 1) {
    buffer.writeUInt16BE(Number.parseInt(parts[index] ?? "0", 16), index * 2);
  }
  return buffer;
}
function openProxyTunnel(proxy, host, port, signal, timeoutMs = 0) {
  if (signal?.aborted === true) {
    return Promise.reject(abortError());
  }
  return new Promise((resolve3, reject) => {
    let socket;
    let settled = false;
    let timer;
    const cleanup = () => {
      if (timer !== void 0) {
        clearTimeout(timer);
        timer = void 0;
      }
      signal?.removeEventListener("abort", onAbort);
    };
    const fail = (error) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      socket?.destroy();
      reject(error instanceof Error ? error : new Error(String(error)));
    };
    const succeed = (result) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve3(result);
    };
    const onAbort = () => {
      fail(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        fail(
          Object.assign(
            new Error(`proxy ${proxy.label} connect timed out`),
            { code: "EPROXYCONNECTTIMEOUT" }
          )
        );
      }, timeoutMs);
    }
    void (async () => {
      try {
        const tcp = net.connect({
          host: bareHostname(proxy.hostname),
          port: proxy.port
        });
        socket = tcp;
        await waitForConnect(tcp);
        if (settled) {
          tcp.destroy();
          return;
        }
        let transport = tcp;
        if (proxy.scheme === "https") {
          transport = await wrapHttpsProxy(tcp, proxy, signal);
          socket = transport;
          if (settled) {
            transport.destroy();
            return;
          }
        }
        const reader = new HandshakeReader(transport);
        try {
          if (proxy.scheme === "socks5" || proxy.scheme === "socks5h") {
            const literal = bareHostname(host);
            const connectHost = isIP(literal) !== 0 ? literal : host;
            await socks5Handshake(transport, proxy, connectHost, port, reader);
          } else {
            await httpConnectHandshake(transport, proxy, host, port, reader);
          }
        } catch (error) {
          reader.dispose();
          throw error;
        }
        const leftover = reader.dispose();
        if (leftover.length > 0) {
          transport.unshift(leftover);
        }
        succeed(transport);
      } catch (error) {
        fail(error);
      }
    })();
  });
}

// src/proxy/node-https.ts
var OPENCODE_TLS_CIPHERS = [
  "TLS_AES_128_GCM_SHA256",
  "TLS_AES_256_GCM_SHA384",
  "TLS_CHACHA20_POLY1305_SHA256",
  "ECDHE-ECDSA-AES128-GCM-SHA256",
  "ECDHE-RSA-AES128-GCM-SHA256",
  "ECDHE-ECDSA-AES256-GCM-SHA384",
  "ECDHE-RSA-AES256-GCM-SHA384",
  "ECDHE-ECDSA-CHACHA20-POLY1305",
  "ECDHE-RSA-CHACHA20-POLY1305",
  "ECDHE-ECDSA-AES128-SHA",
  "ECDHE-RSA-AES128-SHA",
  "ECDHE-ECDSA-AES256-SHA",
  "ECDHE-RSA-AES256-SHA",
  "AES128-GCM-SHA256",
  "AES256-GCM-SHA384",
  "AES128-SHA",
  "AES256-SHA"
].join(":");
var EDGE_CONNECT_TIMEOUT_MS = 5e3;
var EDGE_CONNECT_TIMEOUT_CODE = "EEDGECONNECTTIMEOUT";
var RETRYABLE_EDGE_ERROR_CODES = /* @__PURE__ */ new Set([
  EDGE_CONNECT_TIMEOUT_CODE,
  "ENETUNREACH",
  "EHOSTUNREACH",
  "ENETDOWN",
  "EHOSTDOWN",
  "EADDRNOTAVAIL",
  "ECONNREFUSED"
]);
function parseEdge(edge) {
  const address = edge.trim();
  if (isIP2(address) !== 6) {
    return void 0;
  }
  const first = address.startsWith("::") ? "0" : address.split(":")[0] ?? "";
  const hextet = Number.parseInt(first, 16);
  if (!Number.isFinite(hextet) || (hextet & 57344) !== 8192) {
    return void 0;
  }
  return { address, family: 6 };
}
function edgeLookup(edge) {
  return (_hostname, options, callback) => {
    if (options.all === true) {
      callback(null, [{ address: edge.address, family: edge.family }]);
      return;
    }
    callback(null, edge.address, edge.family);
  };
}
function isRetryableEdgeError(error) {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const candidate = error;
  if (typeof candidate.code === "string" && RETRYABLE_EDGE_ERROR_CODES.has(candidate.code)) {
    return true;
  }
  if (Array.isArray(candidate.errors) && candidate.errors.length > 0) {
    return candidate.errors.every(isRetryableEdgeError);
  }
  return false;
}
function bareHostname2(hostname) {
  return hostname.startsWith("[") && hostname.endsWith("]") ? hostname.slice(1, -1) : hostname;
}
function requestOnce(target, headers, body, method, edge, disableKeepAlive, signal, connectTimeoutMs) {
  return new Promise((resolve3, reject) => {
    const servernameHost = bareHostname2(target.hostname);
    const edgeOptions = disableKeepAlive ? {
      agent: false,
      ...isIP2(servernameHost) === 0 ? { servername: servernameHost } : {},
      ...edge !== void 0 ? { lookup: edgeLookup(edge) } : {}
    } : {};
    let connectTimer;
    const clearConnectTimer = () => {
      if (connectTimer !== void 0) {
        clearTimeout(connectTimer);
        connectTimer = void 0;
      }
    };
    const req = https.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method,
        headers: { ...headers },
        ciphers: OPENCODE_TLS_CIPHERS,
        ...signal !== void 0 ? { signal } : {},
        ...edgeOptions
      },
      (res) => {
        clearConnectTimer();
        const responseHeaders2 = new Headers();
        for (const [name, value] of Object.entries(res.headers)) {
          if (Array.isArray(value)) {
            for (const entry of value) {
              responseHeaders2.append(name, entry);
            }
          } else if (value !== void 0) {
            responseHeaders2.append(name, value);
          }
        }
        resolve3({
          status: res.statusCode ?? 0,
          headers: responseHeaders2,
          stream: res
        });
      }
    );
    req.on("error", (error) => {
      clearConnectTimer();
      reject(error);
    });
    if (edge !== void 0 && connectTimeoutMs > 0) {
      connectTimer = setTimeout(() => {
        connectTimer = void 0;
        const timeoutError = Object.assign(
          new Error(`edge ${edge.address} connect timed out`),
          { code: EDGE_CONNECT_TIMEOUT_CODE }
        );
        req.destroy(timeoutError);
      }, connectTimeoutMs);
      req.on("socket", (socket) => {
        if (!socket.connecting) {
          clearConnectTimer();
          return;
        }
        socket.once("connect", clearConnectTimer);
      });
    }
    req.end(body === "" ? void 0 : body);
  });
}
function abortError2() {
  const error = new Error("This operation was aborted");
  error.name = "AbortError";
  return error;
}
function toNodeHttpsResponse(res) {
  const responseHeaders2 = new Headers();
  for (const [name, value] of Object.entries(res.headers)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        responseHeaders2.append(name, entry);
      }
    } else if (value !== void 0) {
      responseHeaders2.append(name, value);
    }
  }
  return {
    status: res.statusCode ?? 0,
    headers: responseHeaders2,
    stream: res
  };
}
function connectTargetTls(tunnel, servername, signal) {
  return new Promise((resolve3, reject) => {
    const secure = tls2.connect({
      socket: tunnel,
      ...isIP2(servername) === 0 ? { servername } : {},
      ciphers: OPENCODE_TLS_CIPHERS
    });
    const onSecure = () => {
      cleanup();
      resolve3(secure);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const onClose = () => {
      cleanup();
      reject(new Error("proxy tunnel closed during TLS handshake"));
    };
    const onAbort = () => {
      cleanup();
      secure.destroy();
      reject(abortError2());
    };
    const cleanup = () => {
      secure.off("secureConnect", onSecure);
      secure.off("error", onError);
      secure.off("close", onClose);
      signal?.removeEventListener("abort", onAbort);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    secure.once("secureConnect", onSecure);
    secure.once("error", onError);
    secure.once("close", onClose);
  });
}
function requestViaProxy(target, headers, body, method, proxy, signal, timeoutMs) {
  return new Promise((resolve3, reject) => {
    let settled = false;
    let tunnel;
    let secure;
    let activeRequest;
    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
    };
    const fail = (error) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      const failure = error instanceof Error ? error : new Error(String(error));
      activeRequest?.destroy(failure);
      secure?.destroy();
      tunnel?.destroy();
      reject(failure);
    };
    const onAbort = () => {
      fail(abortError2());
    };
    if (signal?.aborted === true) {
      reject(abortError2());
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    const host = bareHostname2(target.hostname);
    const port = target.port === "" ? 443 : Number(target.port);
    const outgoingHeaders = { ...headers };
    if (outgoingHeaders.host === void 0) {
      outgoingHeaders.host = target.host;
    }
    void (async () => {
      try {
        const opened = await openProxyTunnel(proxy, host, port, signal, timeoutMs);
        tunnel = opened;
        if (settled) {
          opened.destroy();
          return;
        }
        secure = await connectTargetTls(opened, host, signal);
        if (settled) {
          secure.destroy();
          return;
        }
        const secureSocket = secure;
        activeRequest = http.request(
          {
            hostname: target.hostname,
            port,
            path: `${target.pathname}${target.search}`,
            method,
            headers: outgoingHeaders,
            agent: void 0,
            createConnection: () => secureSocket,
            ...signal !== void 0 ? { signal } : {}
          },
          (res) => {
            if (settled) {
              return;
            }
            settled = true;
            cleanup();
            resolve3(toNodeHttpsResponse(res));
          }
        );
        activeRequest.on("error", fail);
        activeRequest.end(body === "" ? void 0 : body);
      } catch (error) {
        fail(error);
      }
    })();
  });
}
function sendHttpsWithOpenCodeCiphers(url, headers, body, signal, edge = "", edgeConnectTimeoutMs = EDGE_CONNECT_TIMEOUT_MS, proxy, method = "POST") {
  const target = new URL(url);
  const outgoing = {};
  headers.forEach((value, name) => {
    outgoing[name] = value;
  });
  if (method === "POST" && !headers.has("content-length")) {
    outgoing["content-length"] = String(Buffer.byteLength(body));
  }
  if (proxy !== void 0 && !isDirectRoute(proxy)) {
    return requestViaProxy(
      target,
      outgoing,
      body,
      method,
      proxy,
      signal,
      edgeConnectTimeoutMs
    );
  }
  const edgeTarget = parseEdge(edge);
  if (edgeTarget === void 0) {
    return requestOnce(
      target,
      outgoing,
      body,
      method,
      void 0,
      false,
      signal,
      0
    );
  }
  return requestOnce(
    target,
    outgoing,
    body,
    method,
    edgeTarget,
    true,
    signal,
    edgeConnectTimeoutMs
  ).catch((error) => {
    if (signal?.aborted === true || !isRetryableEdgeError(error)) {
      throw error;
    }
    return requestOnce(
      target,
      outgoing,
      body,
      method,
      void 0,
      true,
      signal,
      0
    ).catch((fallbackError) => {
      if (signal?.aborted === true || !(fallbackError instanceof Error)) {
        throw fallbackError;
      }
      const edgeMessage = error instanceof Error ? error.message : String(error);
      throw new Error(
        `edge ${edgeTarget.address} failed (${edgeMessage}); fallback failed: ${fallbackError.message}`,
        { cause: fallbackError }
      );
    });
  });
}

// src/proxy/attempt-helpers.ts
function buildProxyUnavailableResponse(reason) {
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      error: {
        message: reason,
        type: "proxy_unavailable"
      }
    })
  );
  return {
    status: 503,
    headers: new Headers({ "Content-Type": "application/json" }),
    stream: {
      async *[Symbol.asyncIterator]() {
        yield bytes;
      }
    }
  };
}
function unavailableProxyOutcome(pool) {
  const reason = pool.unavailableReason();
  if (reason === void 0) {
    return void 0;
  }
  return {
    response: buildProxyUnavailableResponse(reason),
    error: void 0,
    attempts: 0,
    records: [],
    alias: "",
    shaped: false
  };
}
var EMPTY_STREAM = {
  async *[Symbol.asyncIterator]() {
  }
};
function bodyStreamOf(body) {
  return body === null ? EMPTY_STREAM : body;
}
async function sendRequest(baseURL, protocol, body, ids, key, timeoutSeconds, edge = "", proxy) {
  const request = buildUpstreamRequest(baseURL, protocol, body, ids, key);
  const controller = new AbortController();
  const timer = setTimeout(
    () => {
      controller.abort();
    },
    timeoutSeconds * 1e3
  );
  try {
    const proxyActive = proxy !== void 0 && !isDirectRoute(proxy);
    if (proxyActive && !request.url.startsWith("https://")) {
      throw new Error("proxy egress requires an https upstream URL");
    }
    if (request.url.startsWith("https://") && (globalThis.fetch === NATIVE_FETCH || proxyActive)) {
      return await sendHttpsWithOpenCodeCiphers(
        request.url,
        request.headers,
        request.body,
        controller.signal,
        edge,
        void 0,
        proxy
      );
    }
    const init = buildEdgeFetchInit(
      {
        method: "POST",
        headers: request.headers,
        body: request.body,
        signal: controller.signal
      },
      edge
    );
    const response = await fetch(request.url, init);
    return {
      status: response.status,
      headers: response.headers,
      stream: bodyStreamOf(response.body)
    };
  } finally {
    clearTimeout(timer);
  }
}
var NATIVE_FETCH = globalThis.fetch;
function shapeBody(body, protocol, baseURL) {
  return prepareAnonymousBody(body, protocol, isV1Upstream(baseURL));
}
function anonymousUpstreams(lanes) {
  const v1 = V1_BASE.replace(/\/+$/, "");
  const primary = lanes.anonymous.replace(/\/+$/, "");
  if (primary === "" || primary.toLowerCase() === v1.toLowerCase()) {
    return [v1];
  }
  return [primary, v1];
}
function outcomeFor(status, error) {
  if (error !== void 0) {
    return "transport_error";
  }
  if (status >= 200 && status < 300) {
    return "success";
  }
  if (status === 401 || status === 403) {
    return "rejected";
  }
  if (status === 429) {
    return "quota_or_rate_limit";
  }
  if (status >= 500) {
    return "upstream_error";
  }
  return "request_error";
}
function parseRetryAfterHeader(headers, bodyText = "") {
  return parseRateLimitDelayMs(headers, bodyText);
}
function keyDisplayOf(key) {
  return keyDisplayId(key);
}
function buildAttemptRecord(metrics, params) {
  const success = params.error === void 0 && params.status >= 200 && params.status < 300;
  const record = {
    time: (/* @__PURE__ */ new Date()).toISOString(),
    request_id: params.requestID,
    model: params.model,
    tier: params.tier,
    attempt: params.attempt,
    key_id: params.keyID,
    channel: params.channel,
    anonymous: params.anonymous,
    proxy_node: params.proxyNode ?? "",
    status: params.status,
    duration_ms: params.durationMs,
    success,
    outcome: success ? "success" : outcomeFor(params.status, params.error)
  };
  metrics.recordAttempt({ ...record });
  return record;
}

// src/proxy/upstream-client.ts
var ANONYMOUS_CREDENTIAL = "public";

// src/proxy/anonymous-lane.ts
var sleep = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
function buildCooldownResponse(retryAfterSec, failure) {
  const isQuotaBody = /FreeUsageLimitError|GoUsageLimitError|rate_limit_error/i.test(failure?.body ?? "");
  if (failure !== void 0 && failure.body.trim() !== "" && (failure.status === 429 || isQuotaBody)) {
    const bytes2 = new TextEncoder().encode(failure.body);
    const trimmed = failure.body.trimStart();
    const contentType = trimmed.startsWith("{") || trimmed.startsWith("[") ? "application/json" : "text/plain; charset=utf-8";
    return {
      status: 429,
      headers: new Headers({
        "Content-Type": contentType,
        "Retry-After": String(retryAfterSec)
      }),
      stream: {
        async *[Symbol.asyncIterator]() {
          yield bytes2;
        }
      }
    };
  }
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      error: {
        message: "Upstream rate limit cooldown active. Retry later.",
        type: "rate_limit_error"
      }
    })
  );
  return {
    status: 429,
    headers: new Headers({
      "Content-Type": "application/json",
      "Retry-After": String(retryAfterSec)
    }),
    stream: {
      async *[Symbol.asyncIterator]() {
        yield bytes;
      }
    }
  };
}
async function attemptOpenCodeAnonymous(metrics, timeoutSeconds, baseURL, protocol, body, ids, requestID, model, edge, proxy) {
  const shaped = shapeBody(body, protocol, baseURL);
  const started = Date.now();
  let response;
  let error;
  try {
    response = await sendRequest(
      baseURL,
      protocol,
      shaped.shaped ? shaped.body : body,
      ids,
      ANONYMOUS_CREDENTIAL,
      timeoutSeconds,
      edge,
      proxy
    );
  } catch (caught) {
    error = caught instanceof Error ? caught : new Error(String(caught));
  }
  const durationMs = Date.now() - started;
  const status = response?.status ?? 0;
  const record = buildAttemptRecord(metrics, {
    requestID,
    model,
    tier: "zen",
    attempt: 1,
    keyID: "anonymous",
    channel: "anonymous",
    anonymous: true,
    proxyNode: proxy?.label ?? edge,
    status,
    durationMs,
    error
  });
  return {
    response,
    error,
    attempts: 1,
    records: [record],
    alias: shaped.alias,
    shaped: shaped.shaped
  };
}
var DEFAULT_PROXY_QUOTA_COOLDOWN_MS = 6e4;
var DEFAULT_PROXY_TRANSPORT_COOLDOWN_MS = 3e4;
async function runAnonymousLane(params) {
  const records = [];
  const unavailable = unavailableProxyOutcome(params.proxies);
  if (unavailable !== void 0) {
    return unavailable;
  }
  const attempt = params.attempt ?? attemptOpenCodeAnonymous;
  if (params.proxies.usableCount() === 0 && !params.proxies.allowsDirect()) {
    const cooldownMs = params.proxies.earliestCooldownRemainingMs();
    if (cooldownMs > 0) {
      return {
        response: buildCooldownResponse(
          Math.max(1, Math.ceil(cooldownMs / 1e3))
        ),
        error: void 0,
        attempts: 0,
        records: [],
        alias: "",
        shaped: false
      };
    }
  }
  const rawCandidates = anonymousUpstreams(
    params.upstream
  ).map((baseURL) => ({
    kind: "opencode",
    id: `opencode:${baseURL}|${params.model}`,
    baseURL
  }));
  let ready = rawCandidates.filter((c) => !params.breaker.isCooling(c.id));
  if (ready.length === 0) {
    const earliest = params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id);
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      const retryAfterSec = Math.max(1, Math.ceil(earliest / 1e3));
      const cooling = [...rawCandidates].sort(
        (a, b) => params.breaker.remainingMs(a.id) - params.breaker.remainingMs(b.id)
      )[0];
      const failure = cooling !== void 0 ? params.breaker.failureSnapshot(cooling.id) : void 0;
      params.logger?.warn("anonymous lane cooldown active", "upstream", {
        event: "anonymous_lane_cooldown",
        request_id: params.requestID,
        model: params.model,
        retry_after_s: retryAfterSec,
        candidates: rawCandidates.length,
        upstream_status: failure?.status ?? 0,
        upstream_kind: failure?.body ? /FreeUsageLimitError|GoUsageLimitError|rate_limit_error/.exec(failure.body)?.[0] ?? "unknown" : "unknown"
      });
      return {
        response: buildCooldownResponse(retryAfterSec, failure),
        error: void 0,
        attempts: 0,
        records: [],
        alias: "",
        shaped: false
      };
    }
    if (earliest > 0) {
      const waitMs = computeJitteredWaitMs(earliest);
      if (waitMs > 0) await sleep(waitMs);
    }
    ready = rawCandidates.filter((c) => !params.breaker.isCooling(c.id));
    if (ready.length === 0 && rawCandidates.length > 0) {
      const probe = params.breaker.order(rawCandidates, (c) => c.id)[0];
      if (probe !== void 0) ready = [probe];
    }
  }
  const attemptList = ready.slice(0, MAX_HOP_TRIES);
  const maxHops = attemptList.length > 0 ? MAX_HOP_TRIES - 1 : 0;
  let attempts = 0;
  let nonQuotaRotations = 0;
  const failedCandidates = /* @__PURE__ */ new Set();
  const guarded = await params.guard.executeWithGuard(async (lane, hopAttempt) => {
    const activeIDs = hopAttempt === 1 ? params.ids : lane.ids;
    const candidate = attemptList.length > 0 ? attemptList[(hopAttempt - 1) % attemptList.length] : void 0;
    if (candidate === void 0) {
      return {
        status: 502,
        bodyPreview: "",
        value: {
          response: void 0,
          error: new Error("no anonymous lanes"),
          attempts: 0,
          records: [],
          alias: "",
          shaped: false
        }
      };
    }
    const route = params.proxies.next();
    const result = await attempt(
      params.metrics,
      params.timeoutSeconds,
      candidate.baseURL,
      params.protocol,
      params.body,
      activeIDs,
      params.requestID,
      params.model,
      lane.edge,
      route
    );
    attempts += result.attempts;
    records.push(...result.records);
    if (result.response !== void 0 && result.response.status < 300) {
      params.breaker.recordSuccess(candidate.id, result.response.headers);
      return { status: result.response.status, bodyPreview: "", value: result };
    }
    const peeked = result.response !== void 0 ? await peekErrorBody(result.response.stream) : void 0;
    const errorBody = peeked?.text ?? "";
    const updatedResult = result.response !== void 0 && peeked !== void 0 ? { ...result, response: { ...result.response, stream: peeked.stream } } : result;
    const status = updatedResult.response?.status ?? 0;
    const quotaHit = isQuotaWall(status, errorBody);
    const proxyRoute = route !== void 0 && !isDirectRoute(route) ? route : void 0;
    const shouldCooldown = quotaHit || status === 401 || status === 403 || status === 404 || status >= 500 || status === 0;
    let recordedCooldownMs = 0;
    const proxyQuotaFailure = quotaHit && proxyRoute !== void 0;
    const proxyTransportFailure = !quotaHit && status === 0 && proxyRoute !== void 0;
    const proxyScopedFailure = proxyQuotaFailure || proxyTransportFailure;
    if (shouldCooldown && (proxyScopedFailure || !failedCandidates.has(candidate.id))) {
      if (proxyQuotaFailure) {
        const requestedMs = parseRateLimitDelayMs(
          updatedResult.response?.headers,
          errorBody
        );
        recordedCooldownMs = Math.min(
          Math.max(requestedMs || DEFAULT_PROXY_QUOTA_COOLDOWN_MS, 1e3),
          MAX_COOLDOWN_MS
        );
        params.proxies.markQuotaBurned(proxyRoute, recordedCooldownMs);
      } else if (proxyTransportFailure) {
        recordedCooldownMs = DEFAULT_PROXY_TRANSPORT_COOLDOWN_MS;
        params.proxies.markQuotaBurned(proxyRoute, recordedCooldownMs);
      } else {
        failedCandidates.add(candidate.id);
        params.breaker.recordFailure(candidate.id, status, updatedResult.response?.headers, errorBody);
        recordedCooldownMs = params.breaker.remainingMs(candidate.id);
      }
    }
    params.logger?.warn("anonymous upstream attempt failed", "upstream", {
      event: "anonymous_attempt_failed",
      request_id: params.requestID,
      attempt: hopAttempt,
      model: params.model,
      candidate: candidate.baseURL,
      edge: lane.edge,
      proxy: route?.label ?? "",
      status,
      quota_wall: quotaHit,
      retry_after_ms: parseRateLimitDelayMs(
        updatedResult.response?.headers,
        errorBody
      ),
      cooldown_ms: recordedCooldownMs,
      error: updatedResult.error?.message,
      body_preview: errorBody.replace(/\s+/g, " ").slice(0, 300)
    });
    if (proxyScopedFailure) {
      const exhausted = params.proxies.usableCount() === 0 && !params.proxies.allowsDirect();
      if (exhausted) {
        return {
          status: 503,
          bodyPreview: "",
          value: updatedResult
        };
      }
    }
    let rotateNonQuota = false;
    if (!quotaHit && !proxyTransportFailure && (shouldCooldown || status === 400)) {
      nonQuotaRotations += 1;
      rotateNonQuota = nonQuotaRotations < Math.max(1, attemptList.length);
    }
    const hop = quotaHit || proxyTransportFailure || rotateNonQuota;
    return {
      status: hop ? 429 : status,
      bodyPreview: hop ? quotaHit ? errorBody || "QuotaExceeded" : errorBody : errorBody,
      burnEdge: quotaHit,
      value: updatedResult
    };
  }, maxHops);
  const final = guarded.value;
  let finalResponse = final.response;
  if (finalResponse !== void 0 && finalResponse.status === 429 && !finalResponse.headers.has("retry-after")) {
    const retryMs = Math.max(
      params.breaker.earliestCooldownMs(rawCandidates, (c) => c.id),
      params.proxies.earliestCooldownRemainingMs()
    );
    if (retryMs > 0) {
      const headers = new Headers(finalResponse.headers);
      headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1e3))));
      finalResponse = { ...finalResponse, headers };
    }
  }
  return {
    response: finalResponse,
    error: finalResponse !== void 0 && finalResponse.status < 300 ? void 0 : final.error,
    attempts,
    records,
    alias: final.alias,
    shaped: final.shaped,
    upstreamProtocol: final.upstreamProtocol ?? params.protocol
  };
}

// src/proxy/attempt-runner.ts
var sleep2 = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
var AttemptRunner = class {
  constructor(pools, upstream, maxAttempts, timeoutSeconds, logger, metrics, cooldownSeconds = 15, proxies = new ProxyPool([])) {
    this.pools = pools;
    this.upstream = upstream;
    this.maxAttempts = maxAttempts;
    this.timeoutSeconds = timeoutSeconds;
    this.logger = logger;
    this.metrics = metrics;
    this.cooldownSeconds = cooldownSeconds;
    this.proxies = proxies;
  }
  pools;
  upstream;
  maxAttempts;
  timeoutSeconds;
  logger;
  metrics;
  cooldownSeconds;
  proxies;
  guard = new UnlimitedGuard(DEFAULT_AAAA_POOL, "gateway");
  breaker = new CandidateCircuitBreaker();
  // runTier tries the keys of one tier until one of them succeeds.
  async runTier(tier, routeProtocol, body, ids, requestID, model) {
    const pool = this.pools[tier];
    const records = [];
    const unavailable = unavailableProxyOutcome(this.proxies);
    if (unavailable !== void 0) {
      return unavailable;
    }
    if (pool.isEmpty()) {
      return {
        response: void 0,
        error: new Error(`no ${tier} nodes configured`),
        attempts: 0,
        records,
        alias: "",
        shaped: false
      };
    }
    let earliest = pool.earliestCooldownRemainingMs();
    if (earliest > 0 && earliest <= MAX_BOUNDED_WAIT_MS) {
      const waitMs = computeJitteredWaitMs(earliest);
      if (waitMs > 0) await sleep2(waitMs);
      earliest = pool.earliestCooldownRemainingMs();
    }
    if (earliest > MAX_BOUNDED_WAIT_MS) {
      return {
        response: buildCooldownResponse(Math.max(1, Math.ceil(earliest / 1e3))),
        error: void 0,
        attempts: 0,
        records,
        alias: "",
        shaped: false
      };
    }
    const baseURL = tierBaseURL(this.upstream, tier);
    const cursor = pool.cursorFor(ids.session);
    const shaped = shapeBody(body, routeProtocol, baseURL);
    const sendBody = shaped.shaped ? shaped.body : body;
    const triedKeyIds = /* @__PURE__ */ new Set();
    const attemptCap = Math.min(this.maxAttempts, pool.size());
    let attempts = 0;
    let lastResponse;
    let lastError;
    while (attempts < attemptCap) {
      const node = cursor.next();
      if (node === void 0 || triedKeyIds.has(node.id)) break;
      if (attempts > 0 && node.cooldownUntil > Date.now()) break;
      triedKeyIds.add(node.id);
      attempts += 1;
      const started = Date.now();
      let response;
      let error;
      const lane = this.guard.current();
      const route = this.proxies.next();
      try {
        response = await sendRequest(
          baseURL,
          routeProtocol,
          sendBody,
          ids,
          node.key,
          this.timeoutSeconds,
          lane.edge,
          route
        );
      } catch (caught) {
        error = caught instanceof Error ? caught : new Error(String(caught));
      }
      const durationMs = Date.now() - started;
      const status = response?.status ?? 0;
      const keyID = keyDisplayOf(node.key);
      const record = buildAttemptRecord(this.metrics, {
        requestID,
        model,
        tier,
        attempt: attempts,
        keyID,
        channel: "key",
        anonymous: false,
        proxyNode: route?.label ?? lane.edge,
        status,
        durationMs,
        error
      });
      records.push(record);
      if (record.success) {
        pool.markSuccess(node);
        if (shouldProactivelyCooldown(response?.headers)) {
          const resetMs = parseRateLimitDelayMs(response?.headers) || this.cooldownSeconds * 1e3;
          pool.markCooldown(node, resetMs);
        }
        return { response, error: void 0, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
      }
      const peeked = response !== void 0 ? await peekErrorBody(response.stream) : void 0;
      const errorBody = peeked?.text ?? "";
      if (response !== void 0 && peeked !== void 0) {
        response = { ...response, stream: peeked.stream };
      }
      const quotaHit = isQuotaWall(status, errorBody);
      if (response !== void 0 && isNonRetryableClientResponse(status) && !quotaHit) {
        this.logger.debug("upstream rejected a non-retryable request", "upstream", {
          event: "attempt_rejected",
          request_id: requestID,
          attempt: attempts,
          tier,
          key_id: keyID,
          status,
          duration_ms: durationMs
        });
        return { response, error: void 0, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
      }
      if (status === 429 || quotaHit) this.guard.hop(void 0, true);
      pool.markFailure(node, quotaHit ? 429 : status, parseRetryAfterHeader(response?.headers, errorBody), this.cooldownSeconds);
      lastResponse = response;
      lastError = error;
    }
    if (lastResponse !== void 0 && lastResponse.status === 429 && !lastResponse.headers.has("retry-after")) {
      const retryMs = pool.earliestCooldownRemainingMs();
      if (retryMs > 0) {
        const headers = new Headers(lastResponse.headers);
        headers.set("retry-after", String(Math.max(1, Math.ceil(retryMs / 1e3))));
        lastResponse = { ...lastResponse, headers };
      }
    }
    return { response: lastResponse, error: lastError, attempts, records, alias: shaped.alias, shaped: shaped.shaped };
  }
  // runAnonymous tries the anonymous OpenCode lanes across any protocol.
  async runAnonymous(protocol, body, ids, requestID, model) {
    return runAnonymousLane({
      guard: this.guard,
      breaker: this.breaker,
      upstream: this.upstream,
      metrics: this.metrics,
      logger: this.logger,
      timeoutSeconds: this.timeoutSeconds,
      protocol,
      body,
      ids,
      requestID,
      model,
      proxies: this.proxies
    });
  }
};

// src/proxy/free-proxy-tester.ts
var DEFAULT_FREE_PROXY_PROBE_URL = "https://opencode.ai/";
async function defaultProbe(target, signal) {
  const response = await sendHttpsWithOpenCodeCiphers(
    DEFAULT_FREE_PROXY_PROBE_URL,
    new Headers({ accept: "*/*" }),
    "",
    signal,
    "",
    void 0,
    target
  );
  const stream = response.stream;
  stream.destroy?.();
}
function probeOnce(probe, target, timeoutMs) {
  const controller = new AbortController();
  return new Promise((resolve3, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      if (error === void 0) {
        resolve3();
      } else {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    const timer = setTimeout(() => {
      controller.abort();
      finish(new Error("proxy test timed out"));
    }, timeoutMs);
    Promise.resolve().then(() => probe(target, controller.signal)).then(
      () => finish(),
      (error) => finish(error)
    );
  });
}
async function testFreeProxyCandidates(candidates, options) {
  const probe = options.probe ?? defaultProbe;
  const timeoutMs = Math.max(1, Math.floor(options.timeoutMs));
  const concurrency = Math.max(1, Math.floor(options.concurrency));
  const maxActive = Math.max(1, Math.floor(options.maxActive));
  const targets = [];
  const seen = /* @__PURE__ */ new Set();
  for (const candidate of candidates) {
    let target;
    try {
      target = parseProxyUrl(candidate);
    } catch {
      continue;
    }
    if (target === void 0) {
      continue;
    }
    const key = `${target.scheme}://${target.hostname}:${target.port}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    targets.push(target);
  }
  let cursor = 0;
  const working = [];
  let tested = 0;
  let failed = 0;
  const worker = async () => {
    for (; ; ) {
      if (working.length >= maxActive || cursor >= targets.length) {
        return;
      }
      const target = targets[cursor];
      cursor += 1;
      tested += 1;
      try {
        await probeOnce(probe, target, timeoutMs);
        if (working.length < maxActive) {
          working.push(target);
        }
      } catch {
        failed += 1;
      }
    }
  };
  const workers = Math.min(concurrency, targets.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return { working: working.slice(0, maxActive), tested, failed };
}

// src/proxy/free-proxy-provider.ts
var DEFAULT_SCHEDULER = {
  setInterval(callback, ms) {
    const timer = globalThis.setInterval(() => {
      void callback();
    }, ms);
    timer.unref?.();
    return timer;
  },
  clearInterval(handle) {
    if (handle !== void 0) {
      globalThis.clearInterval(handle);
    }
  }
};
var FreeProxyProvider = class {
  #config;
  #pool;
  #logger;
  #scheduler;
  #fetchImpl;
  #probe;
  #timer;
  #running = false;
  #generation = 0;
  constructor(options) {
    this.#config = options.config;
    this.#pool = options.pool;
    this.#logger = options.logger;
    this.#scheduler = options.scheduler ?? DEFAULT_SCHEDULER;
    this.#fetchImpl = options.fetchImpl;
    this.#probe = options.probe;
  }
  // start performs the initial refresh and schedules the following ones. A
  // disabled provider clears any dynamic set and never schedules a timer.
  async start() {
    if (!this.#config.enabled) {
      this.stop();
      return;
    }
    if (this.#timer !== void 0) {
      return;
    }
    const generation = ++this.#generation;
    await this.refresh();
    if (generation !== this.#generation || !this.#config.enabled) {
      return;
    }
    if (this.#timer !== void 0) {
      return;
    }
    this.#timer = this.#scheduler.setInterval(
      () => this.refresh(),
      Math.max(1, this.#config.refresh_seconds) * 1e3
    );
  }
  // stop ends the refresh timer and removes every dynamic target. Static
  // proxies stay in the pool. Cancelling the generation makes an in-flight
  // refresh discard its result instead of installing routes after stop.
  stop() {
    this.#generation += 1;
    if (this.#timer !== void 0) {
      this.#scheduler.clearInterval(this.#timer);
      this.#timer = void 0;
    }
    this.#pool.setDynamicTargets([]);
  }
  // refresh runs one fetch/filter/test cycle and swaps the working proxies into
  // the pool. Concurrent refreshes are skipped.
  async refresh() {
    if (!this.#config.enabled || this.#running) {
      return;
    }
    this.#running = true;
    const generation = this.#generation;
    try {
      const config = this.#config;
      const urls = buildFreeProxySourceUrls(config.sources, config.countries);
      if (urls.length === 0) {
        this.#logger.warn("free proxy refresh failed", "proxy", {
          event: "free_proxies_refresh_failed",
          error: "no allowed free proxy sources configured"
        });
        return;
      }
      const results = await Promise.allSettled(
        urls.map(async (url) => {
          const format = freeProxySourceFormat(url);
          if (format === void 0) {
            throw new Error("free proxy source URL is not allowed");
          }
          const text = await fetchFreeProxySource(url, {
            timeoutMs: config.test_timeout_ms,
            ...this.#fetchImpl !== void 0 ? { fetchImpl: this.#fetchImpl } : {}
          });
          const defaultProtocol = defaultProtocolForSource(url);
          const country = countryForSource(url);
          return extractFreeProxyUrls(text, {
            protocols: config.protocols,
            countries: config.countries,
            maxCandidates: config.max_candidates,
            format,
            ...defaultProtocol !== void 0 ? { defaultProtocol } : {},
            ...country !== void 0 ? { country } : {}
          });
        })
      );
      const errors = [];
      const lists = [];
      for (const result of results) {
        if (result.status === "rejected") {
          errors.push(
            result.reason instanceof Error ? result.reason.message : String(result.reason)
          );
          continue;
        }
        lists.push(result.value);
      }
      if (errors.length === results.length) {
        throw new Error(errors[0] ?? "all free proxy sources failed");
      }
      const limit = Math.max(0, Math.floor(config.max_candidates));
      const candidates = mergeFreeProxyCandidates(lists, limit);
      if (errors.length > 0) {
        this.#logger.warn("some free proxy sources failed", "proxy", {
          event: "free_proxies_source_failed",
          failed_sources: errors.length,
          source_count: urls.length,
          error: errors[0]
        });
      }
      const tested = await testFreeProxyCandidates(candidates, {
        timeoutMs: config.test_timeout_ms,
        concurrency: config.test_concurrency,
        maxActive: config.max_active,
        ...this.#probe !== void 0 ? { probe: this.#probe } : {}
      });
      if (generation !== this.#generation) {
        return;
      }
      this.#pool.setDynamicTargets(tested.working);
      this.#logger.info("free proxies refreshed", "proxy", {
        event: "free_proxies_refreshed",
        sources: urls.length,
        candidates: candidates.length,
        tested: tested.tested,
        failed: tested.failed,
        working: tested.working.length
      });
    } catch (error) {
      if (generation === this.#generation) {
        this.#logger.warn("free proxy refresh failed", "proxy", {
          event: "free_proxies_refresh_failed",
          error: error instanceof Error ? error.message : String(error)
        });
      }
    } finally {
      this.#running = false;
    }
  }
};

// src/telemetry/logger.ts
var SENSITIVE_KEYS = ["password", "authorization", "cookie", "secret"];
var LEVEL_ORDER = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};
var Logger = class {
  constructor(broker) {
    this.broker = broker;
  }
  broker;
  level = "info";
  redactor = new SecretRedactor();
  // setLevel changes the minimum level the logger emits.
  setLevel(level) {
    this.level = level;
  }
  // currentLevel reports the minimum level the logger emits.
  currentLevel() {
    return this.level;
  }
  // replaceSecrets sets the secrets the logger masks out of its output.
  replaceSecrets(secrets) {
    this.redactor.replace(secrets);
  }
  // redact masks the configured secrets out of a text.
  redact(text) {
    return this.redactor.redact(text);
  }
  debug(message, component, fields) {
    this.write("debug", message, component, fields);
  }
  info(message, component, fields) {
    this.write("info", message, component, fields);
  }
  warn(message, component, fields) {
    this.write("warn", message, component, fields);
  }
  error(message, component, fields) {
    this.write("error", message, component, fields);
  }
  write(level, message, component, fields) {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) {
      return;
    }
    const redactedMessage = this.redact(message);
    const safeFields = {};
    for (const [key, value] of Object.entries(fields ?? {})) {
      if (key === "component") {
        continue;
      }
      safeFields[key] = this.sanitizeValue(key, value);
    }
    const event = {
      sequence: 0,
      time: (/* @__PURE__ */ new Date()).toISOString(),
      level,
      message: redactedMessage,
      component,
      fields: safeFields
    };
    const line = JSON.stringify({
      time: event.time,
      level: level.toUpperCase(),
      msg: redactedMessage,
      component,
      ...safeFields
    });
    process.stdout.write(`${line}
`);
    this.broker.publish(event);
  }
  // sanitizeValue masks the sensitive keys and redacts every string value.
  sanitizeValue(key, value) {
    if (isSensitiveKey(key)) {
      return "***";
    }
    if (typeof value === "string") {
      return this.redact(value);
    }
    if (value instanceof Error) {
      return this.redact(value.message);
    }
    return value;
  }
};
function isSensitiveKey(key) {
  const lower = key.toLowerCase();
  return SENSITIVE_KEYS.some((hint) => lower.includes(hint));
}

// src/telemetry/log-broker.ts
var MIN_RING_SIZE = 100;
var LogBroker = class {
  constructor(capacity) {
    this.capacity = capacity;
    this.capacity = clampCapacity(capacity);
  }
  capacity;
  buffer = [];
  next = 0;
  subscribers = /* @__PURE__ */ new Map();
  changeListeners = /* @__PURE__ */ new Set();
  nextSubscriber = 0;
  // onChange registers a listener invoked whenever a log event is published.
  onChange(listener) {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }
  // resize changes the ring size, keeping the newest events.
  resize(capacity) {
    const next = clampCapacity(capacity);
    if (next === this.capacity) {
      return;
    }
    this.capacity = next;
    if (this.buffer.length > next) {
      this.buffer = this.buffer.slice(this.buffer.length - next);
    }
  }
  // publish stores an event and offers it to every subscriber.
  publish(event) {
    this.next += 1;
    const published = { ...event, sequence: this.next };
    this.buffer.push(published);
    if (this.buffer.length > this.capacity) {
      this.buffer.shift();
    }
    for (const subscriber of [...this.subscribers.values()]) {
      subscriber(published);
    }
    for (const listener of this.changeListeners) {
      listener();
    }
  }
  // recent returns the events after a cursor, oldest first, trimmed to the
  // newest limit. It reports a gap when the cursor is older than the oldest
  // retained event.
  recent(after, limit) {
    const first = this.buffer[0];
    const oldest = first?.sequence ?? 0;
    const gap = after > 0 && oldest > 0 && after + 1 < oldest;
    const events = this.buffer.filter((event) => event.sequence > after);
    const effective = limit < 1 || limit > events.length ? events.length : limit;
    return { events: events.slice(events.length - effective), gap };
  }
  // subscribe registers a live subscriber and returns the function that
  // removes it again.
  subscribe(subscriber) {
    const id = this.nextSubscriber;
    this.nextSubscriber += 1;
    this.subscribers.set(id, subscriber);
    return () => {
      this.subscribers.delete(id);
    };
  }
  // size reports how many events the ring holds.
  size() {
    return this.buffer.length;
  }
  // exportState serializes the buffer and sequence counter for persistence.
  exportState() {
    return {
      next: this.next,
      buffer: [...this.buffer]
    };
  }
  // restoreState rehydrates log events and monotonic sequence counter.
  restoreState(state) {
    if (!state || typeof state !== "object") {
      return;
    }
    if (typeof state.next === "number" && Number.isFinite(state.next)) {
      this.next = Math.max(0, Math.trunc(state.next));
    }
    if (Array.isArray(state.buffer)) {
      this.buffer = state.buffer.slice(-this.capacity);
    }
  }
};
function clampCapacity(capacity) {
  if (!Number.isFinite(capacity) || capacity < MIN_RING_SIZE) {
    return MIN_RING_SIZE;
  }
  return Math.trunc(capacity);
}

// src/telemetry/metric-types.ts
var LATENCY_BOUNDS = [
  50,
  100,
  250,
  500,
  1e3,
  2500,
  5e3,
  1e4,
  3e4,
  6e4
];
var RECENT_REQUEST_CAPACITY = 1e4;
var RECENT_ATTEMPT_CAPACITY = 2e4;
var RECENT_OUTPUT_LIMIT = 500;
function emptyTokenCounts() {
  return {
    input_tokens: 0,
    output_tokens: 0,
    cached_tokens: 0,
    reasoning_tokens: 0,
    total_tokens: 0
  };
}
function emptyUsagePeriod() {
  return {
    requests: 0,
    reported: 0,
    coverage: 0,
    tokens: emptyTokenCounts(),
    models: {},
    tiers: {},
    sessions: {},
    server_keys: {}
  };
}
function emptyAttemptCounts() {
  return { total: 0, success: 0, failed: 0 };
}
function emptyAttemptAggregate() {
  return {
    ...emptyAttemptCounts(),
    success_rate: 0,
    tiers: {},
    channels: {},
    keys: {}
  };
}

// src/telemetry/metric-helpers.ts
function addTokens(target, usage) {
  if ("inputTokens" in usage) {
    target.input_tokens += usage.inputTokens;
    target.output_tokens += usage.outputTokens;
    target.cached_tokens += usage.cachedInputTokens;
    target.reasoning_tokens += usage.reasoningTokens;
    target.total_tokens += usage.totalTokens;
    return;
  }
  target.input_tokens += usage.input_tokens;
  target.output_tokens += usage.output_tokens;
  target.cached_tokens += usage.cached_tokens;
  target.reasoning_tokens += usage.reasoning_tokens;
  target.total_tokens += usage.total_tokens;
}
function mergeCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    target[key] = (target[key] ?? 0) + value;
  }
}
function mergeTokenCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = emptyTokens());
    addTokens(entry, value);
  }
}
function mergeServerKeyUsage(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = {
      requests: 0,
      token_counts: emptyTokens()
    });
    entry.requests += value.requests;
    addTokens(entry.token_counts, value.token_counts);
  }
}
function emptyTokens() {
  return {
    input_tokens: 0,
    output_tokens: 0,
    cached_tokens: 0,
    reasoning_tokens: 0,
    total_tokens: 0
  };
}
function histogramIndex(milliseconds) {
  for (let i = 0; i < LATENCY_BOUNDS.length; i += 1) {
    const bound = LATENCY_BOUNDS[i];
    if (bound !== void 0 && milliseconds <= bound) {
      return i;
    }
  }
  return LATENCY_BOUNDS.length;
}
function histogramPercentile(histogram, percentile) {
  let total = 0;
  for (const count of histogram) {
    total += count;
  }
  if (total === 0) {
    return 0;
  }
  const target = Math.ceil(total * percentile);
  let seen = 0;
  for (let i = 0; i < histogram.length; i += 1) {
    seen += histogram[i] ?? 0;
    if (seen >= target) {
      const bound = LATENCY_BOUNDS[i];
      return bound === void 0 ? (LATENCY_BOUNDS[LATENCY_BOUNDS.length - 1] ?? 0) + 1 : bound;
    }
  }
  return (LATENCY_BOUNDS[LATENCY_BOUNDS.length - 1] ?? 0) + 1;
}
function trim(buffer, capacity) {
  while (buffer.length > capacity) {
    buffer.shift();
  }
}
function minuteStamp() {
  return Math.floor(Date.now() / 6e4) * 6e4;
}
function minuteStampIndex(minute, count) {
  return Math.floor(minute / 6e4) % count;
}

// src/telemetry/metrics.ts
var BUCKET_COUNT = 60;
function emptyBucket(minute) {
  return {
    minute,
    total: 0,
    success: 0,
    errors: 0,
    duration: 0,
    histogram: new Array(LATENCY_BOUNDS.length + 1).fill(0),
    endpoints: {},
    models: {},
    tiers: {},
    statuses: {},
    usageRequests: 0,
    usage_reported: 0,
    tokens: emptyTokenCounts(),
    usageModels: {},
    usageTiers: {},
    usageSessions: {},
    usageKeys: {}
  };
}
function emptyAttemptBucket(minute) {
  return { minute, aggregate: emptyAttemptAggregate() };
}
var Metrics = class {
  started_at = Date.now();
  active = 0;
  active_streams = 0;
  total = 0;
  success = 0;
  errors = 0;
  buckets = [];
  attemptBuckets = [];
  lifetimeUsage = emptyUsagePeriod();
  attemptLifetime = emptyAttemptAggregate();
  recentRequests = [];
  recentAttempts = [];
  lifetimeModels = {};
  changeListeners = /* @__PURE__ */ new Set();
  // onChange registers a listener invoked whenever metrics change.
  onChange(listener) {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }
  notifyChange() {
    for (const listener of this.changeListeners) {
      listener();
    }
  }
  get started() {
    if (this.started_at <= 0 || this.started_at < 16e11) {
      this.started_at = Date.now();
    }
    return this.started_at;
  }
  constructor() {
    for (let i = 0; i < BUCKET_COUNT; i++) {
      this.buckets.push(emptyBucket(0));
      this.attemptBuckets.push(emptyAttemptBucket(0));
    }
  }
  // enter counts a request that is in flight.
  enter() {
    this.active += 1;
  }
  // leave counts a request that finished.
  leave() {
    this.active -= 1;
  }
  // enterStream counts a stream that is in flight.
  enterStream() {
    this.active_streams += 1;
  }
  // leaveStream counts a stream that finished.
  leaveStream() {
    this.active_streams -= 1;
  }
  // record folds one finished request into the metrics.
  record(endpoint, status, duration_ms, meta) {
    const succeeded = requestSucceeded(status, meta);
    this.total += 1;
    if (succeeded) {
      this.success += 1;
    } else {
      this.errors += 1;
    }
    const minute = minuteStamp();
    const bucket = this.bucket(minute);
    bucket.total += 1;
    if (succeeded) {
      bucket.success += 1;
    } else {
      bucket.errors += 1;
    }
    const ms = Math.max(Math.trunc(duration_ms), 0);
    bucket.duration += ms;
    const index = histogramIndex(ms);
    bucket.histogram[index] = (bucket.histogram[index] ?? 0) + 1;
    bucket.endpoints[endpoint] = (bucket.endpoints[endpoint] ?? 0) + 1;
    const statusKey = String(status);
    bucket.statuses[statusKey] = (bucket.statuses[statusKey] ?? 0) + 1;
    if (meta === void 0) {
      this.notifyChange();
      return;
    }
    this.recentRequests.push({
      time: (/* @__PURE__ */ new Date()).toISOString(),
      request_id: meta.request,
      session: meta.session,
      server_key_id: meta.serverKeyId,
      model: meta.model,
      tier: meta.tier,
      key_id: meta.keyId,
      channel: meta.channel,
      anonymous: meta.anonymous,
      proxy_node: meta.proxy,
      attempts: meta.attempts,
      status,
      duration_ms,
      success: succeeded,
      outcome: meta.outcome
    });
    trim(this.recentRequests, RECENT_REQUEST_CAPACITY);
    this.recordUsage(bucket, meta);
    this.notifyChange();
  }
  // recordUsage folds a request's usage into the bucket and the lifetime.
  recordUsage(bucket, meta) {
    if (meta.model !== "") {
      bucket.models[meta.model] = (bucket.models[meta.model] ?? 0) + 1;
      this.lifetimeModels[meta.model] = (this.lifetimeModels[meta.model] ?? 0) + 1;
    }
    if (meta.tier === "") {
      return;
    }
    bucket.tiers[meta.tier] = (bucket.tiers[meta.tier] ?? 0) + 1;
    bucket.usageRequests += 1;
    this.lifetimeUsage.requests += 1;
    if (meta.usageReported) {
      bucket.usage_reported += 1;
      this.lifetimeUsage.reported += 1;
    }
    if (meta.usage === void 0) {
      return;
    }
    addTokens(bucket.tokens, meta.usage);
    addTokens(this.lifetimeUsage.tokens, meta.usage);
    addTokens(
      bucket.usageModels[meta.model] ?? (bucket.usageModels[meta.model] = emptyTokenCounts()),
      meta.usage
    );
    addTokens(
      bucket.usageTiers[meta.tier] ?? (bucket.usageTiers[meta.tier] = emptyTokenCounts()),
      meta.usage
    );
    if (meta.session !== "") {
      addTokens(
        bucket.usageSessions[meta.session] ?? (bucket.usageSessions[meta.session] = emptyTokenCounts()),
        meta.usage
      );
    }
    const keyID = meta.serverKeyId;
    if (keyID === "") {
      return;
    }
    const usage = bucket.usageKeys[keyID] ?? (bucket.usageKeys[keyID] = {
      requests: 0,
      token_counts: emptyTokenCounts()
    });
    usage.requests += 1;
    addTokens(usage.token_counts, meta.usage);
    const lifetime = this.lifetimeUsage.server_keys[keyID] ?? (this.lifetimeUsage.server_keys[keyID] = {
      requests: 0,
      token_counts: emptyTokenCounts()
    });
    lifetime.requests += 1;
    addTokens(lifetime.token_counts, meta.usage);
  }
  // recordAttempt folds one upstream attempt into the metrics.
  recordAttempt(attempt) {
    const minute = minuteStamp();
    const bucket = this.attemptBucket(minute);
    const aggregate = bucket.aggregate;
    aggregate.total += 1;
    if (attempt.success) {
      aggregate.success += 1;
    } else {
      aggregate.failed += 1;
    }
    countAttempt(aggregate.tiers, attempt.tier || "unknown", attempt.success);
    countAttempt(
      aggregate.channels,
      attempt.channel || "unknown",
      attempt.success
    );
    countAttempt(aggregate.keys, attempt.key_id || "unknown", attempt.success);
    aggregate.success_rate = aggregate.total > 0 ? aggregate.success / aggregate.total : 0;
    this.attemptLifetime.total += 1;
    if (attempt.success) {
      this.attemptLifetime.success += 1;
    } else {
      this.attemptLifetime.failed += 1;
    }
    this.attemptLifetime.success_rate = this.attemptLifetime.total > 0 ? this.attemptLifetime.success / this.attemptLifetime.total : 0;
    this.recentAttempts.push(attempt);
    trim(this.recentAttempts, RECENT_ATTEMPT_CAPACITY);
    this.notifyChange();
  }
  // serverKeyUsage returns the lifetime and the last-hour usage of the local
  // server keys.
  serverKeyUsage() {
    const window = {};
    for (const bucket of this.buckets) {
      if (bucket.minute === 0) {
        continue;
      }
      mergeServerKeyUsage(window, bucket.usageKeys);
    }
    return {
      lifetime: this.lifetimeUsage.server_keys,
      last_hour: window
    };
  }
  // snapshot returns the whole metrics state.
  snapshot() {
    const now = Date.now();
    const series = [];
    const endpoints = {};
    const models = {};
    const tiers = {};
    const statuses = {};
    const windowUsage = emptyUsagePeriod();
    let total = 0;
    let success = 0;
    let errors = 0;
    let duration = 0;
    const histogram = new Array(LATENCY_BOUNDS.length + 1).fill(0);
    for (let offset = BUCKET_COUNT - 1; offset >= 0; offset -= 1) {
      const minute = minuteStamp() - offset * 6e4;
      const bucket = this.bucketFor(minute);
      series.unshift({
        minute: new Date(minute).toISOString(),
        total: bucket.total,
        success: bucket.success,
        errors: bucket.errors,
        input_tokens: bucket.tokens.input_tokens,
        output_tokens: bucket.tokens.output_tokens,
        cached_tokens: bucket.tokens.cached_tokens,
        reasoning_tokens: bucket.tokens.reasoning_tokens,
        total_tokens: bucket.tokens.total_tokens,
        usage_reported: bucket.usage_reported
      });
      total += bucket.total;
      success += bucket.success;
      errors += bucket.errors;
      duration += bucket.duration;
      for (let i = 0; i < histogram.length; i += 1) {
        histogram[i] = (histogram[i] ?? 0) + (bucket.histogram[i] ?? 0);
      }
      mergeCounts(endpoints, bucket.endpoints);
      mergeCounts(models, bucket.models);
      mergeCounts(tiers, bucket.tiers);
      mergeCounts(statuses, bucket.statuses);
      windowUsage.requests += bucket.usageRequests;
      windowUsage.reported += bucket.usage_reported;
      addTokens(windowUsage.tokens, bucket.tokens);
      mergeTokenCounts(windowUsage.models, bucket.usageModels);
      mergeTokenCounts(windowUsage.tiers, bucket.usageTiers);
      mergeTokenCounts(windowUsage.sessions, bucket.usageSessions);
      mergeServerKeyUsage(windowUsage.server_keys, bucket.usageKeys);
    }
    windowUsage.coverage = windowUsage.requests > 0 ? windowUsage.reported / windowUsage.requests : 0;
    const cutoff = now - 60 * 60 * 1e3;
    const requests = this.recentRequests.filter(
      (entry) => Date.parse(entry.time) >= cutoff
    );
    const attempts = this.recentAttempts.filter(
      (entry) => Date.parse(entry.time) >= cutoff
    );
    const effectiveRequests = requests.length > 0 ? requests.slice(-RECENT_OUTPUT_LIMIT) : this.recentRequests.slice(-RECENT_OUTPUT_LIMIT);
    const effectiveAttempts = attempts.length > 0 ? attempts.slice(-RECENT_OUTPUT_LIMIT) : this.recentAttempts.slice(-RECENT_OUTPUT_LIMIT);
    if (Object.keys(models).length === 0 && Object.keys(this.lifetimeModels).length > 0) {
      Object.assign(models, this.lifetimeModels);
    }
    const usage = {
      lifetime: this.lifetimeUsage,
      last_hour: windowUsage
    };
    const upstream = {
      lifetime: this.attemptLifetime,
      last_hour: this.attemptAggregate(),
      requests: effectiveRequests,
      recent: effectiveAttempts
    };
    return {
      started_at: new Date(this.started).toISOString(),
      uptime_seconds: Math.trunc((now - this.started) / 1e3),
      active_requests: this.active,
      active_streams: this.active_streams,
      lifetime: this.lifetimeSummary(),
      last_hour: {
        total,
        success,
        errors,
        success_rate: total > 0 ? success / total : 0,
        average_ms: total > 0 ? duration / total : 0,
        p50_ms: histogramPercentile(histogram, 0.5),
        p95_ms: histogramPercentile(histogram, 0.95),
        p99_ms: histogramPercentile(histogram, 0.99)
      },
      series,
      endpoints,
      models,
      tiers,
      statuses,
      usage,
      upstream
    };
  }
  // lifetimeSummary returns the lifetime counters. It carries no latency
  // fields, because the lifetime has no single latency distribution.
  lifetimeSummary() {
    return {
      total: this.total,
      success: this.success,
      errors: this.errors,
      success_rate: this.total > 0 ? this.success / this.total : 0,
      average_ms: 0,
      p50_ms: 0,
      p95_ms: 0,
      p99_ms: 0
    };
  }
  // attemptAggregate returns the upstream attempts of the last hour.
  attemptAggregate() {
    const aggregate = emptyAttemptAggregate();
    const cutoff = minuteStamp() - (BUCKET_COUNT - 1) * 6e4;
    for (const bucket of this.attemptBuckets) {
      if (bucket.minute < cutoff || bucket.minute === 0) {
        continue;
      }
      const source = bucket.aggregate;
      aggregate.total += source.total;
      aggregate.success += source.success;
      aggregate.failed += source.failed;
      mergeAttemptCounts(aggregate.tiers, source.tiers);
      mergeAttemptCounts(aggregate.channels, source.channels);
      mergeAttemptCounts(aggregate.keys, source.keys);
    }
    aggregate.success_rate = aggregate.total > 0 ? aggregate.success / aggregate.total : 0;
    return aggregate;
  }
  // bucket returns the bucket of a minute, resetting it when the minute
  // changed.
  bucket(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.buckets[index];
    if (bucket === void 0) {
      throw new Error("metrics bucket index out of range");
    }
    if (bucket.minute !== minute) {
      this.buckets[index] = emptyBucket(minute);
      return this.buckets[index];
    }
    return bucket;
  }
  // bucketFor returns the bucket of a minute without creating it.
  bucketFor(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.buckets[index];
    if (bucket === void 0 || bucket.minute !== minute) {
      return emptyBucket(minute);
    }
    return bucket;
  }
  // attemptBucket returns the attempt bucket of a minute.
  attemptBucket(minute) {
    const index = minuteStampIndex(minute, BUCKET_COUNT);
    const bucket = this.attemptBuckets[index];
    if (bucket === void 0) {
      throw new Error("metrics attempt bucket index out of range");
    }
    if (bucket.minute !== minute) {
      this.attemptBuckets[index] = emptyAttemptBucket(minute);
      return this.attemptBuckets[index];
    }
    return bucket;
  }
  // exportState serializes metrics counters and history for persistence.
  exportState() {
    const activeBuckets = this.buckets.filter((b) => b.minute > 0 && b.total > 0).map((b) => JSON.parse(JSON.stringify(b)));
    const activeAttemptBuckets = this.attemptBuckets.filter((b) => b.minute > 0 && b.aggregate.total > 0).map((b) => JSON.parse(JSON.stringify(b)));
    return {
      started_at: this.started,
      total: this.total,
      success: this.success,
      errors: this.errors,
      lifetimeModels: { ...this.lifetimeModels },
      lifetimeUsage: JSON.parse(
        JSON.stringify(this.lifetimeUsage)
      ),
      attemptLifetime: JSON.parse(
        JSON.stringify(this.attemptLifetime)
      ),
      recentRequests: [...this.recentRequests],
      recentAttempts: [...this.recentAttempts],
      buckets: activeBuckets,
      attemptBuckets: activeAttemptBuckets
    };
  }
  // restoreState rehydrates metrics counters and history.
  restoreState(state) {
    if (!state || typeof state !== "object") {
      return;
    }
    if (typeof state.started_at === "number" && Number.isFinite(state.started_at) && state.started_at >= 16e11) {
      this.started_at = Math.trunc(state.started_at);
    }
    if (typeof state.total === "number" && Number.isFinite(state.total)) {
      this.total = Math.max(0, Math.trunc(state.total));
    }
    if (typeof state.success === "number" && Number.isFinite(state.success)) {
      this.success = Math.max(0, Math.trunc(state.success));
    }
    if (typeof state.errors === "number" && Number.isFinite(state.errors)) {
      this.errors = Math.max(0, Math.trunc(state.errors));
    }
    if (state.lifetimeModels && typeof state.lifetimeModels === "object") {
      for (const k of Object.keys(this.lifetimeModels)) {
        delete this.lifetimeModels[k];
      }
      for (const [model, count] of Object.entries(state.lifetimeModels)) {
        if (model !== "__proto__" && model !== "constructor" && model !== "prototype" && typeof count === "number" && Number.isFinite(count) && count > 0) {
          this.lifetimeModels[model] = Math.trunc(count);
        }
      }
    }
    if (state.lifetimeUsage && typeof state.lifetimeUsage === "object") {
      Object.assign(this.lifetimeUsage, state.lifetimeUsage);
    }
    if (state.attemptLifetime && typeof state.attemptLifetime === "object") {
      Object.assign(this.attemptLifetime, state.attemptLifetime);
    }
    if (Array.isArray(state.recentRequests)) {
      this.recentRequests.length = 0;
      this.recentRequests.push(
        ...state.recentRequests.slice(-RECENT_REQUEST_CAPACITY)
      );
      if (Object.keys(this.lifetimeModels).length === 0) {
        for (const req of this.recentRequests) {
          if (req.model) {
            this.lifetimeModels[req.model] = (this.lifetimeModels[req.model] ?? 0) + 1;
          }
        }
      }
    }
    if (Array.isArray(state.recentAttempts)) {
      this.recentAttempts.length = 0;
      this.recentAttempts.push(
        ...state.recentAttempts.slice(-RECENT_ATTEMPT_CAPACITY)
      );
    }
    const cutoff = minuteStamp() - (BUCKET_COUNT - 1) * 6e4;
    for (let i = 0; i < BUCKET_COUNT; i += 1) {
      this.buckets[i] = emptyBucket(0);
      this.attemptBuckets[i] = emptyAttemptBucket(0);
    }
    if (Array.isArray(state.buckets)) {
      for (const b of state.buckets) {
        if (b && typeof b.minute === "number" && Number.isFinite(b.minute) && b.minute >= cutoff) {
          const idx = minuteStampIndex(b.minute, BUCKET_COUNT);
          this.buckets[idx] = { ...emptyBucket(b.minute), ...b };
        }
      }
    }
    if (Array.isArray(state.attemptBuckets)) {
      for (const b of state.attemptBuckets) {
        if (b && typeof b.minute === "number" && Number.isFinite(b.minute) && b.minute >= cutoff) {
          const idx = minuteStampIndex(b.minute, BUCKET_COUNT);
          this.attemptBuckets[idx] = { ...emptyAttemptBucket(b.minute), ...b };
        }
      }
    }
  }
};
function countAttempt(counts, key, success) {
  const entry = counts[key] ?? (counts[key] = emptyAttemptCounts());
  entry.total += 1;
  if (success) {
    entry.success += 1;
  } else {
    entry.failed += 1;
  }
}
function mergeAttemptCounts(target, source) {
  for (const [key, value] of Object.entries(source)) {
    const entry = target[key] ?? (target[key] = emptyAttemptCounts());
    entry.total += value.total;
    entry.success += value.success;
    entry.failed += value.failed;
  }
}
function requestSucceeded(status, meta) {
  return status >= 200 && status < 400 && meta !== void 0 && (meta.outcome === "" || meta.outcome === "success");
}

// src/protocol/request-identity.ts
function headerValue(headers, name) {
  const value = headers[name];
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return typeof value === "string" ? value : "";
}
function conversationSeed(body) {
  const prelude = [];
  for (const field of ["system", "instructions"]) {
    if (body[field] !== void 0 && body[field] !== null) {
      prelude.push(body[field]);
    }
  }
  const first = firstUserTurn(body, prelude);
  if (first === void 0) {
    return "";
  }
  try {
    return JSON.stringify([...prelude, first]);
  } catch {
    return "";
  }
}
function firstUserTurn(body, prelude) {
  const input = body["input"];
  if (typeof input === "string" && input !== "") {
    return input;
  }
  for (const field of ["messages", "input"]) {
    for (const raw of sliceAt(body, field)) {
      if (!isPlainObject(raw)) {
        continue;
      }
      const role = stringAt(raw, "role");
      if (role === "system" || role === "developer") {
        prelude.push(raw["content"]);
      } else if (role === "user") {
        const content = raw["content"];
        if (content !== void 0 && content !== null) {
          return content;
        }
      }
    }
  }
  return void 0;
}
function turnFingerprint(count, content) {
  let encoded;
  try {
    encoded = JSON.stringify(content) ?? "";
  } catch {
    encoded = String(content);
  }
  const sum = sha256Bytes(encoded);
  return `${count}:${toHex(sum.subarray(0, 8))}`;
}
function carriesToolResult(content) {
  if (!Array.isArray(content)) {
    return false;
  }
  return content.some(
    (block) => isPlainObject(block) && stringAt(block, "type") === "tool_result"
  );
}
function userTurn(body) {
  const input = body["input"];
  if (typeof input === "string" && input !== "") {
    return turnFingerprint(1, input);
  }
  let count = 0;
  let last;
  for (const field of ["messages", "input"]) {
    for (const raw of sliceAt(body, field)) {
      if (!isPlainObject(raw) || stringAt(raw, "role") !== "user") {
        continue;
      }
      if (carriesToolResult(raw["content"])) {
        continue;
      }
      count += 1;
      last = raw["content"];
    }
  }
  if (count === 0) {
    return "";
  }
  return turnFingerprint(count, last);
}
var MESSAGE_TTL_MS = 6 * 60 * 60 * 1e3;
var MESSAGE_STORE_LIMIT = 8192;
var MessageStore = class {
  turns = /* @__PURE__ */ new Map();
  latest = /* @__PURE__ */ new Map();
  idFor(session, turn, now) {
    const key = `${session}\0${turn}`;
    let entry = turn ? this.turns.get(key) : this.latest.get(session);
    if (!entry || now - entry.seen > MESSAGE_TTL_MS) {
      entry = { id: ascendingID("msg", now), seen: now };
    }
    entry.seen = now;
    if (turn) {
      this.turns.set(key, entry);
    }
    this.latest.set(session, entry);
    if (this.turns.size > MESSAGE_STORE_LIMIT || this.latest.size > MESSAGE_STORE_LIMIT) {
      this.prune(now);
    }
    return entry.id;
  }
  prune(now) {
    for (const [key, entry] of this.turns) {
      if (now - entry.seen > MESSAGE_TTL_MS) {
        this.turns.delete(key);
      }
    }
    for (const [key, entry] of this.latest) {
      if (now - entry.seen > MESSAGE_TTL_MS) {
        this.latest.delete(key);
      }
    }
    while (this.turns.size > MESSAGE_STORE_LIMIT * 3 / 4) {
      const oldest = this.turns.keys().next();
      if (oldest.done) {
        break;
      }
      this.turns.delete(oldest.value);
    }
    while (this.latest.size > MESSAGE_STORE_LIMIT * 3 / 4) {
      const oldest = this.latest.keys().next();
      if (oldest.done) {
        break;
      }
      this.latest.delete(oldest.value);
    }
  }
};
var userMessages = new MessageStore();
function userMessageID(headers, body, session) {
  const header = headerValue(headers, "x-opencode-request");
  if (MESSAGE_ID.test(header)) {
    return header;
  }
  return userMessages.idFor(session, userTurn(body), Date.now());
}
var MESSAGE_ID = /^msg_[0-9a-f]{12}[0-9A-Za-z]{14}$/;
function deriveRequestIDs(headers, body, scope) {
  const signal = firstString(
    headerValue(headers, "x-opencode-session"),
    headerValue(headers, "x-opencode-session-id"),
    headerValue(headers, "x-session-affinity"),
    headerValue(headers, "x-session-id"),
    headerValue(headers, "session_id"),
    headerValue(headers, "conversation-id"),
    headerValue(headers, "conversation_id"),
    stringAt(body, "conversation_id"),
    stringAt(body, "metadata", "session_id"),
    claudeCodeSessionID(stringAt(body, "metadata", "user_id"))
  );
  let effective = signal;
  if (!effective) {
    effective = conversationSeed(body);
  }
  if (!effective) {
    effective = stringAt(body, "previous_response_id");
  }
  if (!effective || effective === "{}") {
    effective = randomID("fallback", 16);
  }
  const session = scopedSessionID(scope, effective);
  let projectSignal = firstString(
    headerValue(headers, "x-opencode-project"),
    stringAt(body, "metadata", "project_id")
  );
  if (!projectSignal) {
    projectSignal = "opencode2api:default-project";
    if (scope) {
      projectSignal += `:${scope}`;
    }
  }
  const parentSession = firstString(
    headerValue(headers, "x-parent-session-id"),
    stringAt(body, "metadata", "parent_session_id")
  );
  return {
    session,
    request: randomID("req", 16),
    message: userMessageID(headers, body, session),
    project: projectSignal,
    parentSession
  };
}

// src/protocol/stream-writer-chat.ts
var ChatWriter = class {
  sse;
  state;
  created;
  constructor(sse, state, created) {
    this.sse = sse;
    this.state = state;
    this.created = created;
  }
  start() {
    this.chunk({ role: "assistant", content: "" }, null);
  }
  emitText(text) {
    this.chunk({ content: text }, null);
  }
  emitReasoning(text) {
    this.chunk({ reasoning_content: text }, null);
  }
  emitReasoningSignature(signature) {
    this.chunk({ reasoning_signature: signature }, null);
  }
  startTool(tool) {
    this.chunk(
      {
        tool_calls: [
          {
            index: tool.index,
            id: tool.id,
            type: "function",
            function: { name: tool.name, arguments: "" }
          }
        ]
      },
      null
    );
  }
  emitToolDelta(tool, delta) {
    this.chunk(
      {
        tool_calls: [
          {
            index: tool.index,
            function: { arguments: delta }
          }
        ]
      },
      null
    );
  }
  emitError(message, errorType) {
    this.sse.sse("", {
      error: { message, type: errorType, param: null, code: null }
    });
    this.sse.rawSSE("", "[DONE]");
  }
  finish(state) {
    this.chunk({}, chatStop(state.stop));
    this.sse.sse("", {
      id: asPrefix(state.id, "chatcmpl"),
      object: "chat.completion.chunk",
      created: state.created,
      model: state.model,
      choices: [],
      usage: openAIUsage(state.usage)
    });
    this.sse.rawSSE("", "[DONE]");
  }
  chunk(delta, finish) {
    this.sse.sse("", {
      id: asPrefix(this.state.id, "chatcmpl"),
      object: "chat.completion.chunk",
      created: this.created,
      model: this.state.model,
      choices: [
        {
          index: 0,
          delta,
          finish_reason: finish
        }
      ]
    });
  }
};

// src/protocol/stream-writer-anthropic.ts
var AnthropicWriter = class {
  sse;
  state;
  textOpen = false;
  textIndex = 0;
  nextAnthropic = 0;
  reasoningOpen = false;
  reasoningClosed = false;
  reasoningIndex = 0;
  constructor(sse, state) {
    this.sse = sse;
    this.state = state;
  }
  start() {
    this.sse.sse("message_start", {
      type: "message_start",
      message: {
        id: asPrefix(this.state.id, "msg"),
        type: "message",
        role: "assistant",
        model: this.state.model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: anthropicUsage({
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          cachedInputTokens: 0,
          cacheCreationTokens: 0,
          reasoningTokens: 0
        })
      }
    });
  }
  emitText(text) {
    this.finishReasoning();
    if (!this.textOpen) {
      this.textOpen = true;
      this.textIndex = this.nextAnthropic;
      this.nextAnthropic += 1;
      this.sse.sse("content_block_start", {
        type: "content_block_start",
        index: this.textIndex,
        content_block: { type: "text", text: "" }
      });
    }
    this.sse.sse("content_block_delta", {
      type: "content_block_delta",
      index: this.textIndex,
      delta: { type: "text_delta", text }
    });
  }
  emitReasoning(text) {
    this.startReasoning();
    this.sse.sse("content_block_delta", {
      type: "content_block_delta",
      index: this.reasoningIndex,
      delta: { type: "thinking_delta", thinking: text }
    });
  }
  emitReasoningSignature(signature) {
    this.startReasoning();
    this.sse.sse("content_block_delta", {
      type: "content_block_delta",
      index: this.reasoningIndex,
      delta: { type: "signature_delta", signature }
    });
  }
  startTool(tool) {
    this.finishReasoning();
    if (this.textOpen) {
      this.sse.sse("content_block_stop", {
        type: "content_block_stop",
        index: this.textIndex
      });
      this.textOpen = false;
    }
    tool.anthropicIndex = this.nextAnthropic;
    this.nextAnthropic += 1;
    this.sse.sse("content_block_start", {
      type: "content_block_start",
      index: tool.anthropicIndex,
      content_block: {
        type: "tool_use",
        id: tool.id,
        name: tool.name,
        input: {}
      }
    });
  }
  emitToolDelta(tool, delta) {
    this.sse.sse("content_block_delta", {
      type: "content_block_delta",
      index: tool.anthropicIndex,
      delta: { type: "input_json_delta", partial_json: delta }
    });
  }
  emitError(message, errorType) {
    this.sse.sse("error", {
      type: "error",
      error: { type: errorType, message }
    });
  }
  finish(state) {
    this.finishReasoning();
    if (this.textOpen) {
      this.sse.sse("content_block_stop", {
        type: "content_block_stop",
        index: this.textIndex
      });
      this.textOpen = false;
    }
    for (const tool of state.tools) {
      if (tool.started) {
        this.sse.sse("content_block_stop", {
          type: "content_block_stop",
          index: tool.anthropicIndex
        });
      }
    }
    this.sse.sse("message_delta", {
      type: "message_delta",
      delta: { stop_reason: anthropicStop(state.stop), stop_sequence: null },
      usage: anthropicUsage(state.usage)
    });
    this.sse.sse("message_stop", { type: "message_stop" });
  }
  startReasoning() {
    if (this.reasoningOpen || this.reasoningClosed) {
      return;
    }
    this.reasoningOpen = true;
    this.reasoningIndex = this.nextAnthropic;
    this.nextAnthropic += 1;
    this.sse.sse("content_block_start", {
      type: "content_block_start",
      index: this.reasoningIndex,
      content_block: { type: "thinking", thinking: "", signature: "" }
    });
  }
  finishReasoning() {
    if (!this.reasoningOpen || this.reasoningClosed) {
      return;
    }
    this.reasoningClosed = true;
    this.sse.sse("content_block_stop", {
      type: "content_block_stop",
      index: this.reasoningIndex
    });
  }
};

// src/protocol/stream-writer-responses.ts
var ResponsesWriter = class {
  sse;
  state;
  created;
  sequence = 0;
  nextOutput = 0;
  textOpen = false;
  textItemID = "";
  textOutput = 0;
  reasoningOpen = false;
  reasoningClosed = false;
  reasoningItemID = "";
  reasoningOutput = 0;
  reasoningText = "";
  constructor(sse, state, created) {
    this.sse = sse;
    this.state = state;
    this.created = created;
  }
  start() {
    const response = this.responsesBase("in_progress", []);
    this.sse.sse("response.created", {
      type: "response.created",
      response,
      sequence_number: this.nextSequence()
    });
    this.sse.sse("response.in_progress", {
      type: "response.in_progress",
      response,
      sequence_number: this.nextSequence()
    });
  }
  emitText(text) {
    this.finishReasoning();
    if (!this.textOpen) {
      this.textOpen = true;
      this.textItemID = randomID("msg", 12);
      this.textOutput = this.nextOutput;
      this.nextOutput += 1;
      this.sse.sse("response.output_item.added", {
        type: "response.output_item.added",
        output_index: this.textOutput,
        item: {
          id: this.textItemID,
          type: "message",
          status: "in_progress",
          role: "assistant",
          content: []
        },
        sequence_number: this.nextSequence()
      });
      this.sse.sse("response.content_part.added", {
        type: "response.content_part.added",
        item_id: this.textItemID,
        output_index: this.textOutput,
        content_index: 0,
        part: { type: "output_text", text: "", annotations: [] },
        sequence_number: this.nextSequence()
      });
    }
    this.sse.sse("response.output_text.delta", {
      type: "response.output_text.delta",
      delta: text,
      item_id: this.textItemID,
      output_index: this.textOutput,
      content_index: 0,
      sequence_number: this.nextSequence()
    });
  }
  emitReasoning(text) {
    this.startReasoning();
    this.reasoningText += text;
    this.sse.sse("response.reasoning_summary_text.delta", {
      type: "response.reasoning_summary_text.delta",
      delta: text,
      item_id: this.reasoningItemID,
      output_index: this.reasoningOutput,
      summary_index: 0,
      sequence_number: this.nextSequence()
    });
  }
  emitReasoningSignature(_signature) {
  }
  startTool(tool) {
    this.finishReasoning();
    tool.index = this.nextOutput;
    this.nextOutput += 1;
    this.sse.sse("response.output_item.added", {
      type: "response.output_item.added",
      output_index: tool.index,
      item: {
        id: tool.itemID,
        type: "function_call",
        status: "in_progress",
        arguments: "",
        call_id: tool.id,
        name: tool.name
      },
      sequence_number: this.nextSequence()
    });
  }
  emitToolDelta(tool, delta) {
    this.sse.sse("response.function_call_arguments.delta", {
      type: "response.function_call_arguments.delta",
      delta,
      item_id: tool.itemID,
      output_index: tool.index,
      sequence_number: this.nextSequence()
    });
  }
  emitError(message, errorType) {
    const response = this.responsesBase("failed", []);
    response["error"] = { code: errorType, message };
    this.sse.sse("response.failed", {
      type: "response.failed",
      response,
      sequence_number: this.nextSequence()
    });
  }
  finish(state) {
    this.finishReasoning();
    this.finishText(state.text);
    for (const tool of state.tools) {
      const args = tool.arguments === "" ? "{}" : tool.arguments;
      this.sse.sse("response.function_call_arguments.done", {
        type: "response.function_call_arguments.done",
        arguments: args,
        item_id: tool.itemID,
        output_index: tool.index,
        sequence_number: this.nextSequence()
      });
      this.sse.sse("response.output_item.done", {
        type: "response.output_item.done",
        output_index: tool.index,
        item: {
          id: tool.itemID,
          type: "function_call",
          status: "completed",
          arguments: args,
          call_id: tool.id,
          name: tool.name
        },
        sequence_number: this.nextSequence()
      });
    }
    const completed = encodeBridgeResponse("responses", {
      id: state.id,
      model: state.model,
      text: state.text,
      reasoning: this.reasoningBlocks(state),
      tools: state.tools.map((tool) => this.toolBlock(tool)),
      stop: state.stop,
      error: "",
      usage: state.usage,
      created: state.created
    });
    this.sse.sse("response.completed", {
      type: "response.completed",
      response: completed,
      sequence_number: this.nextSequence()
    });
  }
  reasoningBlocks(state) {
    if (state.reasoning === "" && state.reasoningSignature === "") {
      return [];
    }
    const block = emptyBlock2("reasoning");
    block.id = this.reasoningItemID;
    block.text = state.reasoning;
    block.signature = state.reasoningSignature;
    return [block];
  }
  toolBlock(tool) {
    const block = emptyBlock2("tool_call");
    block.id = tool.id;
    block.name = tool.name;
    block.argumentsJSON = tool.arguments;
    return block;
  }
  finishText(text) {
    if (!this.textOpen) {
      return;
    }
    this.textOpen = false;
    this.sse.sse("response.output_text.done", {
      type: "response.output_text.done",
      text,
      item_id: this.textItemID,
      output_index: this.textOutput,
      content_index: 0,
      sequence_number: this.nextSequence()
    });
    const part = { type: "output_text", text, annotations: [] };
    this.sse.sse("response.content_part.done", {
      type: "response.content_part.done",
      item_id: this.textItemID,
      output_index: this.textOutput,
      content_index: 0,
      part,
      sequence_number: this.nextSequence()
    });
    this.sse.sse("response.output_item.done", {
      type: "response.output_item.done",
      output_index: this.textOutput,
      item: {
        id: this.textItemID,
        type: "message",
        status: "completed",
        role: "assistant",
        content: [part]
      },
      sequence_number: this.nextSequence()
    });
  }
  startReasoning() {
    if (this.reasoningOpen || this.reasoningClosed) {
      return;
    }
    this.reasoningOpen = true;
    this.reasoningItemID = randomID("rs", 12);
    this.reasoningOutput = this.nextOutput;
    this.nextOutput += 1;
    this.sse.sse("response.output_item.added", {
      type: "response.output_item.added",
      output_index: this.reasoningOutput,
      item: {
        id: this.reasoningItemID,
        type: "reasoning",
        status: "in_progress",
        summary: []
      },
      sequence_number: this.nextSequence()
    });
    this.sse.sse("response.reasoning_summary_part.added", {
      type: "response.reasoning_summary_part.added",
      item_id: this.reasoningItemID,
      output_index: this.reasoningOutput,
      summary_index: 0,
      part: { type: "summary_text", text: "" },
      sequence_number: this.nextSequence()
    });
  }
  finishReasoning() {
    if (!this.reasoningOpen || this.reasoningClosed) {
      return;
    }
    this.reasoningClosed = true;
    this.sse.sse("response.reasoning_summary_text.done", {
      type: "response.reasoning_summary_text.done",
      text: this.reasoningText,
      item_id: this.reasoningItemID,
      output_index: this.reasoningOutput,
      summary_index: 0,
      sequence_number: this.nextSequence()
    });
    const part = { type: "summary_text", text: this.reasoningText };
    this.sse.sse("response.reasoning_summary_part.done", {
      type: "response.reasoning_summary_part.done",
      item_id: this.reasoningItemID,
      output_index: this.reasoningOutput,
      summary_index: 0,
      part,
      sequence_number: this.nextSequence()
    });
    this.sse.sse("response.output_item.done", {
      type: "response.output_item.done",
      output_index: this.reasoningOutput,
      item: {
        id: this.reasoningItemID,
        type: "reasoning",
        status: "completed",
        summary: [part]
      },
      sequence_number: this.nextSequence()
    });
  }
  responsesBase(status, output) {
    return {
      id: asPrefix(this.state.id, "resp"),
      object: "response",
      created_at: this.created,
      status,
      model: this.state.model,
      output,
      error: null
    };
  }
  nextSequence() {
    const sequence = this.sequence;
    this.sequence += 1;
    return sequence;
  }
};
function emptyBlock2(kind) {
  return {
    kind,
    text: "",
    signature: "",
    encrypted: "",
    url: "",
    mediaType: "",
    data: "",
    fileId: "",
    filename: "",
    id: "",
    name: "",
    arguments: void 0,
    argumentsJSON: "",
    callId: "",
    result: void 0,
    isError: false
  };
}

// src/protocol/stream-encoder.ts
var EMPTY_USAGE = {
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
  cachedInputTokens: 0,
  cacheCreationTokens: 0,
  reasoningTokens: 0
};
var StreamCodec = class {
  writer;
  state;
  tools = /* @__PURE__ */ new Map();
  order = [];
  started = false;
  done = false;
  constructor(sink, target, model, created = Math.floor(Date.now() / 1e3)) {
    const sse = new SSEWriter(sink);
    this.state = {
      id: "",
      model,
      created,
      text: "",
      reasoning: "",
      reasoningSignature: "",
      reasoningEncrypted: "",
      stop: "",
      usage: { ...EMPTY_USAGE },
      tools: []
    };
    this.writer = this.createWriter(sse, target, this.state, created);
  }
  createWriter(sse, target, state, created) {
    switch (target) {
      case "chat":
        return new ChatWriter(sse, state, created);
      case "anthropic":
        return new AnthropicWriter(sse, state);
      case "responses":
        return new ResponsesWriter(sse, state, created);
      default:
        throw new Error(`unsupported stream target "${target}"`);
    }
  }
  usageSeen = false;
  get usage() {
    return this.state.usage;
  }
  get usageReported() {
    return this.usageSeen;
  }
  // emit encodes one bridge stream event for the target protocol. The response
  // is opened before the first start or content event. An error event writes an
  // in-band error and then reports the upstream failure.
  emit(event) {
    if (event.responseID !== "" && this.state.id === "") {
      this.state.id = event.responseID;
    }
    if (event.model !== "") {
      this.state.model = event.model;
    }
    if (!this.started && this.opensResponse(event)) {
      this.start();
    }
    switch (event.kind) {
      case "reasoning":
        this.emitReasoning(event);
        return;
      case "reasoning_signature":
        if (event.signature === "") {
          return;
        }
        this.state.reasoningSignature += event.signature;
        this.writer.emitReasoningSignature(event.signature);
        return;
      case "text":
        if (event.text === "") {
          return;
        }
        this.state.text += event.text;
        this.writer.emitText(event.text);
        return;
      case "tool_start": {
        const tool = this.tool(event.toolKey);
        this.applyToolIdentity(tool, event);
        this.startTool(tool);
        this.emitPendingToolArguments(tool);
        return;
      }
      case "tool_delta": {
        const tool = this.tool(event.toolKey);
        this.applyToolIdentity(tool, event);
        tool.arguments += event.text;
        this.startTool(tool);
        this.emitPendingToolArguments(tool);
        return;
      }
      case "usage":
        if (event.usage !== void 0) {
          this.usageSeen = true;
          this.state.usage = mergeBridgeUsage(this.state.usage, event.usage);
        }
        return;
      case "finish":
        this.state.stop = event.stop;
        return;
      case "error":
        this.done = true;
        this.writer.emitError(
          firstString(event.error, "upstream stream failed"),
          firstString(event.errorType, "upstream_error")
        );
        throw errStreamUpstreamFailure;
      case "done":
        this.finish();
        return;
      default:
        return;
    }
  }
  // opensResponse reports whether an event should open the response. The
  // response stays closed for a stream that only reports usage or a stop.
  opensResponse(event) {
    switch (event.kind) {
      case "start":
      case "reasoning":
      case "reasoning_signature":
      case "text":
      case "tool_start":
      case "tool_delta":
        return true;
      default:
        return false;
    }
  }
  emitReasoning(event) {
    let text = event.text;
    if (event.encrypted !== "") {
      this.state.reasoningEncrypted = event.encrypted;
      if (text === "") {
        text = ANTHROPIC_REDACTED_THINKING_PLACEHOLDER;
      }
    }
    if (text === "") {
      return;
    }
    this.state.reasoning += text;
    this.writer.emitReasoning(text);
  }
  applyToolIdentity(tool, event) {
    if (event.toolID !== "") {
      tool.id = event.toolID;
    }
    if (event.toolName !== "") {
      tool.name = event.toolName;
    }
  }
  // tool returns the state for a stream tool key, creating it with fresh IDs
  // and the next index on first sight. An empty key gets a position-based one,
  // so each unnamed event starts its own tool.
  tool(key) {
    const resolved = key === "" ? `tool-${this.order.length}` : key;
    const existing = this.tools.get(resolved);
    if (existing !== void 0) {
      return existing;
    }
    const tool = {
      key: resolved,
      id: randomID("call", 12),
      itemID: randomID("fc", 12),
      name: "",
      arguments: "",
      index: this.order.length,
      anthropicIndex: 0,
      started: false,
      emittedArguments: 0
    };
    this.tools.set(resolved, tool);
    this.order = [...this.order, resolved];
    return tool;
  }
  // startTool opens a tool call downstream once its name is non-empty, closing
  // the reasoning block first. A tool with no name stays unstarted, so a
  // phantom call is never announced.
  startTool(tool) {
    if (tool.started || tool.name === "") {
      return;
    }
    tool.started = true;
    this.writer.startTool(tool);
  }
  // emitPendingToolArguments writes the argument text a tool has accumulated
  // but not yet sent. A tool that has not started holds its arguments until it
  // does, so nothing is lost when the name arrives late.
  emitPendingToolArguments(tool) {
    if (!tool.started) {
      return;
    }
    const encoder = new TextEncoder();
    const bytes = encoder.encode(tool.arguments);
    if (tool.emittedArguments >= bytes.length) {
      return;
    }
    const decoder = new TextDecoder();
    const delta = decoder.decode(
      bytes.slice(tool.emittedArguments),
      { stream: true }
    );
    tool.emittedArguments = bytes.length;
    this.writer.emitToolDelta(tool, delta);
  }
  // anyToolStarted reports whether at least one tool block was actually opened
  // downstream. A tool stuck without a name never starts, so its stop promise
  // must not be advertised as a tool stop.
  anyToolStarted() {
    return this.order.some((key) => this.tools.get(key)?.started === true);
  }
  // finish closes the response in the target protocol's shape. The stop reason
  // defaults to "tool_calls" when any tool call was seen and "stop" otherwise,
  // and a tool stop with no started tool is demoted to "stop" so the client
  // does not wait for a call it never received.
  finish() {
    if (this.done) {
      return;
    }
    this.done = true;
    if (!this.started) {
      this.start();
    }
    if (this.state.stop === "") {
      this.state.stop = this.order.length > 0 ? "tool_calls" : "stop";
    }
    if (isToolStop(this.state.stop) && !this.anyToolStarted()) {
      this.state.stop = "stop";
    }
    this.state.tools = this.order.map((key) => this.tools.get(key)).filter((tool) => tool !== void 0);
    this.writer.finish(this.state);
  }
  start() {
    if (this.started) {
      return;
    }
    this.started = true;
    if (this.state.id === "") {
      this.state.id = randomID("resp", 12);
    }
    this.writer.start();
  }
};

// src/protocol/stream-usage-tracker.ts
var StreamUsageTracker = class {
  parser;
  reader = new SSEReader();
  usage = {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cachedInputTokens: 0,
    cacheCreationTokens: 0,
    reasoningTokens: 0
  };
  reported = false;
  normal = false;
  error = false;
  parseError;
  constructor(protocol) {
    this.parser = new StreamParser(protocol);
  }
  // observe consumes the relayed bytes and records the terminal events and the
  // usage. A parse error is remembered but not thrown, because the relay must
  // keep copying bytes.
  observe(chunk) {
    for (const record of this.reader.push(chunk)) {
      this.consume(record.event, record.data);
    }
  }
  // finish returns the merged usage and discards the buffered tail. A tail
  // that was never terminated by a blank line is not an SSE frame, so a usage
  // object from a response that was cut off at EOF is not counted.
  finish() {
    this.reader.close();
    return this.usage;
  }
  wasReported() {
    return this.reported;
  }
  normalTermination() {
    return this.normal;
  }
  errorTermination() {
    return this.error;
  }
  parseFailure() {
    return this.parseError;
  }
  consume(eventName, data) {
    let events;
    try {
      events = this.parser.parse(eventName, data);
    } catch (error) {
      if (this.parseError === void 0) {
        this.parseError = asError2(error);
      }
      return;
    }
    for (const event of events) {
      if (event.kind === "done") {
        this.normal = true;
      }
      if (event.kind === "error") {
        this.error = true;
      }
      if (event.usage !== void 0) {
        this.reported = true;
        this.usage = mergeBridgeUsage(this.usage, event.usage);
      }
    }
  }
};
function asError2(error) {
  return error instanceof Error ? error : new Error(String(error));
}

// src/protocol/stream.ts
async function forwardStream(source, sink, protocol, model) {
  const tracker = new StreamUsageTracker(protocol);
  let copyError;
  try {
    for await (const chunk of source) {
      tracker.observe(chunk);
      sink.write(chunk);
    }
  } catch (error) {
    copyError = asError3(error);
  }
  const usage = tracker.finish();
  const reported = tracker.wasReported();
  if (tracker.errorTermination()) {
    return { usage, reported, error: copyError ?? errStreamUpstreamFailure };
  }
  if (tracker.normalTermination() && tracker.parseFailure() === void 0) {
    return { usage, reported, error: copyError };
  }
  const cause = copyError ?? tracker.parseFailure() ?? errSSEUnexpectedEOF;
  const emitted = emitUnexpectedStreamError(sink, protocol, model, cause);
  return { usage, reported, error: emitted ?? cause };
}
async function transcodeStream(source, sink, from, to, model) {
  const parser = new StreamParser(from);
  const codec = new StreamCodec(sink, to, model);
  const reader = new SSEReader();
  const state = {
    termination: "open"
  };
  let readError;
  const read = async () => {
    for await (const chunk of source) {
      for (const record of reader.push(chunk)) {
        let events;
        try {
          events = parser.parse(record.event, record.data);
        } catch (error) {
          state.termination = "error";
          codec.emit(errorEvent(asError3(error).message));
          throw errStreamUpstreamFailure;
        }
        for (const event of events) {
          if (event.kind === "done") {
            state.termination = "normal";
          }
          if (event.kind === "error") {
            state.termination = "error";
          }
          codec.emit(event);
          if (event.kind === "done") {
            throw errStreamNormalTermination;
          }
        }
      }
    }
  };
  try {
    await read();
  } catch (error) {
    if (error !== errStreamNormalTermination) {
      readError = asError3(error);
    }
  }
  const usage = codec.usage;
  const reported = codec.usageReported;
  if (readError === void 0) {
    if (state.termination === "normal") {
      return { usage, reported, error: void 0 };
    }
    if (state.termination === "error") {
      return { usage, reported, error: errStreamUpstreamFailure };
    }
    const emitted = emitUnexpectedStreamError(
      sink,
      to,
      model,
      errSSEUnexpectedEOF
    );
    return { usage, reported, error: emitted ?? errSSEUnexpectedEOF };
  }
  if (readError === errStreamUpstreamFailure) {
    return { usage, reported, error: readError };
  }
  if (state.termination === "open") {
    const emitted = emitUnexpectedStreamError(sink, to, model, readError);
    return { usage, reported, error: emitted ?? readError };
  }
  return { usage, reported, error: readError };
}
function emitUnexpectedStreamError(sink, protocol, model, cause) {
  const message = cause !== void 0 && cause !== errSSEUnexpectedEOF ? `upstream SSE stream failed: ${cause.message}` : "upstream SSE stream ended before a terminal event";
  const codec = new StreamCodec(sink, protocol, model);
  try {
    codec.emit(errorEvent(message));
  } catch (error) {
    if (error === errStreamUpstreamFailure) {
      return void 0;
    }
    return asError3(error);
  }
  return void 0;
}
function errorEvent(message) {
  return {
    kind: "error",
    responseID: "",
    model: "",
    text: "",
    signature: "",
    toolKey: "",
    toolID: "",
    toolName: "",
    stop: "",
    error: message,
    errorType: "upstream_error",
    encrypted: "",
    usage: void 0
  };
}
function asError3(error) {
  return error instanceof Error ? error : new Error(String(error));
}

// src/protocol/stream-renamer.ts
var StreamToolRenamer = class {
  protocol;
  fromName;
  toName;
  tools = /* @__PURE__ */ new Map();
  constructor(protocol, fromName, toName) {
    this.protocol = protocol;
    this.fromName = fromName;
    this.toName = toName;
  }
  // rewriteFrame rewrites one SSE data payload, which is raw JSON text. Frames
  // that cannot carry a tool name are returned untouched, so only a payload
  // that mentions the source name (Anthropic and Responses) or "tool_calls"
  // (Chat) is decoded.
  rewriteFrame(raw) {
    if (this.protocol !== "chat") {
      if (!raw.includes(this.fromName)) {
        return raw;
      }
      return renameResponseTool(raw, this.protocol, this.fromName, this.toName);
    }
    if (!raw.includes('"tool_calls"')) {
      return raw;
    }
    return this.rewriteChatFrame(raw);
  }
  // rewriteChatFrame rewrites the tool names of one Chat chunk. Tool calls are
  // keyed by index, then id, then array position, and each name fragment is
  // folded into the call's state so a name split across chunks is restored as
  // a whole. The frame is returned unchanged when nothing was rewritten.
  rewriteChatFrame(raw) {
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return raw;
    }
    if (!isPlainObject(payload)) {
      return raw;
    }
    let changed = false;
    for (const rawChoice of sliceAt(payload, "choices")) {
      const choice = isPlainObject(rawChoice) ? rawChoice : {};
      for (const container of ["delta", "message"]) {
        const message = isPlainObject(choice[container]) ? choice[container] : {};
        const calls = sliceAt(message, "tool_calls");
        for (let callIndex = 0; callIndex < calls.length; callIndex += 1) {
          const rawCall = calls[callIndex];
          const call = isPlainObject(rawCall) ? rawCall : {};
          const fn = call["function"];
          if (!isPlainObject(fn)) {
            continue;
          }
          const state = this.toolState(callKey(call, callIndex));
          const name = fn["name"];
          if (typeof name === "string" && name !== "") {
            if (this.applyNameFragment(state, fn, name)) {
              changed = true;
            }
          }
          if ("arguments" in fn && !state.decided) {
            if (state.pending !== "") {
              fn["name"] = state.pending;
              changed = true;
            }
            state.decided = true;
          }
        }
      }
    }
    if (!changed) {
      return raw;
    }
    try {
      return JSON.stringify(payload);
    } catch {
      return raw;
    }
  }
  // applyNameFragment folds one name fragment into a tool's rename state and
  // reports whether the frame changed. Once the accumulated name completes the
  // source name, it is replaced by the target name; while it is still a prefix
  // the name is held back; on divergence the accumulated name is written out
  // as is. After a resolved rename, any further fragment is dropped, because
  // it belongs to a longer name the client never declared.
  applyNameFragment(state, fn, fragment) {
    if (state.decided) {
      if (!state.renamed) {
        return false;
      }
      if ("name" in fn) {
        delete fn["name"];
        return true;
      }
      return false;
    }
    state.pending = mergeToolName(state.pending, fragment);
    if (state.pending === this.fromName) {
      fn["name"] = this.toName;
      state.decided = true;
      state.renamed = true;
      return true;
    }
    if (this.fromName.startsWith(state.pending)) {
      delete fn["name"];
      return true;
    }
    fn["name"] = state.pending;
    state.decided = true;
    return true;
  }
  // toolState returns the rename state for a tool key, creating it on first
  // sight.
  toolState(key) {
    const existing = this.tools.get(key);
    if (existing !== void 0) {
      return existing;
    }
    const state = { decided: false, renamed: false, pending: "" };
    this.tools.set(key, state);
    return state;
  }
};
function callKey(call, index) {
  const raw = call["index"];
  if (raw !== void 0 && raw !== null) {
    return String(raw);
  }
  const id = stringAt(call, "id");
  return id !== "" ? id : String(index);
}

// src/proxy/delivery.ts
var RESPONSE_BODY_LIMIT = 64 * 1024 * 1024;
async function deliverResponse(upstreamProtocol, external, outcome, model, toolAlias, shaped) {
  let body = await readBody(outcome);
  let text = decodeBody(body);
  if (shaped || isEventStream(outcome.headers)) {
    text = await collapseStream(bytesOf(text), upstreamProtocol, model);
  }
  text = renameResponseTool(text, upstreamProtocol, V1_READ_TOOL, toolAlias);
  const usage = responseUsage(upstreamProtocol, JSON.parse(text));
  let converted = text;
  if (upstreamProtocol !== external) {
    converted = convertResponse(upstreamProtocol, external, text);
  }
  return {
    status: outcome.status,
    headers: outcome.headers,
    body: converted,
    usage: usage.usage,
    usagePresent: usage.present
  };
}
async function deliverStream(upstreamProtocol, external, outcome, model, toolAlias, sink) {
  const source = renameStream(outcome.stream, upstreamProtocol, toolAlias);
  const result = upstreamProtocol === external ? await forwardStream(source, sink, upstreamProtocol, model) : await transcodeStream(source, sink, upstreamProtocol, external, model);
  return {
    usage: result.usage,
    usagePresent: result.reported,
    error: result.error
  };
}
function renameStream(source, protocol, toolAlias) {
  if (toolAlias === "") {
    return source;
  }
  const renamer = new StreamToolRenamer(protocol, V1_READ_TOOL, toolAlias);
  return {
    async *[Symbol.asyncIterator]() {
      const encoder = new TextEncoder();
      let pending = "";
      for await (const chunk of source) {
        pending += new TextDecoder().decode(chunk, { stream: true });
        const lines = pending.split("\n");
        pending = lines.pop() ?? "";
        const rewritten = lines.map((line) => rewriteLine(line, renamer)).join("\n");
        if (rewritten !== "") {
          yield encoder.encode(`${rewritten}
`);
        }
      }
      if (pending !== "") {
        yield encoder.encode(rewriteLine(pending, renamer));
      }
    }
  };
}
function rewriteLine(line, renamer) {
  if (!line.startsWith("data:")) {
    return line;
  }
  const raw = line.slice("data:".length).trim();
  if (raw === "" || raw === "[DONE]") {
    return line;
  }
  const rewritten = renamer.rewriteFrame(raw);
  if (rewritten === raw) {
    return line;
  }
  return `data: ${rewritten}`;
}
async function readBody(outcome) {
  const chunks = [];
  let total = 0;
  for await (const chunk of outcome.stream) {
    total += chunk.byteLength;
    if (total > RESPONSE_BODY_LIMIT) {
      throw new Error("upstream response exceeded the 64 MiB limit");
    }
    chunks.push(chunk);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
function decodeBody(body) {
  return new TextDecoder().decode(body);
}
function bytesOf(text) {
  const encoder = new TextEncoder();
  return {
    async *[Symbol.asyncIterator]() {
      yield encoder.encode(text);
    }
  };
}
function isEventStream(headers) {
  return (headers.get("content-type") ?? "").includes("text/event-stream");
}

// src/proxy/request-shaping.ts
function prepareRouteBodies(route, payload, isV1) {
  const raw = JSON.stringify(payload);
  const bodies = { zen: raw, go: raw };
  const shape = { shaped: false, toolAlias: "" };
  const tiers = route.anonymous ? ["zen"] : route.keyTiers.length > 0 ? route.keyTiers : [route.tier];
  for (const tier of tiers) {
    if (!isV1(tier)) {
      continue;
    }
    const prepared = prepareAnonymousBody(raw, route.protocol, true);
    if (tier === "go") {
      bodies.go = prepared.body;
    } else {
      bodies.zen = prepared.body;
    }
    if (prepared.alias !== "") {
      shape.toolAlias = prepared.alias;
    }
    if (prepared.shaped) {
      shape.shaped = true;
    }
  }
  if (route.anonymous) {
    bodies.zen = raw;
  }
  return { bodies, shape };
}
function requestModel(payload) {
  return stringAt(payload, "model");
}

// src/server/gateway-helpers.ts
function newRequestMeta() {
  return {
    modelAlias: "",
    model: "",
    tier: "",
    protocol: "",
    request: "",
    session: "",
    keyId: "",
    channel: "",
    anonymous: false,
    proxy: "",
    attempts: 0,
    legs: [],
    stop: "",
    tail: "",
    stream: false,
    serverKeyId: "",
    shaped: false,
    toolAlias: "",
    usage: void 0,
    usageReported: false,
    attemptOutcome: "",
    outcome: ""
  };
}
function writeError(response, protocol, status, message, kind) {
  const envelope = buildErrorEnvelope(protocol, status, message, kind);
  response.writeHead(envelope.status, {
    "Content-Type": "application/json"
  });
  response.end(`${JSON.stringify(envelope.body)}
`);
}
async function readAll(stream) {
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of stream) {
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

// src/server/completion-handler.ts
async function handleCompletion(gateway, protocol, body, headers, response, scope) {
  const meta = newRequestMeta();
  gateway.metrics.enter();
  const started = Date.now();
  let status = 500;
  try {
    const payload = parsePayload(body);
    if (payload === void 0) {
      status = 400;
      writeError(
        response,
        protocol,
        400,
        "request body must be a JSON object",
        "invalid_request_error"
      );
      return;
    }
    const model = requestModel(payload);
    if (model === "") {
      status = 400;
      writeError(
        response,
        protocol,
        400,
        "model is required",
        "invalid_request_error"
      );
      return;
    }
    let route;
    try {
      route = gateway.catalog.route(
        model,
        gateway.hasZenKeys(),
        gateway.hasGoKeys(),
        gateway.current().anonymous
      );
    } catch (error) {
      status = 400;
      writeError(
        response,
        protocol,
        400,
        error instanceof Error ? error.message : "model is not available",
        "invalid_request_error"
      );
      return;
    }
    meta.model = model;
    meta.modelAlias = model;
    meta.tier = route.tier;
    meta.protocol = route.protocol;
    const ids = deriveRequestIDs(headers, payload, scope);
    meta.request = ids.request;
    meta.session = ids.session;
    const { bodies } = prepareRouteBodies(
      route,
      payload,
      (tier) => isV1Upstream(gateway.tierBase(tier))
    );
    const stream = boolAt(payload, "stream") === true;
    meta.stream = stream;
    const outcome = await callUpstream(gateway, route, bodies, ids, model, meta);
    if (outcome === void 0) {
      status = 502;
      meta.outcome = "upstream_error";
      gateway.logger.warn("all upstream attempts failed", "upstream", {
        event: "request_failed",
        request_id: meta.request,
        model,
        attempts: meta.attempts,
        tier: meta.tier,
        channel: meta.channel,
        anonymous: meta.anonymous
      });
      writeError(
        response,
        protocol,
        502,
        "all upstream attempts failed",
        "upstream_error"
      );
      return;
    }
    meta.shaped = outcome.shaped;
    meta.toolAlias = outcome.alias;
    status = outcome.status;
    response.setHeader("x-request-id", ids.request);
    if (outcome.status < 200 || outcome.status >= 300) {
      meta.outcome = outcome.status >= 500 ? "server_error" : "client_error";
      const text = await readAll(outcome.stream);
      const errorHeaders = {
        "Content-Type": outcome.headers.get("content-type") ?? "application/json"
      };
      if (outcome.status === 429 || outcome.status === 503) {
        const retryAfter = safeRateLimitHeader(outcome.headers.get("retry-after"));
        if (retryAfter !== void 0) {
          errorHeaders["Retry-After"] = retryAfter;
        }
        const rateLimitReset = safeRateLimitHeader(outcome.headers.get("x-ratelimit-reset"));
        if (rateLimitReset !== void 0) {
          errorHeaders["x-ratelimit-reset"] = rateLimitReset;
        }
      }
      response.writeHead(outcome.status, errorHeaders);
      response.end(text);
      return;
    }
    const upstreamProtocol = outcome.upstreamProtocol ?? route.protocol;
    if (stream) {
      gateway.metrics.enterStream();
      response.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
        "x-request-id": ids.request
      });
      const delivered2 = await deliverStream(
        upstreamProtocol,
        protocol,
        outcome,
        model,
        outcome.alias,
        {
          write(chunk) {
            response.write(chunk);
          }
        }
      );
      gateway.metrics.leaveStream();
      meta.usage = delivered2.usage;
      meta.usageReported = delivered2.usagePresent;
      if (delivered2.error !== void 0) {
        meta.outcome = "stream_error";
      }
      response.end();
      return;
    }
    const delivered = await deliverResponse(
      upstreamProtocol,
      protocol,
      outcome,
      model,
      outcome.alias,
      outcome.shaped
    );
    meta.usage = delivered.usage;
    meta.usageReported = delivered.usagePresent;
    response.writeHead(200, {
      "Content-Type": "application/json",
      "x-request-id": ids.request
    });
    gateway.logger.info(
      `completed ${protocol} request for ${model} -> 200 in ${Date.now() - started}ms`,
      "router",
      {
        event: "request_completed",
        request_id: ids.request,
        model,
        duration_ms: Date.now() - started
      }
    );
    response.end(delivered.body);
  } catch (error) {
    status = 502;
    meta.outcome = "upstream_error";
    gateway.logger.warn("upstream request failed", "upstream", {
      event: "request_failed",
      request_id: meta.request,
      error: error instanceof Error ? error.message : String(error)
    });
    if (!response.headersSent) {
      writeError(
        response,
        protocol,
        502,
        "all upstream attempts failed",
        "upstream_error"
      );
    }
  } finally {
    gateway.metrics.leave();
    gateway.metrics.record("/v1/completions", status, Date.now() - started, meta);
  }
}
function safeRateLimitHeader(raw) {
  if (raw === null) return void 0;
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.length > 64 || /[\r\n\x00-\x1f\x7f]/.test(trimmed)) {
    return void 0;
  }
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    if (!Number.isFinite(secs) || secs <= 0) return void 0;
    return String(Math.min(secs, 3600));
  }
  return trimmed;
}
async function callUpstream(gateway, route, bodies, ids, model, meta) {
  let lastResponse;
  if (route.anonymous) {
    const result = await gateway.runner.runAnonymous(
      route.protocol,
      bodies.zen,
      ids,
      ids.request,
      model
    );
    meta.attempts += result.attempts;
    meta.anonymous = true;
    meta.channel = "anonymous";
    if (result.response !== void 0) {
      const outcome = {
        ...result.response,
        alias: result.alias,
        shaped: result.shaped,
        upstreamProtocol: result.upstreamProtocol
      };
      if (outcome.status < 300) {
        return outcome;
      }
      lastResponse = outcome;
    }
  }
  const tiers = route.keyTiers.length > 0 ? route.keyTiers : [route.tier];
  for (const tier of tiers) {
    const result = await gateway.runner.runTier(
      tier,
      route.protocol,
      bodies[tier] ?? bodies.zen,
      ids,
      ids.request,
      model
    );
    meta.attempts += result.attempts;
    meta.tier = tier;
    meta.channel = "key";
    meta.keyId = result.records[result.records.length - 1]?.key_id ?? "";
    if (result.response === void 0) {
      continue;
    }
    if (result.response.status < 300) {
      return { ...result.response, alias: result.alias, shaped: result.shaped };
    }
    lastResponse = { ...result.response, alias: result.alias, shaped: result.shaped };
  }
  return lastResponse;
}
function parsePayload(body) {
  if (body.length === 0) {
    return {};
  }
  let value;
  try {
    value = JSON.parse(body.toString("utf8"));
  } catch {
    return void 0;
  }
  return isPlainObject(value) ? value : void 0;
}

// src/server/gateway.ts
function proxyPasswords(entries) {
  const passwords = [];
  for (const entry of entries) {
    try {
      const password = parseProxyUrl(entry)?.password;
      if (password !== void 0 && password !== "") {
        passwords.push(password);
      }
    } catch {
    }
  }
  return passwords;
}
function proxyEntriesEqual(a, b) {
  return a.length === b.length && a.every((entry, index) => entry === b[index]);
}
var Gateway = class {
  logger;
  logs;
  metrics = new Metrics();
  catalog;
  runner;
  zenPool;
  goPool;
  proxyEntries = [];
  proxyPool;
  freeProxyProvider;
  backgroundStarted = false;
  config;
  constructor(config) {
    this.config = config;
    this.logs = new LogBroker(config.logging.ring_size);
    this.logger = new Logger(this.logs);
    this.catalog = new ModelCatalog({
      prefer: config.prefer,
      protocols: config.models.protocols,
      freeOnly: config.models.free_only
    });
    this.zenPool = new KeyPool(config.zen_keys);
    this.goPool = new KeyPool(config.go_keys);
    this.proxyEntries = proxyEntriesFromConfig(
      config.proxies,
      config.proxyfile
    );
    this.proxyPool = this.buildProxyPool();
    this.freeProxyProvider = this.buildFreeProxyProvider();
    this.runner = this.buildRunner();
    this.logger.setLevel(config.logging.level);
    this.logger.replaceSecrets(this.secrets());
  }
  // apply swaps the running configuration.
  apply(config) {
    const proxyEntries = proxyEntriesFromConfig(config.proxies, config.proxyfile);
    const egressChanged = !proxyEntriesEqual(proxyEntries, this.proxyEntries) || JSON.stringify(config.free_proxies) !== JSON.stringify(this.config.free_proxies);
    let nextPool = this.proxyPool;
    let nextProvider = this.freeProxyProvider;
    if (egressChanged) {
      nextPool = new ProxyPool(proxyEntries, {
        requireProxy: config.free_proxies.enabled
      });
      nextProvider = config.free_proxies.enabled ? new FreeProxyProvider({
        config: config.free_proxies,
        pool: nextPool,
        logger: this.logger
      }) : void 0;
    }
    const nextZenPool = new KeyPool(config.zen_keys);
    const nextGoPool = new KeyPool(config.go_keys);
    if (egressChanged) {
      this.freeProxyProvider?.stop();
    }
    this.config = config;
    this.zenPool = nextZenPool;
    this.goPool = nextGoPool;
    this.proxyEntries = proxyEntries;
    this.proxyPool = nextPool;
    this.freeProxyProvider = nextProvider;
    this.runner = this.buildRunner();
    if (this.backgroundStarted && egressChanged && this.freeProxyProvider !== void 0) {
      void this.freeProxyProvider.start();
    }
    this.catalog.setOptions({
      prefer: config.prefer,
      protocols: config.models.protocols,
      freeOnly: config.models.free_only
    });
    this.logger.setLevel(config.logging.level);
    this.logger.replaceSecrets(this.secrets());
    this.logs.resize(config.logging.ring_size);
  }
  // current returns the running configuration.
  current() {
    return this.config;
  }
  // buildProxyPool creates the route pool of the running configuration. Free
  // proxies make egress require a proxy: the pool then fails closed until a
  // working proxy exists instead of leaking the host's egress IP.
  buildProxyPool() {
    return new ProxyPool(this.proxyEntries, {
      requireProxy: this.config.free_proxies.enabled
    });
  }
  // buildFreeProxyProvider creates the dynamic free-proxy refresher when that
  // feature is enabled.
  buildFreeProxyProvider() {
    if (!this.config.free_proxies.enabled) {
      return void 0;
    }
    return new FreeProxyProvider({
      config: this.config.free_proxies,
      pool: this.proxyPool,
      logger: this.logger
    });
  }
  // startBackgroundTasks starts the dynamic free-proxy refresher. It is a
  // no-op when free proxies are disabled.
  async startBackgroundTasks() {
    this.backgroundStarted = true;
    await this.freeProxyProvider?.start();
  }
  // stopBackgroundTasks stops the free-proxy refresher and clears its dynamic
  // routes.
  stopBackgroundTasks() {
    this.backgroundStarted = false;
    this.freeProxyProvider?.stop();
  }
  // buildRunner creates the attempt runner of the running configuration.
  buildRunner() {
    return new AttemptRunner(
      { zen: this.zenPool, go: this.goPool },
      this.config.upstream,
      this.config.retry.max_attempts,
      this.config.retry.timeout_seconds,
      this.logger,
      this.metrics,
      this.config.performance.failure_cooldown_seconds,
      this.proxyPool
    );
  }
  // secrets lists the values the logger masks out of its output.
  secrets() {
    const config = this.config;
    const values = [
      ...config.server_keys,
      ...config.zen_keys,
      ...config.go_keys,
      ...this.proxyEntries,
      ...proxyPasswords(this.proxyEntries)
    ];
    if (config.webui.password !== void 0) {
      values.push(config.webui.password);
    }
    return values;
  }
  // serverKeys returns the local server keys the client authenticates with.
  serverKeys() {
    return this.config.server_keys;
  }
  // hasZenKeys reports whether the Zen tier has a key.
  hasZenKeys() {
    return !this.zenPool.isEmpty();
  }
  // hasGoKeys reports whether the Go tier has a key.
  hasGoKeys() {
    return !this.goPool.isEmpty();
  }
  // nextProxyRoute returns the next egress route of the running proxy pool, or
  // undefined when no proxy route is available. Helper traffic such as the
  // catalog refresh uses it while free proxies require egress.
  nextProxyRoute() {
    return this.proxyPool.next();
  }
  // tierBase returns the base URL of a tier.
  tierBase(tier) {
    return tier === "go" ? this.config.upstream.go : this.config.upstream.zen;
  }
  // handleCompletion serves one completion request.
  async handleCompletion(protocol, body, headers, response, scope) {
    await handleCompletion(this, protocol, body, headers, response, scope);
  }
  // debugRequest runs one request in-process for the Playground. The response
  // is captured rather than forwarded to a client.
  async debugRequest(protocol, payload, serverKey) {
    const body = Buffer.from(JSON.stringify(payload), "utf8");
    const headers = {
      authorization: `Bearer ${serverKey}`,
      "content-type": "application/json"
    };
    const chunks = [];
    let status = 0;
    const response = {
      writeHead(code) {
        status = code;
        return response;
      },
      setHeader() {
      },
      end(chunk) {
        if (chunk !== void 0) {
          chunks.push(
            Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, "utf8")
          );
        }
      },
      headersSent: false
    };
    await this.handleCompletion(
      protocol,
      body,
      headers,
      response,
      serverKeyScope(serverKey)
    );
    const text = Buffer.concat(chunks).toString("utf8");
    let parsed = text;
    try {
      parsed = text === "" ? null : JSON.parse(text);
    } catch {
      parsed = text;
    }
    return { status, body: parsed, requestId: "" };
  }
};
function serverKeyScope(key) {
  return key === "" ? "" : fingerprintSecret(key);
}

// src/server/dispatcher.ts
import { timingSafeEqual } from "node:crypto";
var MAX_REQUEST_BODY = 32 * 1024 * 1024;
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-opencode-session, x-opencode-session-id, x-session-affinity, x-session-id, x-opencode-request, x-opencode-project, x-parent-session-id, x-opencode-client, Accept",
  "Access-Control-Max-Age": "86400"
};
var RequestDispatcher = class {
  routes = [];
  authKeys;
  constructor(authKeys) {
    this.authKeys = authKeys;
  }
  // register adds a route.
  register(route) {
    this.routes.push(route);
  }
  // dispatch serves one request.
  async dispatch(request, response) {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    for (const [name, value] of Object.entries(CORS_HEADERS)) {
      response.setHeader(name, value);
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }
    const route = this.match(request.method ?? "GET", url.pathname);
    if (route === void 0) {
      this.writeError(response, "chat", 404, "not found", "invalid_request_error");
      return;
    }
    if (route.public !== true && !this.authorized(request)) {
      this.writeError(
        response,
        route.protocol,
        401,
        "invalid API key",
        "authentication_error"
      );
      return;
    }
    let body;
    try {
      body = await readBody2(request);
    } catch (error) {
      this.writeError(
        response,
        route.protocol,
        400,
        error instanceof Error ? error.message : "request body is too large",
        "invalid_request_error"
      );
      return;
    }
    try {
      await route.handler({ request, response, url, protocol: route.protocol, body });
    } catch (error) {
      this.writeError(
        response,
        route.protocol,
        500,
        error instanceof Error ? error.message : "internal error",
        "server_error"
      );
    }
  }
  // match finds the route for a method and path.
  match(method, path) {
    return this.routes.find(
      (route) => route.method === method && route.path === path
    );
  }
  // authorized reports whether the request carries a valid client key. A
  // server with no keys configured serves every request.
  authorized(request) {
    const keys = this.authKeys();
    if (keys.length === 0) {
      return true;
    }
    const presented = clientKey(request);
    if (presented === "") {
      return false;
    }
    return keys.some((key) => constantTimeEquals(key, presented));
  }
  // writeError answers a request with the protocol's error envelope.
  writeError(response, protocol, status, message, kind) {
    const envelope = buildErrorEnvelope(protocol, status, message, kind);
    const body = `${JSON.stringify(envelope.body)}
`;
    response.writeHead(envelope.status, {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body)
    });
    response.end(body);
  }
};
function clientKey(request) {
  const apiKey = request.headers["x-api-key"];
  if (typeof apiKey === "string" && apiKey !== "") {
    return apiKey;
  }
  const authorization = request.headers.authorization;
  if (typeof authorization !== "string") {
    return "";
  }
  const prefix = "bearer ";
  if (!authorization.toLowerCase().startsWith(prefix)) {
    return "";
  }
  return authorization.slice(prefix.length).trim();
}
function constantTimeEquals(left, right) {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
async function readBody2(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = chunk;
    total += buffer.byteLength;
    if (total > MAX_REQUEST_BODY) {
      throw new Error("request body is too large");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

// src/server/routes.ts
function registerRoutes(dispatcher, gateway) {
  dispatcher.register({
    method: "GET",
    path: "/healthz",
    protocol: "chat",
    public: true,
    handler: (context) => {
      writeJSON(context.response, 200, healthPayload(gateway));
    }
  });
  dispatcher.register({
    method: "GET",
    path: "/v1/unlimited/doctor",
    protocol: "chat",
    handler: (context) => {
      void handleUnlimitedDoctor(context, gateway);
    }
  });
  dispatcher.register({
    method: "POST",
    path: "/v1/unlimited/hop",
    protocol: "chat",
    handler: (context) => {
      void handleUnlimitedHop(context, gateway);
    }
  });
  dispatcher.register({
    method: "GET",
    path: "/v1/models",
    protocol: "chat",
    handler: (context) => {
      writeJSON(context.response, 200, modelsPayload(gateway));
    }
  });
  for (const [path, protocol] of [
    ["/v1/chat/completions", "chat"],
    ["/v1/responses", "responses"],
    ["/v1/messages", "anthropic"],
    ["/v1/systemone", "systemone"]
  ]) {
    dispatcher.register({
      method: "POST",
      path,
      protocol,
      handler: (context) => {
        void handleCompletion2(context, gateway, protocol);
      }
    });
  }
}
async function handleUnlimitedDoctor(context, gateway) {
  const guard = gateway.runner.guard;
  const pool = mergeEdgePools(await resolveEdgePool());
  guard.setPool(pool);
  const report = await buildDoctorReport(guard, fetch, "node");
  writeJSON(context.response, 200, report);
}
async function handleUnlimitedHop(context, gateway) {
  const guard = gateway.runner.guard;
  const oldEdge = guard.current().edge;
  const pool = mergeEdgePools(await resolveEdgePool());
  guard.setPool(pool);
  const rotated = guard.hop(pool, true);
  const snap = guard.snapshot();
  writeJSON(context.response, 200, {
    status: "rotated",
    old_edge: oldEdge,
    new_edge: rotated.edge,
    prefix64: rotated.prefix64,
    session: rotated.ids.session,
    machine_id: rotated.machineId,
    hops: snap.hops,
    blacklisted_count: snap.blacklist.length
  });
}
async function handleCompletion2(context, gateway, protocol) {
  const scope = serverKeyScope(gateway.serverKeys()[0] ?? "");
  await gateway.handleCompletion(
    protocol,
    context.body,
    context.request.headers,
    context.response,
    scope
  );
}
function healthPayload(gateway) {
  const config = gateway.current();
  const snapshot = gateway.catalog.snapshot();
  return {
    status: "ok",
    version: "dev",
    uptime_seconds: Math.trunc(process.uptime()),
    models: {
      total: snapshot.total,
      exposed: snapshot.exposed,
      zen: snapshot.zen,
      go: snapshot.go,
      stale: snapshot.stale
    },
    keys: {
      zen: config.zen_keys.length,
      go: config.go_keys.length,
      server: config.server_keys.length
    },
    anonymous: config.anonymous
  };
}
function modelsPayload(gateway) {
  const { routes, snapshot } = gateway.catalog.availableModels(
    gateway.hasZenKeys(),
    gateway.hasGoKeys(),
    gateway.current().anonymous
  );
  const created = Math.floor(Date.now() / 1e3);
  const data = routes.map((route) => {
    const metadata = gateway.catalog.metadataForTier(route.id, route.tier);
    const ownedBy = route.id.includes("/") ? "kilo" : "opencode";
    return formatModelEntry(
      route.id,
      metadata,
      route.protocol,
      ownedBy,
      created
    );
  });
  return { object: "list", data, total: snapshot.total, exposed: snapshot.exposed };
}
function writeJSON(response, status, body) {
  const text = `${JSON.stringify(body)}
`;
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(text)
  });
  response.end(text);
}

// src/relay/server.ts
import { Agent as HttpsAgent, request as httpsRequest } from "node:https";
import { timingSafeEqual as timingSafeEqual2 } from "node:crypto";
import { once } from "node:events";
var MAX_RELAY_BODY = 32 * 1024 * 1024;
var RELAY_PATH = "/relay/opencode";
function positiveInt(raw, fallback, max = 1e5) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(Math.floor(parsed), max);
}
function relayConfigFromEnv(env = process.env, tokenOverride) {
  const maxConcurrency = positiveInt(env["RELAY_MAX_CONCURRENCY"], 64, 4096);
  const allowedHosts = (env["RELAY_ALLOWED_HOSTS"] ?? "opencode.ai").split(",").map((host) => host.trim().toLowerCase()).filter((host) => host !== "");
  const servicePort = env["PORT"]?.trim();
  const relayPortSet = env["RELAY_PORT"]?.trim() !== void 0 && env["RELAY_PORT"]?.trim() !== "";
  const defaultHost = servicePort !== void 0 && servicePort !== "" && !relayPortSet ? "0.0.0.0" : "127.0.0.1";
  const token = (tokenOverride ?? env["RELAY_AUTH_TOKEN"] ?? env["RELAY_TOKEN"] ?? "").trim();
  return {
    host: (env["RELAY_HOST"] ?? env["HOST"] ?? defaultHost).trim() || defaultHost,
    port: positiveInt(env["RELAY_PORT"] ?? servicePort, 8090),
    token,
    allowedHosts: allowedHosts.length > 0 ? allowedHosts : ["opencode.ai"],
    maxConcurrency,
    maxQueue: positiveInt(env["RELAY_MAX_QUEUE"], 512, 1e5),
    queueTimeoutMs: positiveInt(env["RELAY_QUEUE_TIMEOUT_MS"], 3e4, 36e5),
    timeoutMs: positiveInt(env["RELAY_TIMEOUT_MS"], 3e5, 36e5),
    maxSockets: positiveInt(env["RELAY_MAX_SOCKETS"], maxConcurrency, 4096)
  };
}
var DEFAULT_RELAY_CONFIG = {
  host: "127.0.0.1",
  port: 8090,
  token: "",
  allowedHosts: ["opencode.ai"],
  maxConcurrency: 64,
  maxQueue: 512,
  queueTimeoutMs: 3e4,
  timeoutMs: 3e5,
  maxSockets: 64
};
function createDefaultSender(agent) {
  return (input, signal) => new Promise((resolve3, reject) => {
    const req = httpsRequest(
      {
        protocol: input.url.protocol,
        hostname: input.url.hostname,
        port: input.url.port,
        path: `${input.url.pathname}${input.url.search}`,
        method: "POST",
        headers: input.headers,
        ciphers: OPENCODE_TLS_CIPHERS,
        agent,
        signal
      },
      (res) => {
        resolve3({
          status: res.statusCode ?? 0,
          headers: res.headers,
          stream: res
        });
      }
    );
    req.setTimeout(input.timeoutMs, () => {
      req.destroy(new Error("relay upstream timeout"));
    });
    req.on("error", reject);
    req.end(input.body);
  });
}
var ConcurrencyLimiter = class {
  constructor(maxConcurrency, maxQueue, queueTimeoutMs) {
    this.maxConcurrency = maxConcurrency;
    this.maxQueue = maxQueue;
    this.queueTimeoutMs = queueTimeoutMs;
  }
  maxConcurrency;
  maxQueue;
  queueTimeoutMs;
  active = 0;
  queue = [];
  acquire() {
    if (this.active < this.maxConcurrency) {
      this.active += 1;
      return Promise.resolve(this.makeRelease());
    }
    if (this.queue.length >= this.maxQueue) {
      return Promise.resolve(void 0);
    }
    return new Promise((resolve3) => {
      let entry;
      const timer = setTimeout(() => {
        const index = this.queue.indexOf(entry);
        if (index >= 0) {
          this.queue.splice(index, 1);
        }
        resolve3(void 0);
      }, this.queueTimeoutMs);
      entry = { resolve: resolve3, timer };
      this.queue.push(entry);
    });
  }
  stats() {
    return { active: this.active, queued: this.queue.length };
  }
  makeRelease() {
    let released = false;
    return () => {
      if (released) {
        return;
      }
      released = true;
      const next = this.queue.shift();
      if (next !== void 0) {
        clearTimeout(next.timer);
        next.resolve(this.makeRelease());
      } else {
        this.active = Math.max(0, this.active - 1);
      }
    };
  }
};
function tokenMatches(expected, provided) {
  if (expected === "") {
    return true;
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual2(a, b);
}
function providedToken(request) {
  const header = request.headers["x-relay-token"];
  if (typeof header === "string" && header !== "") {
    return header;
  }
  const auth = request.headers["authorization"];
  if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}
function allowedTarget(raw, allowedHosts) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return void 0;
  }
  if (url.protocol !== "https:") {
    return void 0;
  }
  const host = url.hostname.toLowerCase();
  const allowed = allowedHosts.some(
    (entry) => host === entry || host.endsWith(`.${entry}`)
  );
  return allowed ? url : void 0;
}
function writeJson(response, status, body, extraHeaders = {}) {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": String(Buffer.byteLength(text)),
    ...extraHeaders
  });
  response.end(text);
}
async function readBody3(request, limit) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > limit) {
      throw new Error("request body is too large");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks, total);
}
var SKIPPED_REQUEST_HEADERS = /* @__PURE__ */ new Set([
  "host",
  "connection",
  "keep-alive",
  "content-length",
  "transfer-encoding",
  "accept-encoding",
  "upgrade",
  "via",
  "forwarded",
  "x-real-ip",
  "x-relay-url",
  "x-relay-token"
]);
function forwardedRequestHeaders(request, bodyLength) {
  const headers = {};
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === void 0) {
      continue;
    }
    const lower = name.toLowerCase();
    if (SKIPPED_REQUEST_HEADERS.has(lower) || lower.startsWith("cf-") || lower.startsWith("x-forwarded-")) {
      continue;
    }
    headers[lower] = Array.isArray(value) ? value.join(", ") : value;
  }
  headers["content-length"] = String(bodyLength);
  return headers;
}
function responseHeaders(upstreamHeaders) {
  const headers = {};
  for (const [name, value] of Object.entries(upstreamHeaders)) {
    if (value === void 0) {
      continue;
    }
    const lower = name.toLowerCase();
    if (lower === "connection" || lower === "keep-alive" || lower === "transfer-encoding" || lower === "upgrade") {
      continue;
    }
    headers[name] = value;
  }
  return headers;
}
function createRelayHandler(overrides = {}, deps = {}) {
  const config = { ...DEFAULT_RELAY_CONFIG, ...overrides };
  const agent = new HttpsAgent({
    keepAlive: true,
    maxSockets: config.maxSockets,
    maxFreeSockets: Math.min(config.maxSockets, 32),
    keepAliveMsecs: 15e3,
    ciphers: OPENCODE_TLS_CIPHERS
  });
  const limiter = new ConcurrencyLimiter(
    config.maxConcurrency,
    config.maxQueue,
    config.queueTimeoutMs
  );
  const sendUpstream = deps.sendUpstream ?? createDefaultSender(agent);
  async function handle(request, response) {
    const url = new URL(request.url ?? "/", "http://relay.local");
    if (request.method === "GET" && (url.pathname === "/healthz" || url.pathname === "/relay/health")) {
      writeJson(response, 200, {
        status: "ok",
        relay: true,
        ...limiter.stats(),
        max_concurrency: config.maxConcurrency,
        max_queue: config.maxQueue
      });
      return;
    }
    if (request.method !== "POST" || url.pathname !== RELAY_PATH) {
      writeJson(response, 404, { error: { message: "not found", type: "invalid_request_error" } });
      return;
    }
    if (!tokenMatches(config.token, providedToken(request))) {
      writeJson(response, 401, { error: { message: "invalid relay token", type: "authentication_error" } });
      return;
    }
    const rawTarget = request.headers["x-relay-url"];
    if (typeof rawTarget !== "string" || rawTarget === "") {
      writeJson(response, 400, { error: { message: "x-relay-url is required", type: "invalid_request_error" } });
      return;
    }
    const target = allowedTarget(rawTarget, config.allowedHosts);
    if (target === void 0) {
      writeJson(response, 400, { error: { message: "relay target is not allowed", type: "invalid_request_error" } });
      return;
    }
    let body;
    try {
      body = await readBody3(request, MAX_RELAY_BODY);
    } catch (error) {
      writeJson(response, 413, {
        error: {
          message: error instanceof Error ? error.message : "request body is too large",
          type: "invalid_request_error"
        }
      });
      return;
    }
    const release = await limiter.acquire();
    if (release === void 0) {
      writeJson(
        response,
        503,
        { error: { message: "relay is busy; retry shortly", type: "overloaded_error" } },
        { "Retry-After": "1" }
      );
      return;
    }
    const abort = new AbortController();
    const onClientClose = () => {
      if (!response.writableEnded) {
        abort.abort();
      }
    };
    response.on("close", onClientClose);
    try {
      const upstream = await sendUpstream(
        {
          url: target,
          headers: forwardedRequestHeaders(request, body.length),
          body,
          timeoutMs: config.timeoutMs
        },
        abort.signal
      );
      if (response.destroyed) {
        return;
      }
      response.writeHead(upstream.status, responseHeaders(upstream.headers));
      for await (const chunk of upstream.stream) {
        if (abort.signal.aborted || response.destroyed) {
          break;
        }
        if (!response.write(chunk)) {
          await once(response, "drain");
        }
      }
      if (!response.destroyed) {
        response.end();
      }
    } catch {
      if (!response.headersSent) {
        writeJson(response, 502, {
          error: { message: "relay upstream request failed", type: "upstream_error" }
        });
      } else if (!response.destroyed) {
        response.destroy();
      }
    } finally {
      response.off("close", onClientClose);
      release();
    }
  }
  const handler2 = ((request, response) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) {
        writeJson(response, 500, { error: { message: "internal relay error", type: "server_error" } });
      } else if (!response.destroyed) {
        response.destroy();
      }
    });
  });
  handler2.close = () => {
    agent.destroy();
  };
  return handler2;
}

// src/platform/app.ts
function writeServerError(response, message) {
  const body = `${JSON.stringify({ error: { message, type: "server_error" } })}
`;
  response.writeHead(500, {
    "Content-Type": "application/json",
    "Content-Length": String(Buffer.byteLength(body))
  });
  response.end(body);
}
function createPlatformApp(env = process.env) {
  let state;
  const initialize = () => {
    if (state === void 0) {
      const config = configFromEnv(env);
      const gateway = new Gateway(config);
      void gateway.startBackgroundTasks();
      const dispatcher = new RequestDispatcher(() => gateway.serverKeys());
      registerRoutes(dispatcher, gateway);
      const relay = createRelayHandler(relayConfigFromEnv(env));
      state = { gateway, dispatcher, relay };
    }
    return state;
  };
  const handler2 = (request, response) => {
    let current;
    try {
      current = initialize();
    } catch (error) {
      writeServerError(
        response,
        error instanceof Error ? error.message : "configuration error"
      );
      return;
    }
    const path = (request.url ?? "").split("?")[0] ?? "";
    if (path.startsWith("/relay/")) {
      current.relay(request, response);
      return;
    }
    void current.dispatcher.dispatch(request, response).catch((error) => {
      if (!response.headersSent) {
        writeServerError(response, error instanceof Error ? error.message : "internal error");
      } else if (!response.destroyed) {
        response.end();
      }
    });
  };
  return {
    handler: handler2,
    close() {
      state?.gateway.stopBackgroundTasks();
      state?.relay.close();
      state = void 0;
    }
  };
}

// src/platform/vercel.ts
var app = createPlatformApp();
function handler(request, response) {
  app.handler(request, response);
}
export {
  handler as default
};
