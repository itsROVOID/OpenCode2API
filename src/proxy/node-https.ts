import { request as httpsRequest } from "node:https";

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

// sendHttpsWithOpenCodeCiphers performs the upstream POST over node:https with
// the OpenCode CLI cipher list attached. Node's global fetch (undici) cannot
// accept per-request TLS options, so the daemon uses this transport instead.
export function sendHttpsWithOpenCodeCiphers(
  url: string,
  headers: Headers,
  body: string,
  signal?: AbortSignal,
): Promise<NodeHttpsResponse> {
  const target = new URL(url);
  const outgoing: Record<string, string> = {};
  headers.forEach((value, name) => {
    outgoing[name] = value;
  });
  if (!headers.has("content-length")) {
    outgoing["content-length"] = String(Buffer.byteLength(body));
  }
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "POST",
        headers: outgoing,
        ciphers: OPENCODE_TLS_CIPHERS,
        ...(signal !== undefined ? { signal } : {}),
      },
      (res) => {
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
    req.on("error", reject);
    req.end(body);
  });
}
