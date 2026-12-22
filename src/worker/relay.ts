import {
  CandidateCircuitBreaker,
  DEFAULT_COOLDOWN_MS,
} from "../unlimited/rate-limit.js";

// Relay endpoints are configured as a comma/newline list in UPSTREAM_RELAY.
// Each entry is a base URL (the /relay/opencode path is appended when the URL
// has no path) so multiple relays with distinct egress IPs can share the free
// quota without any single host becoming a bottleneck.
export function parseRelayEndpoints(raw: string | undefined): string[] {
  if (raw === undefined || raw.trim() === "") {
    return [];
  }
  const endpoints: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(/[,\n]/)) {
    const trimmed = part.trim();
    if (trimmed === "") {
      continue;
    }
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      continue;
    }
    if (url.pathname === "" || url.pathname === "/") {
      url.pathname = "/relay/opencode";
    }
    const normalized = url.toString().replace(/\/+$/, "");
    if (seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    endpoints.push(normalized);
  }
  return endpoints;
}

const MAX_RELAY_TEXT_PEEK = 8192;

const relayBreaker = new CandidateCircuitBreaker();
let relayCursor = 0;

export function resetRelayState(): void {
  relayBreaker.clear();
  relayCursor = 0;
}

export function relayCooldownSnapshot(endpoints: readonly string[]): {
  ready: number;
  cooling: number;
  earliestRemainingMs: number;
} {
  const now = Date.now();
  const ready = endpoints.filter((endpoint) => !relayBreaker.isCooling(endpoint, now)).length;
  return {
    ready,
    cooling: endpoints.length - ready,
    earliestRemainingMs: relayBreaker.earliestCooldownMs(endpoints, (endpoint) => endpoint, now),
  };
}

function isRelayFailoverStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

async function peekErrorText(response: Response): Promise<string> {
  try {
    const text = await response.clone().text();
    return text.slice(0, MAX_RELAY_TEXT_PEEK);
  } catch {
    return "";
  }
}

// createRelayFetch returns a fetch-compatible upstream transport that POSTs
// the prepared OpenCode request to the Node relay (which owns the TLS cipher
// list) and streams the relay's response back untouched.
export function createRelayFetch(
  endpoints: readonly string[],
  token = "",
): typeof fetch {
  const relayEndpoints = endpoints.filter((endpoint) => endpoint !== "");
  return (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (relayEndpoints.length === 0) {
      throw new Error("no relay endpoints configured");
    }
    const targetURL =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const sourceRequest = input instanceof Request ? input : undefined;
    const sourceHeaders = new Headers(init?.headers ?? sourceRequest?.headers);
    let body: string | undefined;
    if (typeof init?.body === "string") {
      body = init.body;
    } else if (init?.body !== undefined && init?.body !== null) {
      body = String(init.body);
    } else if (sourceRequest !== undefined) {
      body = await sourceRequest.text();
    }

    const now = Date.now();
    const ready = relayEndpoints.filter(
      (endpoint) => !relayBreaker.isCooling(endpoint, now),
    );
    if (ready.length === 0) {
      const earliest = relayBreaker.earliestCooldownMs(
        relayEndpoints,
        (endpoint) => endpoint,
        now,
      );
      const retryAfterSec = Math.max(
        1,
        Math.ceil((earliest > 0 ? earliest : DEFAULT_COOLDOWN_MS) / 1000),
      );
      return new Response(
        JSON.stringify({
          error: {
            message: "Upstream relay rate limit cooldown active. Retry later.",
            type: "rate_limit_error",
            param: null,
            code: "rate_limit_exceeded",
          },
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfterSec),
          },
        },
      );
    }

    const start = relayCursor % ready.length;
    relayCursor += 1;
    let lastResponse: Response | undefined;
    let lastError: unknown;

    for (let i = 0; i < ready.length; i += 1) {
      const endpoint = ready[(start + i) % ready.length] as string;
      const relayHeaders = new Headers();
      sourceHeaders.forEach((value, name) => {
        const lower = name.toLowerCase();
        if (
          lower === "host" ||
          lower === "content-length" ||
          lower === "connection" ||
          lower === "transfer-encoding" ||
          lower === "accept-encoding" ||
          lower.startsWith("x-relay-")
        ) {
          return;
        }
        relayHeaders.set(name, value);
      });
      relayHeaders.set("x-relay-url", targetURL);
      if (token !== "") {
        relayHeaders.set("x-relay-token", token);
      }
      try {
        const relayInit: RequestInit = {
          method: "POST",
          headers: relayHeaders,
          ...(body !== undefined ? { body } : {}),
          ...(init?.signal !== undefined && init?.signal !== null
            ? { signal: init.signal }
            : {}),
        };
        const response = await fetch(endpoint, relayInit);
        if (isRelayFailoverStatus(response.status)) {
          const errorText = await peekErrorText(response);
          const failedAt = Date.now();
          relayBreaker.recordFailure(
            endpoint,
            response.status,
            response.headers,
            errorText,
            failedAt,
          );
          lastResponse = response;
          continue;
        }
        relayBreaker.recordSuccess(endpoint, response.headers, Date.now());
        return response;
      } catch (error) {
        lastError = error;
        relayBreaker.recordFailure(endpoint, 0, undefined, "", Date.now());
      }
    }

    if (lastResponse !== undefined) {
      return lastResponse;
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("all relay endpoints failed");
  }) as typeof fetch;
}
