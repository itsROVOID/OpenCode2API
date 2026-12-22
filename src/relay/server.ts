import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { Agent as HttpsAgent, request as httpsRequest } from "node:https";
import { timingSafeEqual } from "node:crypto";
import { once } from "node:events";
import { OPENCODE_TLS_CIPHERS } from "../proxy/node-https.js";

export const MAX_RELAY_BODY = 32 * 1024 * 1024;
export const RELAY_PATH = "/relay/opencode";

export interface RelayServerConfig {
  host: string;
  port: number;
  token: string;
  allowedHosts: string[];
  maxConcurrency: number;
  maxQueue: number;
  queueTimeoutMs: number;
  timeoutMs: number;
  maxSockets: number;
}

export interface RelayUpstreamRequest {
  url: URL;
  headers: Record<string, string>;
  body: Buffer;
  timeoutMs: number;
}

export interface RelayUpstreamResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  stream: AsyncIterable<Uint8Array>;
}

export type RelayUpstreamSender = (
  request: RelayUpstreamRequest,
  signal: AbortSignal,
) => Promise<RelayUpstreamResponse>;

export interface RelayServerDeps {
  sendUpstream?: RelayUpstreamSender;
}

function positiveInt(raw: string | undefined, fallback: number, max = 100_000): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(Math.floor(parsed), max);
}

export function relayConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
  tokenOverride?: string,
): RelayServerConfig {
  const maxConcurrency = positiveInt(env["RELAY_MAX_CONCURRENCY"], 64, 4096);
  const allowedHosts = (env["RELAY_ALLOWED_HOSTS"] ?? "opencode.ai")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host !== "");
  const servicePort = env["PORT"]?.trim();
  const relayPortSet = env["RELAY_PORT"]?.trim() !== undefined && env["RELAY_PORT"]?.trim() !== "";
  const defaultHost = servicePort !== undefined && servicePort !== "" && !relayPortSet
    ? "0.0.0.0"
    : "127.0.0.1";
  const token = (tokenOverride ?? env["RELAY_AUTH_TOKEN"] ?? env["RELAY_TOKEN"] ?? "").trim();
  return {
    host: (env["RELAY_HOST"] ?? env["HOST"] ?? defaultHost).trim() || defaultHost,
    port: positiveInt(env["RELAY_PORT"] ?? servicePort, 8090),
    token,
    allowedHosts: allowedHosts.length > 0 ? allowedHosts : ["opencode.ai"],
    maxConcurrency,
    maxQueue: positiveInt(env["RELAY_MAX_QUEUE"], 512, 100_000),
    queueTimeoutMs: positiveInt(env["RELAY_QUEUE_TIMEOUT_MS"], 30_000, 3_600_000),
    timeoutMs: positiveInt(env["RELAY_TIMEOUT_MS"], 300_000, 3_600_000),
    maxSockets: positiveInt(env["RELAY_MAX_SOCKETS"], maxConcurrency, 4096),
  };
}

const DEFAULT_RELAY_CONFIG: RelayServerConfig = {
  host: "127.0.0.1",
  port: 8090,
  token: "",
  allowedHosts: ["opencode.ai"],
  maxConcurrency: 64,
  maxQueue: 512,
  queueTimeoutMs: 30_000,
  timeoutMs: 300_000,
  maxSockets: 64,
};

function createDefaultSender(agent: HttpsAgent): RelayUpstreamSender {
  return (input, signal) =>
    new Promise((resolve, reject) => {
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
          signal,
        },
        (res) => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            stream: res,
          });
        },
      );
      req.setTimeout(input.timeoutMs, () => {
        req.destroy(new Error("relay upstream timeout"));
      });
      req.on("error", reject);
      req.end(input.body);
    });
}

interface QueueEntry {
  resolve: (release: (() => void) | undefined) => void;
  timer: ReturnType<typeof setTimeout>;
}

class ConcurrencyLimiter {
  private active = 0;
  private readonly queue: QueueEntry[] = [];

  constructor(
    private readonly maxConcurrency: number,
    private readonly maxQueue: number,
    private readonly queueTimeoutMs: number,
  ) {}

  acquire(): Promise<(() => void) | undefined> {
    if (this.active < this.maxConcurrency) {
      this.active += 1;
      return Promise.resolve(this.makeRelease());
    }
    if (this.queue.length >= this.maxQueue) {
      return Promise.resolve(undefined);
    }
    return new Promise((resolve) => {
      let entry: QueueEntry;
      const timer = setTimeout(() => {
        const index = this.queue.indexOf(entry);
        if (index >= 0) {
          this.queue.splice(index, 1);
        }
        resolve(undefined);
      }, this.queueTimeoutMs);
      entry = { resolve, timer };
      this.queue.push(entry);
    });
  }

  stats(): { active: number; queued: number } {
    return { active: this.active, queued: this.queue.length };
  }

  private makeRelease(): () => void {
    let released = false;
    return () => {
      if (released) {
        return;
      }
      released = true;
      const next = this.queue.shift();
      if (next !== undefined) {
        clearTimeout(next.timer);
        next.resolve(this.makeRelease());
      } else {
        this.active = Math.max(0, this.active - 1);
      }
    };
  }
}

function tokenMatches(expected: string, provided: string): boolean {
  if (expected === "") {
    return true;
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

function providedToken(request: IncomingMessage): string {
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

function allowedTarget(raw: string, allowedHosts: readonly string[]): URL | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:") {
    return undefined;
  }
  const host = url.hostname.toLowerCase();
  const allowed = allowedHosts.some(
    (entry) => host === entry || host.endsWith(`.${entry}`),
  );
  return allowed ? url : undefined;
}

function writeJson(
  response: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): void {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": String(Buffer.byteLength(text)),
    ...extraHeaders,
  });
  response.end(text);
}

async function readBody(request: IncomingMessage, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
    total += buffer.length;
    if (total > limit) {
      throw new Error("request body is too large");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks, total);
}

const SKIPPED_REQUEST_HEADERS = new Set([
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
  "x-relay-token",
]);

function forwardedRequestHeaders(
  request: IncomingMessage,
  bodyLength: number,
): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined) {
      continue;
    }
    const lower = name.toLowerCase();
    if (
      SKIPPED_REQUEST_HEADERS.has(lower) ||
      lower.startsWith("cf-") ||
      lower.startsWith("x-forwarded-")
    ) {
      continue;
    }
    headers[lower] = Array.isArray(value) ? value.join(", ") : value;
  }
  headers["content-length"] = String(bodyLength);
  return headers;
}

function responseHeaders(
  upstreamHeaders: Record<string, string | string[] | undefined>,
): Record<string, string | string[]> {
  const headers: Record<string, string | string[]> = {};
  for (const [name, value] of Object.entries(upstreamHeaders)) {
    if (value === undefined) {
      continue;
    }
    const lower = name.toLowerCase();
    if (
      lower === "connection" ||
      lower === "keep-alive" ||
      lower === "transfer-encoding" ||
      lower === "upgrade"
    ) {
      continue;
    }
    headers[name] = value;
  }
  return headers;
}

export interface RelayHandler {
  (request: IncomingMessage, response: ServerResponse): void;
  close(): void;
}

export function createRelayHandler(
  overrides: Partial<RelayServerConfig> = {},
  deps: RelayServerDeps = {},
): RelayHandler {
  const config: RelayServerConfig = { ...DEFAULT_RELAY_CONFIG, ...overrides };
  const agent = new HttpsAgent({
    keepAlive: true,
    maxSockets: config.maxSockets,
    maxFreeSockets: Math.min(config.maxSockets, 32),
    keepAliveMsecs: 15_000,
    ciphers: OPENCODE_TLS_CIPHERS,
  });
  const limiter = new ConcurrencyLimiter(
    config.maxConcurrency,
    config.maxQueue,
    config.queueTimeoutMs,
  );
  const sendUpstream = deps.sendUpstream ?? createDefaultSender(agent);

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "http://relay.local");
    if (request.method === "GET" && (url.pathname === "/healthz" || url.pathname === "/relay/health")) {
      writeJson(response, 200, {
        status: "ok",
        relay: true,
        ...limiter.stats(),
        max_concurrency: config.maxConcurrency,
        max_queue: config.maxQueue,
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
    if (target === undefined) {
      writeJson(response, 400, { error: { message: "relay target is not allowed", type: "invalid_request_error" } });
      return;
    }
    let body: Buffer;
    try {
      body = await readBody(request, MAX_RELAY_BODY);
    } catch (error) {
      writeJson(response, 413, {
        error: {
          message: error instanceof Error ? error.message : "request body is too large",
          type: "invalid_request_error",
        },
      });
      return;
    }
    const release = await limiter.acquire();
    if (release === undefined) {
      writeJson(
        response,
        503,
        { error: { message: "relay is busy; retry shortly", type: "overloaded_error" } },
        { "Retry-After": "1" },
      );
      return;
    }
    const abort = new AbortController();
    const onClientClose = (): void => {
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
          timeoutMs: config.timeoutMs,
        },
        abort.signal,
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
          error: { message: "relay upstream request failed", type: "upstream_error" },
        });
      } else if (!response.destroyed) {
        response.destroy();
      }
    } finally {
      response.off("close", onClientClose);
      release();
    }
  }

  const handler = ((request: IncomingMessage, response: ServerResponse) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) {
        writeJson(response, 500, { error: { message: "internal relay error", type: "server_error" } });
      } else if (!response.destroyed) {
        response.destroy();
      }
    });
  }) as RelayHandler;
  handler.close = () => {
    agent.destroy();
  };
  return handler;
}

export function createRelayServer(
  overrides: Partial<RelayServerConfig> = {},
  deps: RelayServerDeps = {},
): Server {
  const handler = createRelayHandler(overrides, deps);
  const server = createServer(handler);
  server.on("close", () => {
    handler.close();
  });
  return server;
}
