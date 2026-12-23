// Free proxy list source validation and parsing. Sources are fetched by the
// daemon, so they are restricted to https JSON or plain-text endpoints on the
// allowlisted mirrors that publish maintained free-proxy lists. Error messages
// never echo the raw input.

export const FREE_PROXY_SOURCE_HOSTS = [
  "cdn.jsdelivr.net",
  "raw.githubusercontent.com",
] as const;

export const FREE_PROXY_PROTOCOLS = ["http", "https", "socks5", "socks5h"] as const;

export const MAX_FREE_PROXY_COUNTRIES = 32;
export const MAX_FREE_PROXY_SOURCES = 64;
export const MAX_FREE_PROXY_SOURCE_URLS = 64;

const PROXYSCRAPE_MIRROR =
  "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main";
const PROXIFLY_MIRROR =
  "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main";
const SPEEDX_LIST =
  "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master";
const MONOSANS_LIST =
  "https://raw.githubusercontent.com/monosans/proxy-list/main";
const IPLOCATE_LIST =
  "https://raw.githubusercontent.com/iplocate/free-proxy-list/main";
const VAKHOV_LIST =
  "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master";
const ROOSTERKID_LIST =
  "https://raw.githubusercontent.com/roosterkid/openproxylist/main";

export const FREE_PROXY_ALL_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/all/data.json`;

export const FREE_PROXY_COUNTRY_SOURCE = `${PROXYSCRAPE_MIRROR}/proxies/countries/{cc}/data.json`;

// DEFAULT_FREE_PROXY_SOURCES combines independently maintained lists so one
// list going stale cannot empty the pool. Country templates are only expanded
// when countries are selected; non-template plain-text lists carry no country
// metadata and are skipped in that case, while country-scoped templates use
// their URL country as the fallback for schemeless entries.
export const DEFAULT_FREE_PROXY_SOURCES = [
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
  `${ROOSTERKID_LIST}/SOCKS5_RAW.txt`,
] as const;

function isValidIpv4(value: string): boolean {
  const parts = value.split(".");
  if (parts.length !== 4) {
    return false;
  }
  return parts.every(
    (part) => /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255,
  );
}

function isValidIpv6(raw: string): boolean {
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
  const split = (part: string): string[] => (part === "" ? [] : part.split(":"));
  const groups = [
    ...split(halves[0] ?? ""),
    ...(halves.length === 2 ? split(halves[1] ?? "") : []),
  ];
  if (groups.some((group) => !/^[0-9a-fA-F]{1,4}$/.test(group))) {
    return false;
  }
  return halves.length === 2 ? groups.length < 8 : groups.length === 8;
}

function ipVersionOf(value: string): 0 | 4 | 6 {
  if (isValidIpv4(value)) {
    return 4;
  }
  if (isValidIpv6(value)) {
    return 6;
  }
  return 0;
}

// parseIpv4Parts splits a validated dotted-quad into octets.
function parseIpv4Parts(value: string): [number, number, number, number] {
  const parts = value.split(".").map(Number);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 0];
}

// isPublicIpv4 rejects loopback, private, link-local, carrier-grade NAT,
// multicast and reserved addresses so a poisoned free-proxy list cannot direct
// probe traffic at internal services.
function isPublicIpv4(value: string): boolean {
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

// ipv6Groups expands a validated IPv6 literal into eight 16-bit groups.
function ipv6Groups(raw: string): number[] | undefined {
  if (!isValidIpv6(raw)) {
    return undefined;
  }
  let value = raw;
  const lastColon = value.lastIndexOf(":");
  if (value.slice(lastColon + 1).includes(".")) {
    const [a, b, c, d] = parseIpv4Parts(value.slice(lastColon + 1));
    value = `${value.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = value.split("::");
  const split = (part: string): string[] => (part === "" ? [] : part.split(":"));
  const left = split(halves[0] ?? "");
  const right = halves.length === 2 ? split(halves[1] ?? "") : [];
  const fill = 8 - left.length - right.length;
  const groups = [
    ...left,
    ...Array<string>(Math.max(fill, 0)).fill("0"),
    ...right,
  ];
  return groups.slice(0, 8).map((group) => Number.parseInt(group, 16));
}

// isPublicIpv6 rejects loopback, unspecified, ULA, link-local, multicast and
// non-public IPv4-mapped or NAT64 addresses.
function isPublicIpv6(raw: string): boolean {
  const groups = ipv6Groups(raw);
  if (groups === undefined) {
    return false;
  }
  const first = groups[0] ?? 0;
  if (groups.every((group) => group === 0)) {
    return false;
  }
  if (groups.slice(0, 7).every((group) => group === 0) && groups[7] === 1) {
    return false;
  }
  if ((first & 0xfe00) === 0xfc00) {
    return false;
  }
  if ((first & 0xffc0) === 0xfe80) {
    return false;
  }
  if ((first & 0xff00) === 0xff00) {
    return false;
  }
  const mapped =
    groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
  const nat64 =
    first === 0x64 &&
    groups[1] === 0xff9b &&
    groups.slice(2, 6).every((group) => group === 0);
  if (mapped || nat64) {
    const hi = groups[6] ?? 0;
    const lo = groups[7] ?? 0;
    const embedded = `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
    return isPublicIpv4(embedded);
  }
  return true;
}

export type FreeProxySourceFormat = "json" | "text";

const SOURCE_EXTENSIONS: ReadonlyArray<readonly [string, FreeProxySourceFormat]> = [
  [".json", "json"],
  [".txt", "text"],
];

// freeProxySourceFormat returns the parser to use for an allowlisted source, or
// undefined when the URL is not an allowlisted https JSON or plain-text list.
export function freeProxySourceFormat(
  raw: string,
): FreeProxySourceFormat | undefined {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== "https:") {
    return undefined;
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return undefined;
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return undefined;
  }
  const host = parsed.hostname.toLowerCase();
  if (!(FREE_PROXY_SOURCE_HOSTS as readonly string[]).includes(host)) {
    return undefined;
  }
  const path = parsed.pathname.toLowerCase();
  for (const [extension, format] of SOURCE_EXTENSIONS) {
    if (path.endsWith(extension)) {
      return format;
    }
  }
  return undefined;
}

export function isAllowedFreeProxySource(raw: string): boolean {
  return freeProxySourceFormat(raw) !== undefined;
}

const COUNTRY_TEMPLATE_UPPER = "{CC}";
const COUNTRY_TEMPLATE_LOWER = "{cc}";

function hasCountryTemplate(source: string): boolean {
  return (
    source.includes(COUNTRY_TEMPLATE_UPPER) ||
    source.includes(COUNTRY_TEMPLATE_LOWER)
  );
}

function expandCountryTemplate(template: string, code: string): string {
  return template
    .split(COUNTRY_TEMPLATE_UPPER)
    .join(code)
    .split(COUNTRY_TEMPLATE_LOWER)
    .join(code.toLowerCase());
}

// defaultProtocolForSource infers the proxy scheme for plain ip:port lists from
// the file name (socks5.txt, HTTPS_RAW.txt, ...). Lists without a scheme in the
// name are expected to carry scheme-prefixed entries instead.
export function defaultProtocolForSource(raw: string): string | undefined {
  let path: string;
  try {
    path = new URL(raw).pathname;
  } catch {
    return undefined;
  }
  const base = path.split("/").pop() ?? "";
  const tokens = base
    .toLowerCase()
    .split(".")
    .slice(0, -1)
    .join(".")
    .split(/[^a-z0-9]+/)
    .filter((token) => token !== "");
  if (tokens.includes("socks5")) {
    return "socks5";
  }
  if (tokens.includes("https")) {
    return "https";
  }
  if (tokens.includes("http")) {
    return "http";
  }
  return undefined;
}

// countryForSource returns the two-letter country code of a country-scoped
// source path such as /proxies/countries/DE/data.txt, or undefined when the
// URL has no country segment. Plain-text country lists carry no per-row
// metadata, so this is the fallback country for their entries.
export function countryForSource(raw: string): string | undefined {
  let pathname: string;
  try {
    pathname = new URL(raw).pathname;
  } catch {
    return undefined;
  }
  const segments = pathname.split("/").filter((segment) => segment !== "");
  const index = segments.findIndex(
    (segment) => segment.toLowerCase() === "countries",
  );
  if (index < 0 || index + 1 >= segments.length) {
    return undefined;
  }
  const code = (segments[index + 1] ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : undefined;
}

// buildFreeProxySourceUrls expands {cc}/{CC} templates for the selected
// countries. When countries are selected and a template exists, plain
// all-countries sources are skipped so the daemon does not download and discard
// the full list. Without countries, only plain sources are used.
export function buildFreeProxySourceUrls(
  sources: readonly string[],
  countries: readonly string[],
): string[] {
  const templates = sources.filter((source) => hasCountryTemplate(source));
  const plain = sources.filter((source) => !hasCountryTemplate(source));
  const codes = countries
    .map((country) => country.trim().toUpperCase())
    .filter((country) => /^[A-Z]{2}$/.test(country));

  const candidates: string[] = [];
  if (codes.length > 0 && templates.length > 0) {
    for (const template of templates) {
      for (const code of codes) {
        candidates.push(expandCountryTemplate(template, code));
      }
    }
  } else {
    candidates.push(...plain);
  }

  const seen = new Set<string>();
  const urls: string[] = [];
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

export interface FreeProxyFilterOptions {
  protocols: readonly string[];
  countries: readonly string[];
  maxCandidates: number;
  format?: FreeProxySourceFormat;
  defaultProtocol?: string;
  country?: string;
}

interface CandidateContext {
  protocols: Set<string>;
  countries: Set<string>;
  fallbackCountry: string | undefined;
}

function recordString(
  value: Record<string, unknown>,
  key: string,
): string | undefined {
  const entry = value[key];
  return typeof entry === "string" ? entry : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSupportedProtocol(protocol: string): boolean {
  return (FREE_PROXY_PROTOCOLS as readonly string[]).includes(protocol);
}

function allowsProtocol(allowed: Set<string>, protocol: string): boolean {
  if (allowed.has(protocol)) {
    return true;
  }
  return protocol === "socks5" && allowed.has("socks5h");
}

function candidateUrl(
  context: CandidateContext,
  protocolRaw: string,
  hostRaw: string,
  port: number,
  country: string | undefined,
): string | undefined {
  const protocol = protocolRaw.trim().toLowerCase();
  if (!isSupportedProtocol(protocol) || !allowsProtocol(context.protocols, protocol)) {
    return undefined;
  }
  const host = hostRaw.trim().replace(/^\[(.*)\]$/, "$1");
  const version = ipVersionOf(host);
  if (version === 0) {
    return undefined;
  }
  if (version === 4 ? !isPublicIpv4(host) : !isPublicIpv6(host)) {
    return undefined;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return undefined;
  }
  if (context.countries.size > 0) {
    const code = (country ?? context.fallbackCountry)?.trim().toUpperCase();
    if (code === undefined || !context.countries.has(code)) {
      return undefined;
    }
  }
  const renderedHost = version === 6 ? `[${host}]` : host;
  return `${protocol}://${renderedHost}:${port}`;
}

function splitHostPort(
  value: string,
): { host: string; port: number } | undefined {
  const text = value.trim();
  if (text === "") {
    return undefined;
  }
  let host: string;
  let portText: string;
  if (text.startsWith("[")) {
    const end = text.indexOf("]");
    if (end < 0) {
      return undefined;
    }
    const rest = text.slice(end + 1);
    if (!rest.startsWith(":")) {
      return undefined;
    }
    host = text.slice(1, end);
    portText = rest.slice(1);
  } else {
    const index = text.lastIndexOf(":");
    if (index <= 0) {
      return undefined;
    }
    host = text.slice(0, index);
    portText = text.slice(index + 1);
    if (host.includes(":")) {
      return undefined;
    }
  }
  if (!/^[0-9]{1,5}$/.test(portText)) {
    return undefined;
  }
  return { host, port: Number(portText) };
}

// proxyLineCandidate parses either "scheme://host:port" or "host:port" with an
// explicit default protocol. Credentials, paths and extra components are
// rejected so a list entry cannot smuggle anything beyond a host and port.
function proxyLineCandidate(
  value: string,
  context: CandidateContext,
  defaultProtocol: string | undefined,
  country: string | undefined,
): string | undefined {
  const text = value.trim();
  if (text === "") {
    return undefined;
  }
  const separator = text.indexOf("://");
  if (separator >= 0) {
    const scheme = text.slice(0, separator).trim().toLowerCase();
    const authority = text.slice(separator + 3).trim();
    if (
      scheme === "" ||
      authority === "" ||
      authority.includes("@") ||
      authority.includes("/") ||
      authority.includes("?") ||
      authority.includes("#")
    ) {
      return undefined;
    }
    const parts = splitHostPort(authority);
    if (parts === undefined) {
      return undefined;
    }
    return candidateUrl(context, scheme, parts.host, parts.port, country);
  }
  if (defaultProtocol === undefined) {
    return undefined;
  }
  const parts = splitHostPort(text);
  if (parts === undefined) {
    return undefined;
  }
  return candidateUrl(context, defaultProtocol, parts.host, parts.port, country);
}

function portOf(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : undefined;
  }
  if (typeof value === "string" && /^[0-9]{1,5}$/.test(value.trim())) {
    return Number(value.trim());
  }
  return undefined;
}

function enabledFlag(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

// recordProtocol picks the protocol advertised by a JSON record: an explicit
// protocol string, an array of protocols, or per-protocol boolean/numeric flags.
function recordProtocol(
  record: Record<string, unknown>,
  allowed: Set<string>,
): string | undefined {
  const explicit = recordString(record, "protocol")?.trim().toLowerCase();
  if (explicit !== undefined && explicit !== "") {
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
  return undefined;
}

function recordCountry(record: Record<string, unknown>): string | undefined {
  const candidates = [
    recordString(record, "country_code"),
    recordString(record, "countryCode"),
    recordString(record, "country"),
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
    if (code !== undefined && /^[A-Z]{2}$/.test(code)) {
      return code;
    }
  }
  return undefined;
}

function jsonRecords(parsed: unknown): unknown[] | undefined {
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
  return undefined;
}

function extractJsonCandidates(
  text: string,
  context: CandidateContext,
  limit: number,
): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("invalid free proxy source JSON");
  }
  const records = jsonRecords(parsed);
  if (records === undefined) {
    throw new Error("invalid free proxy source JSON");
  }

  const seen = new Set<string>();
  const urls: string[] = [];
  for (const raw of records) {
    if (urls.length >= limit) {
      break;
    }
    if (!isRecord(raw)) {
      continue;
    }
    const country = recordCountry(raw);
    let url: string | undefined;
    const proxy = recordString(raw, "proxy");
    if (proxy !== undefined) {
      url = proxyLineCandidate(proxy, context, undefined, country);
    }
    if (url === undefined) {
      const protocol = recordProtocol(raw, context.protocols);
      const host = recordString(raw, "ip") ?? recordString(raw, "host");
      const port = portOf(raw["port"]);
      if (protocol !== undefined && host !== undefined && port !== undefined) {
        url = candidateUrl(context, protocol, host, port, country);
      }
    }
    if (url === undefined || seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

function extractTextCandidates(
  text: string,
  context: CandidateContext,
  limit: number,
  defaultProtocol: string | undefined,
): string[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const line of lines) {
    if (urls.length >= limit) {
      break;
    }
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }
    const url = proxyLineCandidate(trimmed, context, defaultProtocol, undefined);
    if (url === undefined || seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

function detectSourceFormat(text: string): FreeProxySourceFormat {
  const head = text.replace(/^\uFEFF/, "").trimStart().slice(0, 1);
  if (head === "<") {
    throw new Error("invalid free proxy source JSON");
  }
  return head === "[" || head === "{" ? "json" : "text";
}

// extractFreeProxyUrls turns fetched list text into proxy URLs, dropping
// entries with unsupported protocols, invalid or non-public addresses, invalid
// ports, and entries outside the allowed protocols/countries. Output preserves
// source order and is capped to maxCandidates.
export function extractFreeProxyUrls(
  text: string,
  options: FreeProxyFilterOptions,
): string[] {
  const context: CandidateContext = {
    protocols: new Set(
      options.protocols.map((protocol) => protocol.trim().toLowerCase()),
    ),
    countries: new Set(
      options.countries.map((country) => country.trim().toUpperCase()),
    ),
    fallbackCountry: options.country?.trim().toUpperCase(),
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
    options.defaultProtocol?.trim().toLowerCase(),
  );
}

// mergeFreeProxyCandidates interleaves per-source candidate lists round-robin
// so no single large list fills the candidate budget, deduping across sources
// and stopping at limit.
export function mergeFreeProxyCandidates(
  lists: ReadonlyArray<readonly string[]>,
  limit: number,
): string[] {
  const cap = Math.max(0, Math.floor(limit));
  const seen = new Set<string>();
  const merged: string[] = [];
  const maxLength = lists.reduce((max, list) => Math.max(max, list.length), 0);
  for (let index = 0; index < maxLength && merged.length < cap; index += 1) {
    for (const list of lists) {
      const candidate = list[index];
      if (candidate === undefined || seen.has(candidate)) {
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

export const DEFAULT_FREE_PROXY_SOURCE_MAX_BYTES = 2 * 1024 * 1024;

export interface FetchFreeProxySourceOptions {
  timeoutMs: number;
  maxBytes?: number;
  fetchImpl?: typeof fetch;
}

async function readCappedText(
  response: Response,
  maxBytes: number,
): Promise<string> {
  const body = response.body;
  if (body === null) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("free proxy source response exceeds size limit");
    }
    return text;
  }
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (value !== undefined) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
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

// fetchFreeProxySource downloads one allowlisted source with redirects disabled
// and hard limits on time and response bytes.
export async function fetchFreeProxySource(
  url: string,
  options: FetchFreeProxySourceOptions,
): Promise<string> {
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
      headers: { accept: "application/json, text/plain, */*" },
    });
    if (!response.ok) {
      throw new Error(`free proxy source returned HTTP ${response.status}`);
    }
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
      await response.body?.cancel().catch(() => undefined);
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
