import { lookup } from "node:dns/promises";
import net, { isIP } from "node:net";
import tls from "node:tls";
import type { ProxyTarget } from "./proxy-pool.js";

const HANDSHAKE_LIMIT_BYTES = 16 * 1024;

function abortError(): Error {
  const error = new Error("This operation was aborted");
  error.name = "AbortError";
  return error;
}

function proxyConnectError(message: string): Error {
  return Object.assign(new Error(message), { code: "EPROXYCONNECT" });
}

function bareHostname(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

// HandshakeReader buffers bytes from the tunnel during the proxy handshake.
// It must be disposed before the socket is handed to TLS so the listener does
// not consume application data.
class HandshakeReader {
  readonly #socket: net.Socket;
  #buffer = Buffer.alloc(0);
  #pending:
    | {
        readonly kind: "atLeast";
        readonly length: number;
        readonly resolve: (data: Buffer) => void;
        readonly reject: (error: Error) => void;
      }
    | {
        readonly kind: "until";
        readonly delimiter: Buffer;
        readonly limit: number;
        readonly resolve: (data: Buffer) => void;
        readonly reject: (error: Error) => void;
      }
    | undefined;
  #failure: Error | undefined;

  constructor(socket: net.Socket) {
    this.#socket = socket;
    socket.on("data", this.#onData);
    socket.on("error", this.#onError);
    socket.on("close", this.#onClose);
  }

  #onData = (chunk: Buffer | string): void => {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.#buffer = Buffer.concat([this.#buffer, bytes]);
    if (this.#buffer.length > HANDSHAKE_LIMIT_BYTES) {
      const pending = this.#pending;
      this.#pending = undefined;
      this.#buffer = Buffer.alloc(0);
      pending?.reject(proxyConnectError("proxy handshake response too large"));
      return;
    }
    this.#flush();
  };

  #onError = (error: Error): void => {
    this.#failure = error;
    this.#flush();
  };

  #onClose = (): void => {
    if (this.#failure === undefined) {
      this.#failure = proxyConnectError("proxy closed the connection during handshake");
    }
    this.#flush();
  };

  #flush(): void {
    const pending = this.#pending;
    if (pending === undefined) {
      return;
    }
    if (pending.kind === "atLeast") {
      if (this.#buffer.length < pending.length && this.#failure === undefined) {
        return;
      }
      this.#pending = undefined;
      if (this.#buffer.length < pending.length) {
        pending.reject(this.#failure ?? new Error("proxy handshake failed"));
        return;
      }
      const data = this.#buffer.subarray(0, pending.length);
      this.#buffer = this.#buffer.subarray(pending.length);
      pending.resolve(data);
      return;
    }
    const index = this.#buffer.indexOf(pending.delimiter);
    if (index === -1 && this.#failure === undefined) {
      if (this.#buffer.length > pending.limit) {
        this.#pending = undefined;
        pending.reject(proxyConnectError("proxy handshake response too large"));
      }
      return;
    }
    this.#pending = undefined;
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

  readAtLeast(length: number): Promise<Buffer> {
    if (this.#failure !== undefined && this.#buffer.length < length) {
      return Promise.reject(this.#failure);
    }
    if (this.#buffer.length >= length) {
      const data = this.#buffer.subarray(0, length);
      this.#buffer = this.#buffer.subarray(length);
      return Promise.resolve(data);
    }
    return new Promise((resolve, reject) => {
      this.#pending = { kind: "atLeast", length, resolve, reject };
    });
  }

  readUntil(delimiter: string, limit: number): Promise<Buffer> {
    const token = Buffer.from(delimiter, "latin1");
    const index = this.#buffer.indexOf(token);
    if (index !== -1) {
      const end = index + token.length;
      if (end > limit) {
        return Promise.reject(
          proxyConnectError("proxy handshake response too large"),
        );
      }
      const data = this.#buffer.subarray(0, end);
      this.#buffer = this.#buffer.subarray(end);
      return Promise.resolve(data);
    }
    if (this.#failure !== undefined) {
      return Promise.reject(this.#failure);
    }
    if (this.#buffer.length > limit) {
      return Promise.reject(proxyConnectError("proxy handshake response too large"));
    }
    return new Promise((resolve, reject) => {
      this.#pending = { kind: "until", delimiter: token, limit, resolve, reject };
    });
  }

  dispose(): Buffer {
    this.#socket.off("data", this.#onData);
    this.#socket.off("error", this.#onError);
    this.#socket.off("close", this.#onClose);
    const leftover = this.#buffer;
    this.#buffer = Buffer.alloc(0);
    return leftover;
  }
}

function waitForConnect(socket: net.Socket): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const onConnect = (): void => {
      cleanup();
      resolve(socket);
    };
    const onError = (error: Error): void => {
      cleanup();
      reject(error);
    };
    const onClose = (): void => {
      cleanup();
      reject(proxyConnectError("proxy closed the connection during connect"));
    };
    const cleanup = (): void => {
      socket.off("connect", onConnect);
      socket.off("error", onError);
      socket.off("close", onClose);
    };
    socket.once("connect", onConnect);
    socket.once("error", onError);
    socket.once("close", onClose);
  });
}

function wrapHttpsProxy(
  socket: net.Socket,
  proxy: ProxyTarget,
  signal: AbortSignal | undefined,
): Promise<tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const host = bareHostname(proxy.hostname);
    const secure = tls.connect({
      socket,
      ...(isIP(host) === 0 ? { servername: host } : {}),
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
      reject(proxyConnectError("proxy closed during TLS handshake"));
    };
    const onAbort = (): void => {
      cleanup();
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

async function httpConnectHandshake(
  socket: net.Socket,
  proxy: ProxyTarget,
  host: string,
  port: number,
  reader: HandshakeReader,
): Promise<void> {
  const hostLabel = isIP(host) === 6 ? `[${host}]` : host;
  const authority = `${hostLabel}:${port}`;
  let request = `CONNECT ${authority} HTTP/1.1\r\nHost: ${authority}\r\n`;
  if (proxy.username !== undefined || proxy.password !== undefined) {
    const credentials = `${proxy.username ?? ""}:${proxy.password ?? ""}`;
    request += `Proxy-Authorization: Basic ${Buffer.from(credentials).toString("base64")}\r\n`;
  }
  request += "\r\n";
  socket.write(request);

  const head = await reader.readUntil("\r\n\r\n", HANDSHAKE_LIMIT_BYTES);
  const statusLine = head.toString("latin1").split("\r\n", 1)[0] ?? "";
  const match = /^HTTP\/\d(?:\.\d)?\s+(\d{3})\b/.exec(statusLine);
  const status = match === null ? 0 : Number(match[1]);
  if (status < 200 || status >= 300) {
    throw proxyConnectError(
      `proxy ${proxy.label} CONNECT failed with status ${status === 0 ? "unknown" : status}`,
    );
  }
}

async function socks5Handshake(
  socket: net.Socket,
  proxy: ProxyTarget,
  host: string,
  port: number,
  reader: HandshakeReader,
): Promise<void> {
  const hasAuth = proxy.username !== undefined || proxy.password !== undefined;
  const methods = hasAuth ? [0x00, 0x02] : [0x00];
  socket.write(Buffer.from([0x05, methods.length, ...methods]));

  const greeting = await reader.readAtLeast(2);
  if (greeting[0] !== 0x05) {
    throw proxyConnectError(`proxy ${proxy.label} returned an invalid SOCKS5 greeting`);
  }
  const method = greeting[1]!;
  if (method === 0xff) {
    throw proxyConnectError(`proxy ${proxy.label} rejected all SOCKS5 auth methods`);
  }
  if (method === 0x02) {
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
        Buffer.from([0x01, username.length]),
        username,
        Buffer.from([password.length]),
        password,
      ]),
    );
    const auth = await reader.readAtLeast(2);
    if (auth[0] !== 0x01 || auth[1] !== 0x00) {
      throw proxyConnectError(`proxy ${proxy.label} rejected SOCKS5 authentication`);
    }
  } else if (method !== 0x00) {
    throw proxyConnectError(
      `proxy ${proxy.label} selected unsupported SOCKS5 auth method ${method}`,
    );
  }

  let address: Buffer;
  const literalFamily = isIP(host);
  if (literalFamily === 4) {
    address = Buffer.concat([Buffer.from([0x01]), Buffer.from(host.split(".").map(Number))]);
  } else if (literalFamily === 6) {
    const groups = expandIpv6(host);
    address = Buffer.concat([Buffer.from([0x04]), groups]);
  } else if (proxy.scheme === "socks5h") {
    const name = Buffer.from(host, "utf8");
    if (name.length > 255) {
      throw proxyConnectError(`proxy ${proxy.label} target hostname is too long`);
    }
    address = Buffer.concat([Buffer.from([0x03, name.length]), name]);
  } else {
    const resolved = await lookup(host);
    if (resolved.family === 6) {
      address = Buffer.concat([Buffer.from([0x04]), expandIpv6(resolved.address)]);
    } else {
      address = Buffer.concat([
        Buffer.from([0x01]),
        Buffer.from(resolved.address.split(".").map(Number)),
      ]);
    }
  }

  const portBytes = Buffer.alloc(2);
  portBytes.writeUInt16BE(port, 0);
  socket.write(Buffer.concat([Buffer.from([0x05, 0x01, 0x00]), address, portBytes]));

  const reply = await reader.readAtLeast(4);
  if (reply[0] !== 0x05) {
    throw proxyConnectError(`proxy ${proxy.label} returned an invalid SOCKS5 reply`);
  }
  if (reply[1] !== 0x00) {
    throw proxyConnectError(
      `proxy ${proxy.label} SOCKS5 CONNECT failed with code ${reply[1]}`,
    );
  }
  const atyp = reply[3]!;
  if (atyp === 0x01) {
    await reader.readAtLeast(6);
  } else if (atyp === 0x04) {
    await reader.readAtLeast(18);
  } else if (atyp === 0x03) {
    const length = await reader.readAtLeast(1);
    await reader.readAtLeast(length[0]! + 2);
  } else {
    throw proxyConnectError(
      `proxy ${proxy.label} returned unsupported SOCKS5 address type ${atyp}`,
    );
  }
}

function expandIpv6(address: string): Buffer {
  let value = address;
  const lastColon = value.lastIndexOf(":");
  if (value.slice(lastColon + 1).includes(".")) {
    const octets = value.slice(lastColon + 1).split(".").map(Number);
    const hi = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
    const lo = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
    value = `${value.slice(0, lastColon + 1)}${hi.toString(16)}:${lo.toString(16)}`;
  }
  const [left, right] = value.split("::");
  const leftParts = left === undefined || left === "" ? [] : left.split(":");
  const rightParts = right === undefined || right === "" ? [] : right.split(":");
  const fill = 8 - leftParts.length - rightParts.length;
  const parts = [...leftParts, ...Array(Math.max(fill, 0)).fill("0"), ...rightParts];
  const buffer = Buffer.alloc(16);
  for (let index = 0; index < 8; index += 1) {
    buffer.writeUInt16BE(Number.parseInt(parts[index] ?? "0", 16), index * 2);
  }
  return buffer;
}

// openProxyTunnel establishes a raw tunnel to the target through the proxy.
// For HTTP(S) proxies this performs CONNECT; for SOCKS5/SOCKS5H it performs the
// greeting, optional auth, and CONNECT command. Caller abort destroys the
// in-flight socket. Errors never include proxy credentials.
export function openProxyTunnel(
  proxy: ProxyTarget,
  host: string,
  port: number,
  signal?: AbortSignal,
  timeoutMs = 0,
): Promise<net.Socket> {
  if (signal?.aborted === true) {
    return Promise.reject(abortError());
  }

  return new Promise((resolve, reject) => {
    let socket: net.Socket | undefined;
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      signal?.removeEventListener("abort", onAbort);
    };
    const fail = (error: unknown): void => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      socket?.destroy();
      reject(error instanceof Error ? error : new Error(String(error)));
    };
    const succeed = (result: net.Socket): void => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve(result);
    };
    const onAbort = (): void => {
      fail(abortError());
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        fail(
          Object.assign(
            new Error(`proxy ${proxy.label} connect timed out`),
            { code: "EPROXYCONNECTTIMEOUT" },
          ),
        );
      }, timeoutMs);
    }

    void (async () => {
      try {
        const tcp = net.connect({
          host: bareHostname(proxy.hostname),
          port: proxy.port,
        });
        socket = tcp;
        await waitForConnect(tcp);
        if (settled) {
          tcp.destroy();
          return;
        }
        let transport: net.Socket | tls.TLSSocket = tcp;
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
