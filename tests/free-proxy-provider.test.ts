import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Logger } from "../src/telemetry/logger.js";
import type { FreeProxiesConfig } from "../src/types/config.js";
import { ProxyPool } from "../src/proxy/proxy-pool.js";
import {
  FreeProxyProvider,
  type FreeProxyScheduler,
} from "../src/proxy/free-proxy-provider.js";

const CDN = "https://cdn.jsdelivr.net/gh/proxyscrape/free-proxy-list@main";
const ALL = `${CDN}/proxies/all/data.json`;
const TEMPLATE = `${CDN}/proxies/countries/{cc}/data.json`;

function baseConfig(
  overrides: Partial<FreeProxiesConfig> = {},
): FreeProxiesConfig {
  return {
    enabled: true,
    sources: [ALL],
    countries: [],
    protocols: ["http", "https", "socks5", "socks5h"],
    refresh_seconds: 600,
    test_timeout_ms: 1000,
    test_concurrency: 4,
    max_candidates: 20,
    max_active: 5,
    ...overrides,
  };
}

function jsonResponse(records: unknown[]): Response {
  return new Response(JSON.stringify(records), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function fakeLogger(): {
  logger: Logger;
  events: Array<{ level: string; fields: Record<string, unknown> }>;
} {
  const events: Array<{ level: string; fields: Record<string, unknown> }> = [];
  const record =
    (level: string) =>
    (
      _message: string,
      _component: string,
      fields?: Record<string, unknown>,
    ): void => {
      events.push({ level, fields: fields ?? {} });
    };
  const logger = {
    debug: record("debug"),
    info: record("info"),
    warn: record("warn"),
    error: record("error"),
  } as unknown as Logger;
  return { logger, events };
}

function fakeScheduler(): {
  scheduler: FreeProxyScheduler;
  delays: number[];
  callbacks: Array<() => unknown>;
  cleared: unknown[];
} {
  const delays: number[] = [];
  const callbacks: Array<() => unknown> = [];
  const cleared: unknown[] = [];
  const scheduler: FreeProxyScheduler = {
    setInterval(callback: () => unknown, ms: number): unknown {
      callbacks.push(callback);
      delays.push(ms);
      return callbacks.length;
    },
    clearInterval(handle: unknown): void {
      cleared.push(handle);
    },
  };
  return { scheduler, delays, callbacks, cleared };
}

const RECORDS = [
  { protocol: "http", ip: "203.0.113.10", port: 8080, country_code: "US" },
  { protocol: "socks5", ip: "203.0.113.11", port: 1080, country_code: "DE" },
  { protocol: "http", ip: "203.0.113.12", port: 8081, country_code: "DE" },
];

describe("free proxy provider lifecycle", () => {
  it("fetches, tests and installs working proxies on start, then schedules refresh", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger, events } = fakeLogger();
    const { scheduler, delays } = fakeScheduler();
    const requested: string[] = [];
    const probed: string[] = [];
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return jsonResponse(RECORDS);
      },
      probe: async (target) => {
        probed.push(target.label);
      },
    });

    await provider.start();

    assert.deepEqual(requested, [ALL]);
    assert.deepEqual(probed, [
      "203.0.113.10:8080",
      "203.0.113.11:1080",
      "203.0.113.12:8081",
    ]);
    assert.equal(pool.size, 3);
    assert.equal(pool.allowsDirect(), false);
    assert.equal(pool.unavailableReason(), undefined);
    assert.deepEqual(delays, [600_000]);
    assert.ok(
      events.some(
        (event) => event.level === "info" && event.fields["working"] === 3,
      ),
    );
  });

  it("expands country templates and filters candidates to the selected countries", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger } = fakeLogger();
    const { scheduler } = fakeScheduler();
    const requested: string[] = [];
    const probed: string[] = [];
    const provider = new FreeProxyProvider({
      config: baseConfig({
        sources: [TEMPLATE],
        countries: ["DE"],
      }),
      pool,
      logger,
      scheduler,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return jsonResponse(RECORDS);
      },
      probe: async (target) => {
        probed.push(target.label);
      },
    });

    await provider.start();

    assert.deepEqual(requested, [
      `${CDN}/proxies/countries/de/data.json`,
    ]);
    assert.deepEqual(probed, ["203.0.113.11:1080", "203.0.113.12:8081"]);
    assert.equal(pool.size, 2);
  });

  it("uses the template country for country-scoped text lists without per-row metadata", async () => {
    const template =
      "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/countries/{CC}/data.txt";
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger } = fakeLogger();
    const { scheduler } = fakeScheduler();
    const requested: string[] = [];
    const probed: string[] = [];
    const provider = new FreeProxyProvider({
      config: baseConfig({
        sources: [template],
        countries: ["de"],
        protocols: ["socks5"],
      }),
      pool,
      logger,
      scheduler,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return new Response(
          "socks5://203.0.113.20:1080\nhttp://203.0.113.21:8080\n",
          { status: 200 },
        );
      },
      probe: async (target) => {
        probed.push(target.label);
      },
    });

    await provider.start();

    assert.deepEqual(requested, [
      "https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/countries/DE/data.txt",
    ]);
    assert.deepEqual(probed, ["203.0.113.20:1080"]);
  });

  it("refreshes on the timer and swaps the working set atomically", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger } = fakeLogger();
    const { scheduler, callbacks } = fakeScheduler();
    let records = [RECORDS[0]!];
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => jsonResponse(records),
      probe: async () => {},
    });
    await provider.start();
    assert.equal(pool.next()?.label, "203.0.113.10:8080");

    records = [RECORDS[1]!];
    assert.equal(callbacks.length, 1);
    await callbacks[0]!();

    assert.equal(pool.size, 1);
    assert.equal(pool.next()?.label, "203.0.113.11:1080");
  });

  it("stops its timer and clears dynamic targets when stopped or disabled", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger } = fakeLogger();
    const { scheduler, delays, cleared } = fakeScheduler();
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => jsonResponse(RECORDS),
      probe: async () => {},
    });
    await provider.start();
    assert.equal(pool.size, 3);

    provider.stop();
    assert.deepEqual(cleared, [1]);
    assert.equal(pool.size, 0);
    assert.match(pool.unavailableReason() ?? "", /no working proxy/i);

    let fetched = 0;
    const disabled = new FreeProxyProvider({
      config: baseConfig({ enabled: false }),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => {
        fetched += 1;
        return jsonResponse(RECORDS);
      },
      probe: async () => {},
    });
    await disabled.start();
    assert.equal(fetched, 0);
    assert.deepEqual(delays, [600_000]);
    assert.equal(pool.size, 0);
  });

  it("logs refresh failures without dropping the last working set", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger, events } = fakeLogger();
    const { scheduler } = fakeScheduler();
    let fail = false;
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => {
        if (fail) {
          throw new Error("upstream source unavailable");
        }
        return jsonResponse(RECORDS);
      },
      probe: async () => {},
    });
    await provider.start();
    assert.equal(pool.size, 3);

    fail = true;
    await provider.refresh();
    assert.equal(pool.size, 3);
    assert.ok(
      events.some(
        (event) =>
          event.level === "warn" &&
          event.fields["event"] === "free_proxies_refresh_failed",
      ),
    );
  });

  it("fails closed when no candidate proxy works", async () => {
    const pool = new ProxyPool([], { requireProxy: true });
    const { logger, events } = fakeLogger();
    const { scheduler } = fakeScheduler();
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => jsonResponse(RECORDS),
      probe: async () => {
        throw new Error("connect ENETUNREACH");
      },
    });
    await provider.start();

    assert.equal(pool.size, 0);
    assert.equal(pool.allowsDirect(), false);
    assert.match(pool.unavailableReason() ?? "", /no working proxy/i);
    assert.ok(
      events.some(
        (event) => event.level === "info" && event.fields["working"] === 0,
      ),
    );
  });

  it("does not install routes or schedule when stopped during the initial refresh", async () => {
    const pool = new ProxyPool(["http://static.example:8080"], {
      requireProxy: true,
    });
    const { logger } = fakeLogger();
    const { scheduler, callbacks } = fakeScheduler();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const provider = new FreeProxyProvider({
      config: baseConfig(),
      pool,
      logger,
      scheduler,
      fetchImpl: async () => {
        await gate;
        return jsonResponse(RECORDS);
      },
      probe: async () => {},
    });

    const starting = provider.start();
    provider.stop();
    release();
    await starting;

    assert.equal(callbacks.length, 0);
    assert.equal(pool.size, 1);
  });
});
