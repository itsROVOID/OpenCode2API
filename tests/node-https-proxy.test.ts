import { EventEmitter } from "node:events";
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import tls from "node:tls";
import {
  OPENCODE_TLS_CIPHERS,
  sendHttpsWithOpenCodeCiphers,
} from "../src/proxy/node-https.js";
import { parseProxyUrl } from "../src/proxy/proxy-pool.js";

interface FakeResponse {
  statusCode: number;
  headers: Record<string, string>;
  [Symbol.asyncIterator](): AsyncIterator<Uint8Array>;
}

function okResponse(): FakeResponse {
  return {
    statusCode: 200,
    headers: { "content-type": "text/event-stream" },
    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
      yield new TextEncoder().encode("ok");
    },
  };
}

class FakeSocket extends EventEmitter {
  readonly written: Buffer[] = [];
  destroyed = false;
  paused = false;

  write(chunk: string | Buffer): boolean {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.written.push(bytes);
    this.emit("write", bytes);
    return true;
  }

  pause(): this {
    this.paused = true;
    return this;
  }

  resume(): this {
    this.paused = false;
    return this;
  }

  unshift(_chunk: Buffer): void {
    return undefined;
  }

  setTimeout(): this {
    return this;
  }

  setNoDelay(): this {
    return this;
  }

  setKeepAlive(): this {
    return this;
  }

  destroy(error?: Error): this {
    this.destroyed = true;
    if (error !== undefined) {
      queueMicrotask(() => this.emit("error", error));
    }
    return this;
  }
}

function proxyTransportMocks(): {
  tunnel: FakeSocket;
  tlsSocket: FakeSocket;
  httpCalls: Array<Record<string, unknown>>;
  tlsCalls: Array<Record<string, unknown>>;
  netCalls: Array<Record<string, unknown>>;
} {
  const tunnel = new FakeSocket();
  const tlsSocket = new FakeSocket();
  const httpCalls: Array<Record<string, unknown>> = [];
  const tlsCalls: Array<Record<string, unknown>> = [];
  const netCalls: Array<Record<string, unknown>> = [];

  mock.method(net, "connect", (options: Record<string, unknown>) => {
    netCalls.push(options);
    queueMicrotask(() => tunnel.emit("connect"));
    return tunnel;
  });
  mock.method(tls, "connect", (options: Record<string, unknown>) => {
    tlsCalls.push(options);
    queueMicrotask(() => tlsSocket.emit("secureConnect"));
    return tlsSocket;
  });
  mock.method(http, "request", (options: Record<string, unknown>, callback: (res: FakeResponse) => void) => {
    httpCalls.push(options);
    const listeners = new Map<string, (error: Error) => void>();
    const req = {
      on(event: string, handler: (error: Error) => void) {
        listeners.set(event, handler);
        return req;
      },
      end() {
        queueMicrotask(() => callback(okResponse()));
        return req;
      },
    };
    return req;
  });

  return { tunnel, tlsSocket, httpCalls, tlsCalls, netCalls };
}

describe("Node HTTPS proxy transport", () => {
  it("tunnels an HTTPS request through an authenticated HTTP CONNECT proxy", async () => {
    const { tunnel, tlsSocket, httpCalls, tlsCalls, netCalls } =
      proxyTransportMocks();
    tunnel.on("write", (chunk: Buffer) => {
      if (chunk.toString("latin1").startsWith("CONNECT ")) {
        queueMicrotask(() =>
          tunnel.emit(
            "data",
            Buffer.from("HTTP/1.1 200 Connection Established\r\n\r\n"),
          ),
        );
      }
    });
    const proxy = parseProxyUrl("http://user:p%40ss@proxy.example:8080");
    assert.ok(proxy);

    try {
      const response = await sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference/openai/v1/chat/completions?x=1",
        new Headers({ authorization: "Bearer public" }),
        '{"model":"m"}',
        undefined,
        "",
        5000,
        proxy,
      );
      assert.equal(response.status, 200);
      assert.deepEqual(netCalls, [{ host: "proxy.example", port: 8080 }]);

      const connectRequest = tunnel.written[0]!.toString("latin1");
      assert.match(connectRequest, /^CONNECT opencode\.ai:443 HTTP\/1\.1\r\n/);
      const expected = Buffer.from("user:p@ss").toString("base64");
      assert.match(connectRequest, new RegExp(`Proxy-Authorization: Basic ${expected}`, "i"));

      assert.equal(tlsCalls.length, 1);
      assert.equal(tlsCalls[0]!["socket"], tunnel);
      assert.equal(tlsCalls[0]!["servername"], "opencode.ai");
      assert.equal(tlsCalls[0]!["ciphers"], OPENCODE_TLS_CIPHERS);

      const request = httpCalls[0]!;
      assert.equal(request["hostname"], "opencode.ai");
      assert.equal(request["path"], "/inference/openai/v1/chat/completions?x=1");
      assert.equal(request["method"], "POST");
      assert.equal(request["agent"], undefined);
      assert.equal(
        (request["createConnection"] as () => FakeSocket)(),
        tlsSocket,
      );
      const headers = request["headers"] as Record<string, string>;
      assert.equal(headers["authorization"], "Bearer public");
      assert.equal(headers["host"], "opencode.ai");
      assert.equal(headers["content-length"], "13");
    } finally {
      mock.restoreAll();
    }
  });

  it("sends a proxied GET without a request body", async () => {
    const { tunnel, tlsSocket, httpCalls } = proxyTransportMocks();
    tunnel.on("write", (chunk: Buffer) => {
      if (chunk.toString("latin1").startsWith("CONNECT ")) {
        queueMicrotask(() =>
          tunnel.emit(
            "data",
            Buffer.from("HTTP/1.1 200 Connection Established\r\n\r\n"),
          ),
        );
      }
    });
    const proxy = parseProxyUrl("http://proxy.example:8080");
    assert.ok(proxy);

    try {
      const response = await sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/zen/v1/models",
        new Headers({ authorization: "Bearer public" }),
        "",
        undefined,
        "",
        5000,
        proxy,
        "GET",
      );
      assert.equal(response.status, 200);
      const request = httpCalls[0]!;
      assert.equal(request["method"], "GET");
      assert.equal(request["path"], "/zen/v1/models");
      assert.equal(
        (request["createConnection"] as () => FakeSocket)(),
        tlsSocket,
      );
      const headers = request["headers"] as Record<string, string>;
      assert.equal(headers["authorization"], "Bearer public");
      assert.equal(headers["content-length"], undefined);
    } finally {
      mock.restoreAll();
    }
  });

  it("rejects a proxy CONNECT failure without leaking proxy credentials", async () => {
    const { tunnel, tlsCalls } = proxyTransportMocks();
    tunnel.on("write", (chunk: Buffer) => {
      if (chunk.toString("latin1").startsWith("CONNECT ")) {
        queueMicrotask(() =>
          tunnel.emit(
            "data",
            Buffer.from("HTTP/1.1 407 Proxy Authentication Required\r\n\r\n"),
          ),
        );
      }
    });
    const proxy = parseProxyUrl("http://user:supersecret@proxy.example:8080");
    assert.ok(proxy);

    try {
      await assert.rejects(
        sendHttpsWithOpenCodeCiphers(
          "https://opencode.ai/inference/openai/v1/chat/completions",
          new Headers(),
          "{}",
          undefined,
          "",
          5000,
          proxy,
        ),
        (error: unknown) => {
          assert.equal((error as { code?: string }).code, "EPROXYCONNECT");
          assert.match((error as Error).message, /proxy\.example:8080/);
          assert.doesNotMatch((error as Error).message, /supersecret/);
          return true;
        },
      );
      assert.equal(tlsCalls.length, 0);
    } finally {
      mock.restoreAll();
    }
  });

  it("performs a SOCKS5 hostname handshake with username and password authentication", async () => {
    const { tunnel, httpCalls } = proxyTransportMocks();
    tunnel.on("write", (chunk: Buffer) => {
      if (chunk[0] === 0x05 && chunk[1] === 0x02) {
        queueMicrotask(() => tunnel.emit("data", Buffer.from([0x05, 0x02])));
        return;
      }
      if (chunk[0] === 0x01) {
        queueMicrotask(() => tunnel.emit("data", Buffer.from([0x01, 0x00])));
        return;
      }
      if (chunk[0] === 0x05 && chunk[1] === 0x01) {
        queueMicrotask(() =>
          tunnel.emit(
            "data",
            Buffer.from([0x05, 0x00, 0x00, 0x01, 127, 0, 0, 1, 0, 80]),
          ),
        );
      }
    });
    const proxy = parseProxyUrl("socks5h://user:pass@proxy.example:1080");
    assert.ok(proxy);

    try {
      const response = await sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference/openai/v1/chat/completions",
        new Headers(),
        "{}",
        undefined,
        "",
        5000,
        proxy,
      );
      assert.equal(response.status, 200);
      assert.deepEqual(tunnel.written[0], Buffer.from([0x05, 0x02, 0x00, 0x02]));
      assert.deepEqual(
        tunnel.written[1],
        Buffer.concat([
          Buffer.from([0x01, 0x04]),
          Buffer.from("user"),
          Buffer.from([0x04]),
          Buffer.from("pass"),
        ]),
      );
      const connect = tunnel.written[2]!;
      assert.equal(connect[0], 0x05);
      assert.equal(connect[1], 0x01);
      assert.equal(connect[3], 0x03, "socks5h must send the hostname to the proxy");
      assert.equal(connect[4], Buffer.byteLength("opencode.ai"));
      assert.equal(
        connect
          .subarray(5, 5 + Buffer.byteLength("opencode.ai"))
          .toString("latin1"),
        "opencode.ai",
      );
      assert.equal(connect.readUInt16BE(connect.length - 2), 443);
      assert.equal(httpCalls.length, 1);
    } finally {
      mock.restoreAll();
    }
  });

  it("aborts an in-flight proxy connection when the caller signal fires", async () => {
    const { tunnel } = proxyTransportMocks();
    mock.restoreAll();
    mock.method(net, "connect", () => tunnel);
    const proxy = parseProxyUrl("http://proxy.example:8080");
    assert.ok(proxy);
    const controller = new AbortController();

    try {
      const pending = sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference/openai/v1/chat/completions",
        new Headers(),
        "{}",
        controller.signal,
        "",
        5000,
        proxy,
      );
      controller.abort();
      await assert.rejects(
        pending,
        (error: unknown) => (error as { name?: string }).name === "AbortError",
      );
      assert.equal(tunnel.destroyed, true);
    } finally {
      mock.restoreAll();
    }
  });
});
