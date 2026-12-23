import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseConfig } from "../src/config/loader.js";
import { normalizeConfig } from "../src/config/normalize.js";
import { cloneConfig, DEFAULT_CONFIG } from "../src/config/defaults.js";
import { ConfigError } from "../src/config/strict-json.js";
import { applyPlatformEnv, configFromEnv } from "../src/config/platform.js";
import { isAllowedFreeProxySource } from "../src/proxy/free-proxy-sources.js";

const DEFAULT_SOURCE =
  "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/countries/{cc}/data.json";

function anonymousConfig() {
  const config = cloneConfig(DEFAULT_CONFIG);
  config.anonymous = true;
  config.webui.enabled = false;
  return config;
}

describe("free proxy config defaults", () => {
  it("is disabled by default with safe defaults", () => {
    assert.equal(DEFAULT_CONFIG.free_proxies.enabled, false);
    assert.deepEqual(DEFAULT_CONFIG.free_proxies.countries, []);
    assert.deepEqual(DEFAULT_CONFIG.free_proxies.protocols, [
      "http",
      "https",
      "socks5",
    ]);
    assert.equal(DEFAULT_CONFIG.free_proxies.refresh_seconds, 600);
    assert.equal(DEFAULT_CONFIG.free_proxies.test_timeout_ms, 4000);
    assert.equal(DEFAULT_CONFIG.free_proxies.test_concurrency, 20);
    assert.equal(DEFAULT_CONFIG.free_proxies.max_candidates, 300);
    assert.equal(DEFAULT_CONFIG.free_proxies.max_active, 40);
    assert.ok(
      DEFAULT_CONFIG.free_proxies.sources.some((source) =>
        source.endsWith("/proxies/all/data.json"),
      ),
    );
    assert.ok(DEFAULT_CONFIG.free_proxies.sources.includes(DEFAULT_SOURCE));
    assert.ok(
      DEFAULT_CONFIG.free_proxies.sources.some((source) =>
        source.includes("/proxifly/free-proxy-list@main"),
      ),
    );
    assert.ok(
      DEFAULT_CONFIG.free_proxies.sources.some((source) =>
        source.endsWith("/TheSpeedX/PROXY-List/master/socks5.txt"),
      ),
    );
    assert.ok(
      DEFAULT_CONFIG.free_proxies.sources.every((source) =>
        isAllowedFreeProxySource(source),
      ),
    );
  });

  it("clones the free proxy settings without sharing arrays", () => {
    const copy = cloneConfig(DEFAULT_CONFIG);
    copy.free_proxies.countries.push("US");
    copy.free_proxies.sources.push("https://cdn.jsdelivr.net/x.json");
    copy.free_proxies.protocols.push("socks5h");
    assert.deepEqual(DEFAULT_CONFIG.free_proxies.countries, []);
    assert.equal(
      DEFAULT_CONFIG.free_proxies.sources.includes(
        "https://cdn.jsdelivr.net/x.json",
      ),
      false,
    );
    assert.equal(DEFAULT_CONFIG.free_proxies.protocols.includes("socks5h"), false);
  });

  it("parses a config file with free_proxies settings", () => {
    const config = normalizeConfig(
      parseConfig(
        JSON.stringify({
          anonymous: true,
          webui: { enabled: false, listen: "0.0.0.0:8081", username: "admin", session_ttl_minutes: 480 },
          free_proxies: {
            enabled: true,
            countries: ["us", "de"],
            protocols: ["http", "SOCKS5"],
            refresh_seconds: 120,
            max_active: 5,
          },
        }),
        "test.json",
      ),
    );
    assert.equal(config.free_proxies.enabled, true);
    assert.deepEqual(config.free_proxies.countries, ["US", "DE"]);
    assert.deepEqual(config.free_proxies.protocols, ["http", "socks5"]);
    assert.equal(config.free_proxies.refresh_seconds, 120);
    assert.equal(config.free_proxies.max_active, 5);
    assert.equal(config.free_proxies.test_timeout_ms, 4000);
  });
});

describe("free proxy config validation", () => {
  it("rejects countries that are not two-letter codes", () => {
    const config = anonymousConfig();
    config.free_proxies.countries = ["USA"];
    assert.throws(
      () => normalizeConfig(config),
      (error: unknown) =>
        error instanceof ConfigError && /countries/i.test(error.message),
    );
  });

  it("rejects socks4 and unknown protocols", () => {
    const config = anonymousConfig();
    config.free_proxies.protocols = ["socks4"];
    assert.throws(
      () => normalizeConfig(config),
      (error: unknown) =>
        error instanceof ConfigError && /protocols/i.test(error.message),
    );
  });

  it("rejects non-https or non-allowlisted source URLs without echoing the URL", () => {
    const badUrls = [
      "http://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/all/data.json",
      "https://evil.example.com/proxies/all/data.json",
      "not a url",
    ];
    for (const url of badUrls) {
      const config = anonymousConfig();
      config.free_proxies.sources = [url];
      assert.throws(
        () => normalizeConfig(config),
        (error: unknown) =>
          error instanceof ConfigError &&
          /sources/i.test(error.message) &&
          !error.message.includes("evil.example.com"),
      );
    }
  });

  it("requires a usable source when enabled", () => {
    const empty = anonymousConfig();
    empty.free_proxies.enabled = true;
    empty.free_proxies.sources = [];
    assert.throws(
      () => normalizeConfig(empty),
      (error: unknown) =>
        error instanceof ConfigError && /sources/i.test(error.message),
    );

    const templateOnly = anonymousConfig();
    templateOnly.free_proxies.enabled = true;
    templateOnly.free_proxies.sources = [DEFAULT_SOURCE];
    templateOnly.free_proxies.countries = [];
    assert.throws(
      () => normalizeConfig(templateOnly),
      (error: unknown) =>
        error instanceof ConfigError && /countries/i.test(error.message),
    );
  });

  it("allows a template-only source when countries are selected", () => {
    const config = anonymousConfig();
    config.free_proxies.enabled = true;
    config.free_proxies.sources = [DEFAULT_SOURCE];
    config.free_proxies.countries = ["GB"];
    const normalized = normalizeConfig(config);
    assert.deepEqual(normalized.free_proxies.countries, ["GB"]);
    assert.equal(normalized.free_proxies.sources[0], DEFAULT_SOURCE);
  });

  it("caps the configured country codes and source list", () => {
    const tooManyCountries = anonymousConfig();
    tooManyCountries.free_proxies.countries = Array.from({ length: 33 }, (_, index) =>
      String.fromCharCode(65 + Math.floor(index / 26)) +
      String.fromCharCode(65 + (index % 26)),
    );
    assert.throws(
      () => normalizeConfig(tooManyCountries),
      (error: unknown) =>
        error instanceof ConfigError && /at most 32/i.test(error.message),
    );

    const tooManySources = anonymousConfig();
    tooManySources.free_proxies.sources = Array.from(
      { length: 65 },
      (_, index) => `https://cdn.jsdelivr.net/gh/x/${index}.json`,
    );
    assert.throws(
      () => normalizeConfig(tooManySources),
      (error: unknown) =>
        error instanceof ConfigError && /at most 64/i.test(error.message),
    );
  });

  it("bounds numeric settings and keeps max_active within max_candidates", () => {
    const zeroRefresh = anonymousConfig();
    zeroRefresh.free_proxies.refresh_seconds = 0;
    assert.throws(() => normalizeConfig(zeroRefresh), ConfigError);

    const tooManyActive = anonymousConfig();
    tooManyActive.free_proxies.max_candidates = 10;
    tooManyActive.free_proxies.max_active = 20;
    assert.throws(
      () => normalizeConfig(tooManyActive),
      (error: unknown) =>
        error instanceof ConfigError && /max_active/.test(error.message),
    );

    const hugeConcurrency = anonymousConfig();
    hugeConcurrency.free_proxies.test_concurrency = 100000;
    assert.throws(() => normalizeConfig(hugeConcurrency), ConfigError);
  });
});

describe("free proxy environment configuration", () => {
  it("reads free proxy switches from environment variables", () => {
    const cfg = configFromEnv({
      PORT: "10000",
      ANONYMOUS: "true",
      FREE_PROXIES: "true",
      FREE_PROXY_COUNTRIES: "us, de",
      FREE_PROXY_PROTOCOLS: "http,socks5",
      FREE_PROXY_REFRESH_SECONDS: "300",
      FREE_PROXY_TIMEOUT_MS: "2500",
      FREE_PROXY_SOURCES:
        "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/countries/{cc}/data.json",
    });
    assert.equal(cfg.free_proxies.enabled, true);
    assert.deepEqual(cfg.free_proxies.countries, ["US", "DE"]);
    assert.deepEqual(cfg.free_proxies.protocols, ["http", "socks5"]);
    assert.equal(cfg.free_proxies.refresh_seconds, 300);
    assert.equal(cfg.free_proxies.test_timeout_ms, 2500);
    assert.deepEqual(cfg.free_proxies.sources, [
      "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main/proxies/countries/{cc}/data.json",
    ]);
  });

  it("overlays free proxy env switches onto a file config", () => {
    const base = cloneConfig(DEFAULT_CONFIG);
    const applied = applyPlatformEnv(base, {
      FREE_PROXIES: "off",
      FREE_PROXY_COUNTRIES: "FR",
      FREE_PROXY_TIMEOUT_MS: "1500",
    });
    assert.equal(applied.free_proxies.enabled, false);
    assert.deepEqual(applied.free_proxies.countries, ["FR"]);
    assert.equal(applied.free_proxies.test_timeout_ms, 1500);
  });
});
