import http, { type ClientRequest, type IncomingMessage } from "node:http";
import https, { type RequestOptions } from "node:https";
import { isIP, type Socket } from "node:net";
import tls from "node:tls";
import { openProxyTunnel } from "./proxy-tunnel.js";
import {
  isDirectRoute,
  type ProxyRoute,
  type ProxyTarget,
} from "./proxy-pool.js";

// The exact cipher suite order the official OpenCode CLI (Bun / BoringSSL)
// presents. The free-tier inference gate refuses any other TLS ClientHello
// with 429 FreeUsageLimitError, even when the headers and body are identical.
// Node's default cipher list is therefore rejected; opting into this one makes
// the same request pass.
export const OPENCODE_TLS_CIPHERS = [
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
  "AES256-SHA",
].join(":");

export interface NodeHttpsResponse {
  status: number;
  headers: Headers;
  stream: AsyncIterable<Uint8Array>;
}

const EDGE_CONNECT_TIMEOUT_MS = 5000;
const EDGE_CONNECT_TIMEOUT_CODE = "EEDGECONNECTTIMEOUT";
const RETRYABLE_EDGE_ERROR_CODES = new Set([
  EDGE_CONNECT_TIMEOUT_CODE,
  "ENETUNREACH",
  "EHOSTUNREACH",
  "ENETDOWN",
  "EHOSTDOWN",
  "EADDRNOTAVAIL",
  "ECONNREFUSED",
]);

interface EdgeTarget {
  readonly address: string;
  readonly family: 6;
}

// parseEdge accepts only global-unicast IPv6 literals: the guard pool is built
// from Cloudflare AAAA ranges, and rejecting loopback/ULA/link-local/mapped
// values keeps a malformed edge from becoming an SSRF-like pin.
function parseEdge(edge: string): EdgeTarget | undefined {
  const address = edge.trim();
  if (isIP(address) !== 6) {
    return undefined;
  }
  const first = address.startsWith("::") ? "0" : (address.split(":")[0] ?? "");
  const hextet = Number.parseInt(first, 16);
  if (!Number.isFinite(hextet) || (hextet & 0xe000) !== 0x2000) {
    return undefined;
  }
  return { address, family: 6 };
}

// edgeLookup pins the DNS answer to the guard-selected edge while leaving the
// request hostname intact for the Host header, TLS SNI, and certificate checks.
function edgeLookup(edge: EdgeTarget): NonNullable<RequestOptions["lookup"]> {
  return (_hostname, options, callback) => {
    if (options.all === true) {
      callback(null, [{ address: edge.address, family: edge.family }]);
      return;
    }
    callback(null, edge.address, edge.family);
  };
}

function isRetryableEdgeError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const candidate = error as { code?: unknown; errors?: unknown };
  if (
    typeof candidate.code === "string" &&
    RETRYABLE_EDGE_ERROR_CODES.has(candidate.code)
  ) {
    return true;
  }
  if (Array.isArray(candidate.errors) && candidate.errors.length > 0) {
    return candidate.errors.every(isRetryableEdgeError);
  }
  return false;
}

function bareHostname(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

function requestOnce(
  target: URL,
  headers: Record<string, string>,
  body: string,
  method: "GET" | "POST",
  edge: EdgeTarget | undefined,
  disableKeepAlive: boolean,
  signal: AbortSignal | undefined,
  connectTimeoutMs: number,
): Promise<NodeHttpsResponse> {
  return new Promise((resolve, reject) => {
    // Edge-pinned requests and their fallback disable the keep-alive agent so
    // a later hop cannot reuse a socket opened to the previous edge.
    const servernameHost = bareHostname(target.hostname);
    const edgeOptions: RequestOptions = disableKeepAlive
      ? {
          agent: false,
          ...(isIP(servernameHost) === 0
            ? { servername: servernameHost }
            : {}),
          ...(edge !== undefined ? { lookup: edgeLookup(edge) } : {}),
        }
      : {};
    let connectTimer: ReturnType<typeof setTimeout> | undefined;
    const clearConnectTimer = (): void => {
      if (connectTimer !== undefined) {
        clearTimeout(connectTimer);
        connectTimer = undefined;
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
        ...(signal !== undefined ? { signal } : {}),
        ...edgeOptions,
      },
      (res) => {
        clearConnectTimer();
        const responseHeaders = new Headers();
        for (const [name, value] of Object.entries(res.headers)) {
          if (Array.isArray(value)) {
            for (const entry of value) {
              responseHeaders.append(name, entry);
            }
          } else if (value !== undefined) {
            responseHeaders.append(name, value);
          }
        }
        resolve({
          status: res.statusCode ?? 0,
          headers: responseHeaders,
          stream: res as AsyncIterable<Uint8Array>,
        });
      },
    );
    req.on("error", (error) => {
      clearConnectTimer();
      reject(error);
    });
    if (edge !== undefined && connectTimeoutMs > 0) {
      connectTimer = setTimeout(() => {
        connectTimer = undefined;
        const timeoutError = Object.assign(
          new Error(`edge ${edge.address} connect timed out`),
          { code: EDGE_CONNECT_TIMEOUT_CODE },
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
    req.end(body === "" ? undefined : body);
  });
}

function abortError(): Error {
  const error = new Error("This operation was aborted");
  error.name = "AbortError";
  return error;
}

function toNodeHttpsResponse(res: IncomingMessage): NodeHttpsResponse {
  const responseHeaders = new Headers();
  for (const [name, value] of Object.entries(res.headers)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        responseHeaders.append(name, entry);
      }
    } else if (value !== undefined) {
      responseHeaders.append(name, value);
    }
  }
  return {
    status: res.statusCode ?? 0,
    headers: responseHeaders,
    stream: res as AsyncIterable<Uint8Array>,
  };
}

function connectTargetTls(
  tunnel: Socket,
  servername: string,
  signal: AbortSignal | undefined,
): Promise<tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const secure = tls.connect({
      socket: tunnel,
      ...(isIP(servername) === 0 ? { servername } : {}),
      ciphers: OPENCODE_TLS_CIPHERS,
    });
    const onSecure = (): void => {
      cleanup();
      resolve(secure);
    };
    const onError = (error: Error): void => {
      cleanup();
      reject(error);
    };
    const onClose = (): void => {
      cleanup();
      reject(new Error("proxy tunnel closed during TLS handshake"));
    };
    const onAbort = (): void => {
      cleanup();
      secure.destroy();
      reject(abortError());
    };
    const cleanup = (): void => {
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

function requestViaProxy(
  target: URL,
  headers: Record<string, string>,
  body: string,
  method: "GET" | "POST",
  proxy: ProxyTarget,
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<NodeHttpsResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let tunnel: Socket | undefined;
    let secure: tls.TLSSocket | undefined;
    let activeRequest: ClientRequest | undefined;

    const cleanup = (): void => {
      signal?.removeEventListener("abort", onAbort);
    };
    const fail = (error: unknown): void => {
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
    const onAbort = (): void => {
      fail(abortError());
    };

    if (signal?.aborted === true) {
      reject(abortError());
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    const host = bareHostname(target.hostname);
    const port = target.port === "" ? 443 : Number(target.port);
    const outgoingHeaders: Record<string, string> = { ...headers };
    if (outgoingHeaders.host === undefined) {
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
            agent: undefined,
            createConnection: () => secureSocket,
            ...(signal !== undefined ? { signal } : {}),
          },
          (res) => {
            if (settled) {
              return;
            }
            settled = true;
            cleanup();
            resolve(toNodeHttpsResponse(res));
          },
        );
        activeRequest.on("error", fail);
        activeRequest.end(body === "" ? undefined : body);
      } catch (error) {
        fail(error);
      }
    })();
  });
}

// sendHttpsWithOpenCodeCiphers performs the upstream POST over node:https with
// the OpenCode CLI cipher list attached. Node's global fetch (undici) cannot
// accept per-request TLS options, so the daemon uses this transport instead.
// A non-empty edge pins the connection to the guard-selected IPv6 prefix. If
// that edge is unreachable before connecting, the call falls back once to
// normal hostname resolution; TLS, post-send, and caller-abort errors propagate.
// A proxy route instead tunnels through the configured egress proxy and never
// falls back to the host's direct address.
export function sendHttpsWithOpenCodeCiphers(
  url: string,
  headers: Headers,
  body: string,
  signal?: AbortSignal,
  edge = "",
  edgeConnectTimeoutMs = EDGE_CONNECT_TIMEOUT_MS,
  proxy?: ProxyRoute,
  method: "GET" | "POST" = "POST",
): Promise<NodeHttpsResponse> {
  const target = new URL(url);
  const outgoing: Record<string, string> = {};
  headers.forEach((value, name) => {
    outgoing[name] = value;
  });
  if (method === "POST" && !headers.has("content-length")) {
    outgoing["content-length"] = String(Buffer.byteLength(body));
  }
  if (proxy !== undefined && !isDirectRoute(proxy)) {
    return requestViaProxy(
      target,
      outgoing,
      body,
      method,
      proxy,
      signal,
      edgeConnectTimeoutMs,
    );
  }
  const edgeTarget = parseEdge(edge);
  if (edgeTarget === undefined) {
    return requestOnce(
      target,
      outgoing,
      body,
      method,
      undefined,
      false,
      signal,
      0,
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
    edgeConnectTimeoutMs,
  ).catch((error: unknown) => {
    if (signal?.aborted === true || !isRetryableEdgeError(error)) {
      throw error;
    }
    return requestOnce(
      target,
      outgoing,
      body,
      method,
      undefined,
      true,
      signal,
      0,
    ).catch((fallbackError: unknown) => {
      if (signal?.aborted === true || !(fallbackError instanceof Error)) {
        throw fallbackError;
      }
      const edgeMessage = error instanceof Error ? error.message : String(error);
      throw new Error(
        `edge ${edgeTarget.address} failed (${edgeMessage}); fallback failed: ${fallbackError.message}`,
        { cause: fallbackError },
      );
    });
  });
}
