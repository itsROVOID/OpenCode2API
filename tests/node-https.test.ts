import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import https from "node:https";
import {
  OPENCODE_TLS_CIPHERS,
  sendHttpsWithOpenCodeCiphers,
} from "../src/proxy/node-https.js";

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

describe("Node OpenCode TLS transport", () => {
  it("presents the official OpenCode CLI cipher list in its exact order", () => {
    // The free-tier inference gate rejects any other ClientHello with
    // 429 FreeUsageLimitError; Order and the CBC-SHA suites both matter.
    const expected = [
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
    assert.equal(OPENCODE_TLS_CIPHERS, expected);
  });

  it("pins the guard edge through lookup and falls back to hostname resolution when the edge is unreachable", async () => {
    const calls: Array<Record<string, unknown>> = [];
    let attempt = 0;
    const fakeRequest = (
      options: Record<string, unknown>,
      callback: (res: FakeResponse) => void,
    ) => {
      calls.push(options);
      attempt += 1;
      const listeners = new Map<string, (error: Error) => void>();
      const req = {
        on(event: string, handler: (error: Error) => void) {
          listeners.set(event, handler);
          return req;
        },
        end() {
          queueMicrotask(() => {
            if (attempt === 1) {
              const error = Object.assign(new Error("network unreachable"), {
                code: "ENETUNREACH",
              });
              listeners.get("error")?.(error);
              return;
            }
            callback(okResponse());
          });
        },
      };
      return req;
    };

    try {
      mock.method(https, "request", fakeRequest as unknown as typeof https.request);
      const response = await sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference",
        new Headers(),
        "{}",
        undefined,
        "2606:4700:10::ac42:ad95",
      );
      assert.equal(response.status, 200);
      assert.equal(calls.length, 2, "an unreachable edge must retry the default hostname once");

      const edgeCall = calls[0]!;
      assert.equal(edgeCall["hostname"], "opencode.ai");
      assert.equal(edgeCall["servername"], "opencode.ai");
      assert.equal(edgeCall["agent"], false);
      assert.equal(edgeCall["ciphers"], OPENCODE_TLS_CIPHERS);
      const lookup = edgeCall["lookup"] as
        | ((
            host: string,
            options: { all?: boolean },
            callback: (error: null, address: unknown, family?: number) => void,
          ) => void)
        | undefined;
      assert.equal(typeof lookup, "function");

      let resolvedAddress: unknown;
      let resolvedFamily: unknown;
      lookup!("opencode.ai", { all: false }, (_error, address, family) => {
        resolvedAddress = address;
        resolvedFamily = family;
      });
      assert.equal(resolvedAddress, "2606:4700:10::ac42:ad95");
      assert.equal(resolvedFamily, 6);

      let resolvedList: unknown;
      lookup!("opencode.ai", { all: true }, (_error, addresses) => {
        resolvedList = addresses;
      });
      assert.deepEqual(resolvedList, [
        { address: "2606:4700:10::ac42:ad95", family: 6 },
      ]);

      const fallbackCall = calls[1]!;
      assert.equal(fallbackCall["hostname"], "opencode.ai");
      assert.equal(fallbackCall["lookup"], undefined);
      assert.equal(fallbackCall["agent"], false);
      assert.equal(fallbackCall["servername"], "opencode.ai");
      assert.equal(fallbackCall["ciphers"], OPENCODE_TLS_CIPHERS);
    } finally {
      mock.restoreAll();
    }
  });

  it("ignores empty, invalid, or non-global edges and leaves default agent behavior intact", async () => {
    const calls: Array<Record<string, unknown>> = [];
    const fakeRequest = (
      options: Record<string, unknown>,
      callback: (res: FakeResponse) => void,
    ) => {
      calls.push(options);
      const req = {
        on() {
          return req;
        },
        end() {
          queueMicrotask(() => {
            callback(okResponse());
          });
        },
      };
      return req;
    };

    try {
      mock.method(https, "request", fakeRequest as unknown as typeof https.request);
      const edges = ["", "not-an-edge", "127.0.0.1", "::1", "fc00::1", "fe80::1"];
      for (const edge of edges) {
        const response = await sendHttpsWithOpenCodeCiphers(
          "https://opencode.ai/inference",
          new Headers(),
          "{}",
          undefined,
          edge,
        );
        assert.equal(response.status, 200);
      }
      assert.equal(calls.length, edges.length);
      for (const call of calls) {
        assert.equal(call["lookup"], undefined);
        assert.equal(call["agent"], undefined);
        assert.equal(call["servername"], undefined);
        assert.equal(call["ciphers"], OPENCODE_TLS_CIPHERS);
      }
    } finally {
      mock.restoreAll();
    }
  });

  it("does not fall back when the pinned edge fails certificate validation", async () => {
    const calls: Array<Record<string, unknown>> = [];
    const fakeRequest = (
      options: Record<string, unknown>,
      _callback: (res: FakeResponse) => void,
    ) => {
      calls.push(options);
      const listeners = new Map<string, (error: Error) => void>();
      const req = {
        on(event: string, handler: (error: Error) => void) {
          listeners.set(event, handler);
          return req;
        },
        end() {
          queueMicrotask(() => {
            const error = Object.assign(
              new Error("Hostname/IP does not match certificate's altnames"),
              { code: "ERR_TLS_CERT_ALTNAME_INVALID" },
            );
            listeners.get("error")?.(error);
          });
        },
      };
      return req;
    };

    try {
      mock.method(https, "request", fakeRequest as unknown as typeof https.request);
      await assert.rejects(
        sendHttpsWithOpenCodeCiphers(
          "https://opencode.ai/inference",
          new Headers(),
          "{}",
          undefined,
          "2606:4700:10::ac42:ad95",
        ),
        (error: unknown) =>
          (error as { code?: string }).code === "ERR_TLS_CERT_ALTNAME_INVALID",
      );
      assert.equal(calls.length, 1, "certificate failures must not be retried");
    } finally {
      mock.restoreAll();
    }
  });

  it("does not fall back after the caller aborts the request", async () => {
    const controller = new AbortController();
    let requests = 0;
    const fakeRequest = (
      options: Record<string, unknown>,
      _callback: (res: FakeResponse) => void,
    ) => {
      requests += 1;
      const req = {
        on(event: string, handler: (error: Error) => void) {
          if (event === "error") {
            const signal = options["signal"] as AbortSignal | undefined;
            signal?.addEventListener(
              "abort",
              () => {
                queueMicrotask(() => {
                  handler(
                    Object.assign(new Error("The operation was aborted"), {
                      name: "AbortError",
                      code: "ABORT_ERR",
                    }),
                  );
                });
              },
              { once: true },
            );
          }
          return req;
        },
        end() {
          // wait for the abort signal
        },
      };
      return req;
    };

    try {
      mock.method(https, "request", fakeRequest as unknown as typeof https.request);
      const pending = sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference",
        new Headers(),
        "{}",
        controller.signal,
        "2606:4700:10::ac42:ad95",
      );
      controller.abort();
      await assert.rejects(
        pending,
        (error: unknown) => (error as { name?: string }).name === "AbortError",
      );
      assert.equal(requests, 1, "aborted requests must not trigger a fallback");
    } finally {
      mock.restoreAll();
    }
  });

  it("bounds a blackholed edge connect and falls back once", async () => {
    const calls: Array<Record<string, unknown>> = [];
    let attempt = 0;
    let timeoutCode: string | undefined;
    const fakeRequest = (
      options: Record<string, unknown>,
      callback: (res: FakeResponse) => void,
    ) => {
      calls.push(options);
      attempt += 1;
      const listeners = new Map<string, (error: Error) => void>();
      const req = {
        on(event: string, handler: (error: Error) => void) {
          if (event === "error") {
            listeners.set(event, handler);
          }
          return req;
        },
        end() {
          if (attempt === 2) {
            queueMicrotask(() => {
              callback(okResponse());
            });
          }
        },
        destroy(error: Error) {
          timeoutCode = (error as { code?: string }).code;
          queueMicrotask(() => {
            listeners.get("error")?.(error);
          });
          return req;
        },
      };
      return req;
    };

    try {
      mock.method(https, "request", fakeRequest as unknown as typeof https.request);
      const response = await sendHttpsWithOpenCodeCiphers(
        "https://opencode.ai/inference",
        new Headers(),
        "{}",
        undefined,
        "2606:4700:10::ac42:ad95",
        20,
      );
      assert.equal(response.status, 200);
      assert.equal(calls.length, 2, "a connect timeout must fall back once");
      assert.equal(timeoutCode, "EEDGECONNECTTIMEOUT");
      assert.equal(typeof calls[0]!["lookup"], "function");
      assert.equal(calls[1]!["lookup"], undefined);
      assert.equal(calls[1]!["agent"], false);
    } finally {
      mock.restoreAll();
    }
  });
});
