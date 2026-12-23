import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildFreeProxySourceUrls,
  countryForSource,
  defaultProtocolForSource,
  extractFreeProxyUrls,
  fetchFreeProxySource,
  freeProxySourceFormat,
  isAllowedFreeProxySource,
  mergeFreeProxyCandidates,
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

  it("rejects non-https, credentialed, query-bearing or non-json/text sources", () => {
    assert.equal(isAllowedFreeProxySource(ALL), true);
    assert.equal(
      isAllowedFreeProxySource("https://cdn.jsdelivr.net/gh/x/data.txt"),
      true,
    );
    assert.equal(
      isAllowedFreeProxySource(
        "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt",
      ),
      true,
    );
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
      isAllowedFreeProxySource("https://cdn.jsdelivr.net/gh/x/data.php"),
      false,
    );
    assert.equal(
      isAllowedFreeProxySource("https://cdn.jsdelivr.net/gh/x/data.json?token=1"),
      false,
    );
    assert.equal(
      isAllowedFreeProxySource("https://evil.example.com/x/http.txt"),
      false,
    );
  });

  it("expands upper- and lower-case country templates", () => {
    const upper =
      "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/countries/{CC}/data.txt";
    assert.deepEqual(buildFreeProxySourceUrls([TEMPLATE, upper], ["de"]), [
      `${CDN}/proxies/countries/de/data.json`,
      "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/countries/DE/data.txt",
    ]);
  });

  it("derives the source format and implied protocol from the URL", () => {
    assert.equal(freeProxySourceFormat(ALL), "json");
    assert.equal(
      freeProxySourceFormat(
        "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt",
      ),
      "text",
    );
    assert.equal(freeProxySourceFormat("https://evil.example.com/x.json"), undefined);
    assert.equal(
      defaultProtocolForSource(
        "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt",
      ),
      "socks5",
    );
    assert.equal(
      defaultProtocolForSource(
        "https://raw.githubusercontent.com/roosterkid/openproxylist/main/HTTPS_RAW.txt",
      ),
      "https",
    );
    assert.equal(
      defaultProtocolForSource(
        "https://raw.githubusercontent.com/roosterkid/openproxylist/main/SOCKS5_RAW.txt",
      ),
      "socks5",
    );
    assert.equal(
      defaultProtocolForSource(
        "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/all/data.txt",
      ),
      undefined,
    );
  });

  it("extracts the country code from a country-scoped source URL", () => {
    assert.equal(
      countryForSource(
        "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/countries/DE/data.txt",
      ),
      "DE",
    );
    assert.equal(
      countryForSource(
        "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/countries/us/proxies.txt",
      ),
      "US",
    );
    assert.equal(
      countryForSource(
        "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/all/data.json",
      ),
      undefined,
    );
    assert.equal(
      countryForSource("https://raw.githubusercontent.com/iplocate/free-proxy-list/main/all-proxies.txt"),
      undefined,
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

describe("free proxy text list parsing", () => {
  it("parses plain ip:port lines with the protocol implied by the source", () => {
    const text = [
      "1.2.3.4:8080",
      "5.6.7.8:1080",
      "",
      "# comment",
      "not-an-ip:8080",
      "9.9.9.9",
      "1.2.3.4:8080",
    ].join("\r\n");
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["socks5"],
        countries: [],
        maxCandidates: 100,
        format: "text",
        defaultProtocol: "socks5",
      }),
      ["socks5://1.2.3.4:8080", "socks5://5.6.7.8:1080"],
    );
  });

  it("parses scheme-prefixed lists, strips a BOM and keeps allowed protocols only", () => {
    const text =
      "\uFEFF\r\nhttps://11.12.13.14:443\r\nsocks5://15.16.17.18:1080\r\nsocks4://19.20.21.22:1080\r\nhttp://23.24.25.26:8080\r\n";
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["http", "https", "socks5"],
        countries: [],
        maxCandidates: 100,
        format: "text",
      }),
      [
        "https://11.12.13.14:443",
        "socks5://15.16.17.18:1080",
        "http://23.24.25.26:8080",
      ],
    );
  });

  it("drops lines without a scheme when no default protocol applies", () => {
    assert.deepEqual(
      extractFreeProxyUrls("1.2.3.4:8080\nsocks5://5.6.7.8:1080", {
        protocols: ["socks5"],
        countries: [],
        maxCandidates: 10,
        format: "text",
      }),
      ["socks5://5.6.7.8:1080"],
    );
  });

  it("falls back to the country-scoped source when records carry no country", () => {
    const urls = extractFreeProxyUrls("1.2.3.4:8080", {
      protocols: ["http"],
      countries: ["DE"],
      maxCandidates: 10,
      format: "text",
      defaultProtocol: "http",
      country: "DE",
    });
    assert.deepEqual(urls, ["http://1.2.3.4:8080"]);
    assert.deepEqual(
      extractFreeProxyUrls("1.2.3.4:8080", {
        protocols: ["http"],
        countries: ["FR"],
        maxCandidates: 10,
        format: "text",
        defaultProtocol: "http",
        country: "DE",
      }),
      [],
    );
  });

  it("parses bracketed IPv6 lines and drops credentialed, ambiguous or private entries", () => {
    const text = [
      "socks5://[2001:4860:4860::8888]:1080",
      "socks5://user:pass@[2001:4860:4860::8844]:1080",
      "2001:4860:4860::8844:1080",
      "[2001:4860:4860::8888]:1080",
      "[::1]:1080",
      "socks5://10.0.0.1:1080",
    ].join("\n");
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["socks5"],
        countries: [],
        maxCandidates: 10,
        format: "text",
        defaultProtocol: "socks5",
      }),
      ["socks5://[2001:4860:4860::8888]:1080"],
    );
  });

  it("caps text candidates", () => {
    const text = Array.from(
      { length: 20 },
      (_, index) => `1.2.3.${index + 1}:8080`,
    ).join("\n");
    const urls = extractFreeProxyUrls(text, {
      protocols: ["http"],
      countries: [],
      maxCandidates: 3,
      format: "text",
      defaultProtocol: "http",
    });
    assert.equal(urls.length, 3);
  });
});

describe("free proxy JSON list variants", () => {
  it("accepts full proxy URLs and nested geolocation countries", () => {
    const text = JSON.stringify([
      {
        proxy: "socks5://8.8.8.8:1080",
        protocol: "socks5",
        ip: "8.8.8.8",
        port: 1080,
        geolocation: { country: "DE" },
      },
      {
        proxy: "http://9.9.9.9:8080",
        protocol: "http",
        ip: "9.9.9.9",
        port: 8080,
        geolocation: { country: "US" },
      },
    ]);
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["socks5"],
        countries: ["de"],
        maxCandidates: 10,
      }),
      ["socks5://8.8.8.8:1080"],
    );
  });

  it("accepts host fields, string ports and iso_code geolocation", () => {
    const text = JSON.stringify([
      {
        protocol: "http",
        host: "8.8.4.4",
        port: "3128",
        geolocation: { country: { iso_code: "FR" } },
      },
    ]);
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["http"],
        countries: ["FR"],
        maxCandidates: 10,
      }),
      ["http://8.8.4.4:3128"],
    );
  });

  it("reads protocol flags from a root object with a proxies array", () => {
    const text = JSON.stringify({
      proxies: [
        {
          ip: "1.1.1.1",
          port: "1080",
          socks5: "1",
          http: "0",
          socks4: "0",
          country_code: "US",
        },
        { ip: "1.0.0.1", port: 80, http: "1", socks5: "0", country_code: "US" },
      ],
    });
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["http", "socks5"],
        countries: [],
        maxCandidates: 10,
      }),
      ["socks5://1.1.1.1:1080", "http://1.0.0.1:80"],
    );
  });

  it("reads protocol arrays from a data root object", () => {
    const text = JSON.stringify({
      data: [{ ip: "8.8.8.8", port: "1080", protocols: ["socks5", "http"] }],
    });
    assert.deepEqual(
      extractFreeProxyUrls(text, {
        protocols: ["http"],
        countries: [],
        maxCandidates: 10,
      }),
      ["http://8.8.8.8:1080"],
    );
  });
});

describe("free proxy candidate merging", () => {
  it("round-robins across sources, dedupes and caps", () => {
    assert.deepEqual(
      mergeFreeProxyCandidates(
        [
          ["http://1.1.1.1:80", "http://2.2.2.2:80"],
          ["http://3.3.3.3:80", "http://1.1.1.1:80"],
        ],
        3,
      ),
      ["http://1.1.1.1:80", "http://3.3.3.3:80", "http://2.2.2.2:80"],
    );
  });

  it("returns an empty list when no source produced candidates", () => {
    assert.deepEqual(mergeFreeProxyCandidates([[], []], 10), []);
    assert.deepEqual(mergeFreeProxyCandidates([["http://1.1.1.1:80"]], 0), []);
  });
});
