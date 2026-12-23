import type { Logger } from "../telemetry/logger.js";
import type { FreeProxiesConfig } from "../types/config.js";
import type { ProxyPool } from "./proxy-pool.js";
import {
  buildFreeProxySourceUrls,
  countryForSource,
  defaultProtocolForSource,
  extractFreeProxyUrls,
  fetchFreeProxySource,
  freeProxySourceFormat,
  mergeFreeProxyCandidates,
} from "./free-proxy-sources.js";
import {
  testFreeProxyCandidates,
  type FreeProxyProbe,
} from "./free-proxy-tester.js";

// FreeProxyScheduler is the timer surface the provider needs. Tests inject a
// fake scheduler; production uses the global timers.
export interface FreeProxyScheduler {
  setInterval(callback: () => unknown, ms: number): unknown;
  clearInterval(handle: unknown): void;
}

const DEFAULT_SCHEDULER: FreeProxyScheduler = {
  setInterval(callback, ms) {
    const timer = globalThis.setInterval(() => {
      void callback();
    }, ms);
    timer.unref?.();
    return timer;
  },
  clearInterval(handle) {
    if (handle !== undefined) {
      globalThis.clearInterval(handle as ReturnType<typeof setInterval>);
    }
  },
};

export interface FreeProxyProviderOptions {
  config: FreeProxiesConfig;
  pool: ProxyPool;
  logger: Logger;
  scheduler?: FreeProxyScheduler;
  fetchImpl?: typeof fetch;
  probe?: FreeProxyProbe;
}

// FreeProxyProvider refreshes the dynamic working free-proxy set from the
// configured allowlisted sources: fetch, parse/filter, test, then atomically
// swap the working routes into the shared ProxyPool. Refreshes never clear a
// previously working set on a source failure; an empty test result does clear
// it so the pool fails closed instead of silently using the host egress IP.
export class FreeProxyProvider {
  readonly #config: FreeProxiesConfig;
  readonly #pool: ProxyPool;
  readonly #logger: Logger;
  readonly #scheduler: FreeProxyScheduler;
  readonly #fetchImpl: typeof fetch | undefined;
  readonly #probe: FreeProxyProbe | undefined;
  #timer: unknown;
  #running = false;
  #generation = 0;

  constructor(options: FreeProxyProviderOptions) {
    this.#config = options.config;
    this.#pool = options.pool;
    this.#logger = options.logger;
    this.#scheduler = options.scheduler ?? DEFAULT_SCHEDULER;
    this.#fetchImpl = options.fetchImpl;
    this.#probe = options.probe;
  }

  // start performs the initial refresh and schedules the following ones. A
  // disabled provider clears any dynamic set and never schedules a timer.
  async start(): Promise<void> {
    if (!this.#config.enabled) {
      this.stop();
      return;
    }
    if (this.#timer !== undefined) {
      return;
    }
    const generation = ++this.#generation;
    await this.refresh();
    if (generation !== this.#generation || !this.#config.enabled) {
      return;
    }
    if (this.#timer !== undefined) {
      return;
    }
    this.#timer = this.#scheduler.setInterval(
      () => this.refresh(),
      Math.max(1, this.#config.refresh_seconds) * 1000,
    );
  }

  // stop ends the refresh timer and removes every dynamic target. Static
  // proxies stay in the pool. Cancelling the generation makes an in-flight
  // refresh discard its result instead of installing routes after stop.
  stop(): void {
    this.#generation += 1;
    if (this.#timer !== undefined) {
      this.#scheduler.clearInterval(this.#timer);
      this.#timer = undefined;
    }
    this.#pool.setDynamicTargets([]);
  }

  // refresh runs one fetch/filter/test cycle and swaps the working proxies into
  // the pool. Concurrent refreshes are skipped.
  async refresh(): Promise<void> {
    if (!this.#config.enabled || this.#running) {
      return;
    }
    this.#running = true;
    const generation = this.#generation;
    try {
      const config = this.#config;
      const urls = buildFreeProxySourceUrls(config.sources, config.countries);
      if (urls.length === 0) {
        this.#logger.warn("free proxy refresh failed", "proxy", {
          event: "free_proxies_refresh_failed",
          error: "no allowed free proxy sources configured",
        });
        return;
      }

      const results = await Promise.allSettled(
        urls.map(async (url) => {
          const format = freeProxySourceFormat(url);
          if (format === undefined) {
            throw new Error("free proxy source URL is not allowed");
          }
          const text = await fetchFreeProxySource(url, {
            timeoutMs: config.test_timeout_ms,
            ...(this.#fetchImpl !== undefined
              ? { fetchImpl: this.#fetchImpl }
              : {}),
          });
          const defaultProtocol = defaultProtocolForSource(url);
          const country = countryForSource(url);
          return extractFreeProxyUrls(text, {
            protocols: config.protocols,
            countries: config.countries,
            maxCandidates: config.max_candidates,
            format,
            ...(defaultProtocol !== undefined ? { defaultProtocol } : {}),
            ...(country !== undefined ? { country } : {}),
          });
        }),
      );

      const errors: string[] = [];
      const lists: string[][] = [];
      for (const result of results) {
        if (result.status === "rejected") {
          errors.push(
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason),
          );
          continue;
        }
        lists.push(result.value);
      }

      if (errors.length === results.length) {
        throw new Error(errors[0] ?? "all free proxy sources failed");
      }

      const limit = Math.max(0, Math.floor(config.max_candidates));
      const candidates = mergeFreeProxyCandidates(lists, limit);
      if (errors.length > 0) {
        this.#logger.warn("some free proxy sources failed", "proxy", {
          event: "free_proxies_source_failed",
          failed_sources: errors.length,
          source_count: urls.length,
          error: errors[0],
        });
      }

      const tested = await testFreeProxyCandidates(candidates, {
        timeoutMs: config.test_timeout_ms,
        concurrency: config.test_concurrency,
        maxActive: config.max_active,
        ...(this.#probe !== undefined ? { probe: this.#probe } : {}),
      });
      if (generation !== this.#generation) {
        return;
      }
      this.#pool.setDynamicTargets(tested.working);
      this.#logger.info("free proxies refreshed", "proxy", {
        event: "free_proxies_refreshed",
        sources: urls.length,
        candidates: candidates.length,
        tested: tested.tested,
        failed: tested.failed,
        working: tested.working.length,
      });
    } catch (error) {
      if (generation === this.#generation) {
        this.#logger.warn("free proxy refresh failed", "proxy", {
          event: "free_proxies_refresh_failed",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } finally {
      this.#running = false;
    }
  }
}
