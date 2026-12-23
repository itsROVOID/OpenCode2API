import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildFreeProxySourceUrls,
  extractFreeProxyUrls,
  fetchFreeProxySource,
  isAllowedFreeProxySource,
} from "../src/proxy/free-proxy-sources.js";

const CDN = "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main";
const TEMPLATE = `${CDN}/proxies/countries/{cc}/data.json`;
const ALL = `${CDN}/proxies/all/data.json`;

describe("free proxy source URL builder", () => {
  it("expands country templates per selected country and skips the all list", () => {
    assert.deepEqual(buildFreeProxySourceUrls([TEMPLATE, ALL], ["US", "de"]), [
      `${CDN}/proxies/countries/us/data.json`,
      `${CDN}/proxies/countries/de/data.json`,
    ]);
  });

  it("uses non-template sources when no country is selected", () => {
    assert.deepEqual(buildFreeProxySourceUrls([TEMPLATE, ALL], []), [ALL]);
  });

  it("falls back to plain sources when only countries exist and no template is configured", () => {
    assert.deepEqual(buildFreeProxySourceUrls([ALL], ["FR"]), [ALL]);
  });

  it("dedupes expanded URLs and drops non-allowlisted results", () => {
    const urls = buildFreeProxySourceUrls(
      [TEMPLATE, TEMPLATE, "https://evil.example.com/proxies/{cc}/data.json"],
      ["us", "us"],
    );
    assert.deepEqual(urls, [`${CDN}/proxies/countries/us/data.json`]);
  });

  it("rejects non-https, credentialed or non-json sources", () => {
    assert.equal(isAllowedFreeProxySource(ALL), true);
    assert.equal(
      isAllowedFreeProxySource("http://cdn.jsdelivr.net/gh/x/data.json"),
      false,
    );
    assert.equal(
      isAllowedFreeProxySource(
        "https://user:pass@cdn.jsdelivr.net/gh/x/data.json",
      ),
      false,
    );
    assert.equal(
      isAllowedFreeProxySource("https://cdn.jsdelivr.net/gh/x/data.txt"),
      false,
    );
  });

  it("caps expanded country source URLs", () => {
    const countries = Array.from({ length: 100 }, (_, index) =>
      String.fromCharCode(65 + Math.floor(index / 26)) +
      String.fromCharCode(65 + (index % 26)),
    );
    const urls = buildFreeProxySourceUrls([TEMPLATE], countries);
    assert.equal(urls.length, 64);
  });
});

describe("free proxy list parsing and filtering", () => {
  const sample = JSON.stringify([
    {
      protocol: "socks5",
      ip: "176.62.229.17",
      port: 1080,
      country_code: "CZ",
      anonymity: "elite",
      uptime_percent: 80,
    },
    {
      protocol: "socks4",
      ip: "103.170.196.74",
      port: 4703,
      country_code: "US",
    },
    {
      protocol: "http",
      ip: "103.226.26.225",
      port: 8080,
      country_code: "US",
    },
    {
      protocol: "http",
      ip: "103.226.26.225",
      port: 8080,
      country_code: "US",
    },
    {
      protocol: "http",
      ip: "not-an-ip",
      port: 8080,
      country_code: "US",
    },
    {
      protocol: "http",
      ip: "198.51.100.7",
      port: 70000,
      country_code: "US",
    },
    {
      protocol: "https",
      ip: "198.51.100.8",
      port: 443,
    },
  ]);

  it("filters by protocol and country, validates records, dedupes and caps", () => {
    const usOnly = extractFreeProxyUrls(sample, {
      protocols: ["http", "https"],
      countries: ["us"],
      maxCandidates: 100,
    });
    assert.deepEqual(usOnly, ["http://103.226.26.225:8080"]);

    const anyCountry = extractFreeProxyUrls(sample, {
      protocols: ["socks5", "http", "https"],
      countries: [],
      maxCandidates: 100,
    });
    assert.deepEqual(anyCountry, [
      "socks5://176.62.229.17:1080",
      "http://103.226.26.225:8080",
      "https://198.51.100.8:443",
    ]);

    const capped = extractFreeProxyUrls(sample, {
      protocols: ["socks5", "http", "https"],
      countries: [],
      maxCandidates: 2,
    });
    assert.equal(capped.length, 2);
  });

  it("matches configured protocols case-insensitively and keeps no socks4", () => {
    const urls = extractFreeProxyUrls(sample, {
      protocols: ["SOCKS5"],
      countries: [],
      maxCandidates: 10,
    });
    assert.deepEqual(urls, ["socks5://176.62.229.17:1080"]);
  });

  it("drops loopback, private, link-local and multicast candidate addresses", () => {
    const blocked = JSON.stringify([
      { protocol: "http", ip: "127.0.0.1", port: 8080 },
      { protocol: "http", ip: "10.0.0.5", port: 8080 },
      { protocol: "http", ip: "172.16.5.5", port: 8080 },
      { protocol: "http", ip: "192.168.1.2", port: 8080 },
      { protocol: "http", ip: "169.254.169.254", port: 80 },
      { protocol: "http", ip: "100.64.0.1", port: 8080 },
      { protocol: "http", ip: "0.0.0.0", port: 8080 },
      { protocol: "http", ip: "224.0.0.1", port: 8080 },
      { protocol: "http", ip: "::1", port: 8080 },
      { protocol: "http", ip: "::", port: 8080 },
      { protocol: "http", ip: "fc00::1", port: 8080 },
      { protocol: "http", ip: "fe80::1", port: 8080 },
      { protocol: "http", ip: "ff02::1", port: 8080 },
      { protocol: "http", ip: "::ffff:127.0.0.1", port: 8080 },
      { protocol: "http", ip: "103.226.26.225", port: 8080 },
    ]);
    const urls = extractFreeProxyUrls(blocked, {
      protocols: ["http"],
      countries: [],
      maxCandidates: 100,
    });
    assert.deepEqual(urls, ["http://103.226.26.225:8080"]);
  });

  it("throws a generic error for malformed source JSON", () => {
    assert.throws(
      () =>
        extractFreeProxyUrls('{"not":"a list"}', {
          protocols: ["http"],
          countries: [],
          maxCandidates: 10,
        }),
      /invalid free proxy source JSON/i,
    );
    assert.throws(
      () =>
        extractFreeProxyUrls("<html>blocked</html>", {
          protocols: ["http"],
          countries: [],
          maxCandidates: 10,
        }),
      /invalid free proxy source JSON/i,
    );
  });
});

describe("free proxy source fetching", () => {
  it("refuses non-allowlisted URLs without calling fetch", async () => {
    let called = false;
    await assert.rejects(
      fetchFreeProxySource("https://evil.example.com/data.json", {
        timeoutMs: 100,
        fetchImpl: (async () => {
          called = true;
          return new Response("[]");
        }) as typeof fetch,
      }),
      /not allowed/i,
    );
    assert.equal(called, false);
  });

  it("fetches JSON with redirects disabled and rejects HTTP errors", async () => {
    let seen: RequestInit | undefined;
    const text = await fetchFreeProxySource(ALL, {
      timeoutMs: 1000,
      fetchImpl: (async (_input: string, init?: RequestInit) => {
        seen = init;
        return new Response('[{"ok":true}]', {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }) as typeof fetch,
    });
    assert.equal(text, '[{"ok":true}]');
    assert.equal(seen?.redirect, "error");
    assert.ok(seen?.signal instanceof AbortSignal);

    await assert.rejects(
      fetchFreeProxySource(ALL, {
        timeoutMs: 1000,
        fetchImpl: (async () =>
          new Response("nope", { status: 503 })) as typeof fetch,
      }),
      /HTTP 503/,
    );
  });

  it("rejects responses above the byte limit from header and stream", async () => {
    await assert.rejects(
      fetchFreeProxySource(ALL, {
        timeoutMs: 1000,
        maxBytes: 10,
        fetchImpl: (async () =>
          new Response("[]", {
            status: 200,
            headers: { "content-length": "100" },
          })) as typeof fetch,
      }),
      /size limit/i,
    );

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("[1234567890"));
        controller.enqueue(new TextEncoder().encode("1234567890]"));
        controller.close();
      },
    });
    await assert.rejects(
      fetchFreeProxySource(ALL, {
        timeoutMs: 1000,
        maxBytes: 10,
        fetchImpl: (async () =>
          new Response(stream, { status: 200 })) as typeof fetch,
      }),
      /size limit/i,
    );
  });

  it("aborts and reports a timeout when the source is slow", async () => {
    const slowFetch = ((_input: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
        });
      })) as typeof fetch;
    await assert.rejects(
      fetchFreeProxySource(ALL, { timeoutMs: 20, fetchImpl: slowFetch }),
      /timed out/i,
    );
  });
});
