// Free proxy list source validation. Sources are fetched by the daemon, so
// they are restricted to https JSON endpoints on the allowlisted mirrors that
// publish the proxyscrape/free-proxy-list data. Error messages never echo the
// raw input.

export const FREE_PROXY_SOURCE_HOSTS = [
  "cdn.jsdelivr.net",
  "raw.githubusercontent.com",
] as const;

export const FREE_PROXY_PROTOCOLS = ["http", "https", "socks5", "socks5h"] as const;

export const MAX_FREE_PROXY_COUNTRIES = 32;
export const MAX_FREE_PROXY_SOURCES = 64;
export const MAX_FREE_PROXY_SOURCE_URLS = 64;

export const FREE_PROXY_ALL_SOURCE =
  "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/all/data.json";

export const FREE_PROXY_COUNTRY_SOURCE =
  "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/countries/{cc}/data.json";

export const DEFAULT_FREE_PROXY_SOURCES = [
  FREE_PROXY_COUNTRY_SOURCE,
  FREE_PROXY_ALL_SOURCE,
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

export function isAllowedFreeProxySource(raw: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") {
    return false;
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (!(FREE_PROXY_SOURCE_HOSTS as readonly string[]).includes(host)) {
    return false;
  }
  return parsed.pathname.toLowerCase().endsWith(".json");
}

const COUNTRY_TEMPLATE = "{cc}";

// buildFreeProxySourceUrls expands {cc} templates for the selected countries.
// When countries are selected and a template exists, plain all-countries
// sources are skipped so the daemon does not download and discard the full
// list. Without countries, only plain sources are used.
export function buildFreeProxySourceUrls(
  sources: readonly string[],
  countries: readonly string[],
): string[] {
  const templates = sources.filter((source) => source.includes(COUNTRY_TEMPLATE));
  const plain = sources.filter((source) => !source.includes(COUNTRY_TEMPLATE));
  const codes = countries
    .map((country) => country.trim().toLowerCase())
    .filter((country) => /^[a-z]{2}$/.test(country));

  const candidates: string[] = [];
  if (codes.length > 0 && templates.length > 0) {
    for (const template of templates) {
      for (const code of codes) {
        candidates.push(template.split(COUNTRY_TEMPLATE).join(code));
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
}

function recordString(
  value: Record<string, unknown>,
  key: string,
): string | undefined {
  const entry = value[key];
  return typeof entry === "string" ? entry : undefined;
}

// extractFreeProxyUrls turns a proxyscrape JSON list into proxy URLs, dropping
// entries with unsupported protocols, invalid addresses or ports, and entries
// outside the allowed protocols/countries. Output preserves source order and is
// capped to maxCandidates.
export function extractFreeProxyUrls(
  text: string,
  options: FreeProxyFilterOptions,
): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("invalid free proxy source JSON");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("invalid free proxy source JSON");
  }

  const protocols = new Set(
    options.protocols.map((protocol) => protocol.trim().toLowerCase()),
  );
  const countries = new Set(
    options.countries.map((country) => country.trim().toUpperCase()),
  );
  const limit = Math.max(0, Math.floor(options.maxCandidates));
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const raw of parsed) {
    if (urls.length >= limit) {
      break;
    }
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      continue;
    }
    const record = raw as Record<string, unknown>;
    const protocol = recordString(record, "protocol")?.trim().toLowerCase();
    if (protocol === undefined || !protocols.has(protocol)) {
      continue;
    }
    if (!(FREE_PROXY_PROTOCOLS as readonly string[]).includes(protocol)) {
      continue;
    }
    const ip = recordString(record, "ip")?.trim();
    const ipVersion = ip === undefined ? 0 : ipVersionOf(ip);
    if (ip === undefined || ipVersion === 0) {
      continue;
    }
    if (
      ipVersion === 4 ? !isPublicIpv4(ip) : !isPublicIpv6(ip)
    ) {
      continue;
    }
    const port = record["port"];
    if (
      typeof port !== "number" ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      continue;
    }
    if (countries.size > 0) {
      const code = recordString(record, "country_code")?.trim().toUpperCase();
      if (code === undefined || !countries.has(code)) {
        continue;
      }
    }
    const host = ipVersion === 6 ? `[${ip}]` : ip;
    const url = `${protocol}://${host}:${port}`;
    if (seen.has(url)) {
      continue;
    }
    seen.add(url);
    urls.push(url);
  }
  return urls;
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
      headers: { accept: "application/json" },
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
