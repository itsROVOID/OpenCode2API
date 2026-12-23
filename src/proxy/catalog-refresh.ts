import type { Config } from "../types/config.js";
import { isV1Upstream } from "../protocol/lanes.js";
import { V2_USER_AGENT } from "../protocol/lanes.js";
import { ANONYMOUS_KEY } from "../config/defaults.js";
import {
  CAPABILITIES_URL,
  GO_DOCS_URL,
  ZEN_DOCS_URL,
  parseCapabilities,
  parseModelsWithMetadata,
  parseProtocolDocs,
  type DiscoveredModelsResult,
} from "./model-discovery.js";
import { isDirectRoute } from "./proxy-pool.js";
import { sendHttpsWithOpenCodeCiphers } from "./node-https.js";
import type { Gateway } from "../server/gateway.js";

// The timeout the catalog refresh allows.
const REFRESH_TIMEOUT_MS = 30_000;

// While free proxies are required, a refresh that could not reach the upstream
// retries soon instead of waiting a full refresh interval for a working proxy.
const PROXY_RETRY_MS = 15_000;

// Proxy route attempts one catalog request makes before it fails.
const PROXY_ATTEMPTS = 3;

// A single proxy route attempt is abandoned after this long so one stalled free
// proxy cannot consume the whole refresh budget.
const PROXY_ATTEMPT_TIMEOUT_MS = 8_000;

// linkedSignal aborts when the outer signal aborts or the attempt timeout
// elapses, whichever comes first.
function linkedSignal(
  outer: AbortSignal,
  timeoutMs: number,
): { signal: AbortSignal; dispose: () => void } {
  const controller = new AbortController();
  const onOuter = (): void => controller.abort();
  if (outer.aborted) {
    controller.abort();
  } else {
    outer.addEventListener("abort", onOuter, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timer);
      outer.removeEventListener("abort", onOuter);
    },
  };
}

// CatalogRefreshResult reports the outcome of one refresh. The admin sync
// endpoint surfaces a failure instead of claiming zero models were synced.
export interface CatalogRefreshResult {
  ok: boolean;
  synced: number;
  error?: string;
}

interface TextResponse {
  status: number;
  text: string;
}

// CatalogRefresher keeps the model catalog in step with the upstream. It
// refreshes the two model listings and the capability catalog on a timer.
export class CatalogRefresher {
  private timer: NodeJS.Timeout | undefined;
  private running = false;
  private stopped = false;

  constructor(
    private readonly gateway: Gateway,
    _config: Config,
  ) {}

  // start performs the first refresh and schedules the following ones. While
  // free proxies are required, a failed refresh retries quickly so the catalog
  // appears as soon as the proxy pool has working routes.
  async start(): Promise<void> {
    this.stopped = false;
    const result = await this.refresh();
    this.scheduleNext(result);
  }

  // stop ends the refresh timer.
  stop(): void {
    this.stopped = true;
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private scheduleNext(result: CatalogRefreshResult): void {
    if (this.stopped) {
      return;
    }
    const config = this.gateway.current();
    const baseMs = Math.max(1, config.models.refresh_seconds) * 1000;
    const delayMs =
      !result.ok && config.free_proxies.enabled
        ? Math.min(baseMs, PROXY_RETRY_MS)
        : baseMs;
    this.timer = setTimeout(() => {
      void this.refresh().then((next) => this.scheduleNext(next));
    }, delayMs);
    this.timer.unref?.();
  }

  // refresh reads the model listings and the capability catalog. The catalog
  // is replaced only when at least one listing succeeded. While free proxies
  // are enabled every request tunnels through the proxy pool and never falls
  // back to the host's direct address.
  async refresh(): Promise<CatalogRefreshResult> {
    if (this.running) {
      return { ok: false, synced: 0, error: "catalog refresh is already running" };
    }
    this.running = true;
    try {
      const config = this.gateway.current();
      const [zenResult, goResult] = await Promise.allSettled([
        this.fetchTierModels(
          config.upstream.zen,
          config.zen_keys[0] ?? ANONYMOUS_KEY,
        ),
        this.fetchTierModels(
          config.upstream.go,
          config.go_keys[0] ?? ANONYMOUS_KEY,
        ),
      ]);
      const zen =
        zenResult.status === "fulfilled"
          ? zenResult.value
          : { ids: [], models: [] };
      const go =
        goResult.status === "fulfilled"
          ? goResult.value
          : { ids: [], models: [] };
      if (zen.ids.length > 0) {
        this.gateway.catalog.applyTier("zen", zen.ids);
        for (const model of zen.models) {
          this.gateway.catalog.applyMetadata(
            "zen",
            model.id,
            model.metadata,
            model.protocol,
          );
        }
      }
      if (go.ids.length > 0) {
        this.gateway.catalog.applyTier("go", go.ids);
        for (const model of go.models) {
          this.gateway.catalog.applyMetadata(
            "go",
            model.id,
            model.metadata,
            model.protocol,
          );
        }
      }
      const synced = zen.ids.length + go.ids.length;
      if (synced === 0) {
        const failure =
          zenResult.status === "rejected"
            ? zenResult.reason
            : goResult.status === "rejected"
              ? goResult.reason
              : undefined;
        const message =
          failure instanceof Error
            ? failure.message
            : failure !== undefined
              ? String(failure)
              : "upstream model listings returned no models";
        return { ok: false, synced: 0, error: message };
      }
      this.gateway.catalog.markLive(config.models.refresh_seconds);
      await this.refreshCapabilities(synced);
      return { ok: true, synced };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.gateway.logger.warn("catalog refresh failed", "models", {
        event: "catalog_refresh_failed",
        error: message,
      });
      return { ok: false, synced: 0, error: message };
    } finally {
      this.running = false;
    }
  }

  // request reads a catalog URL. With free proxies enabled the request tunnels
  // through the proxy pool and rotates over a few routes before failing; with
  // free proxies disabled it uses the host's normal fetch.
  private async request(
    url: string,
    headers: Record<string, string>,
  ): Promise<TextResponse> {
    const config = this.gateway.current();
    const signal = AbortSignal.timeout(REFRESH_TIMEOUT_MS);
    if (!config.free_proxies.enabled) {
      const response = await fetch(url, { headers, signal });
      return { status: response.status, text: await response.text() };
    }
    const headerBag = new Headers();
    for (const [name, value] of Object.entries(headers)) {
      headerBag.set(name, value);
    }
    let lastError: Error | undefined;
    for (let attempt = 0; attempt < PROXY_ATTEMPTS; attempt += 1) {
      const route = this.gateway.nextProxyRoute();
      if (route === undefined || isDirectRoute(route)) {
        throw new Error("no working proxy available for model catalog refresh");
      }
      const attemptSignal = linkedSignal(signal, PROXY_ATTEMPT_TIMEOUT_MS);
      try {
        const response = await sendHttpsWithOpenCodeCiphers(
          url,
          headerBag,
          "",
          attemptSignal.signal,
          "",
          undefined,
          route,
          "GET",
        );
        const chunks: Uint8Array[] = [];
        for await (const chunk of response.stream) {
          chunks.push(chunk);
        }
        const text = Buffer.concat(chunks).toString("utf8");
        if (response.status >= 500 && attempt < PROXY_ATTEMPTS - 1) {
          lastError = new Error(
            `catalog endpoint returned HTTP ${response.status}`,
          );
          continue;
        }
        return { status: response.status, text };
      } catch (error) {
        if (signal.aborted) {
          throw new Error("model catalog request timed out");
        }
        lastError = attemptSignal.signal.aborted
          ? new Error("proxy attempt timed out")
          : error instanceof Error
            ? error
            : new Error(String(error));
      } finally {
        attemptSignal.dispose();
      }
    }
    throw lastError ?? new Error("model catalog refresh through proxy failed");
  }

  // refreshCapabilities reads the upstream capability catalog. A failure is
  // logged only, because the model listings already carry the routes.
  private async refreshCapabilities(synced: number): Promise<void> {
    try {
      const response = await this.request(CAPABILITIES_URL, {
        Accept: "application/json",
        "User-Agent": V2_USER_AGENT,
      });
      if (response.status < 200 || response.status >= 300) {
        throw new Error(
          `OpenCode capability endpoint returned HTTP ${response.status}`,
        );
      }
      const capabilities = parseCapabilities(response.text);
      await this.applyDocs(capabilities, "zen", ZEN_DOCS_URL);
      await this.applyDocs(capabilities, "go", GO_DOCS_URL);
      this.gateway.catalog.applyCapabilities(capabilities);
      this.gateway.logger.info("model catalog refreshed", "models", {
        event: "catalog_refreshed",
        models: synced,
      });
    } catch (error) {
      this.gateway.logger.warn("capability refresh failed", "models", {
        event: "capability_refresh_failed",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // applyDocs refines the capability data with the endpoint table of a
  // documentation page. A page that cannot be fetched is skipped.
  private async applyDocs(
    capabilities: { protocols: { zen: Record<string, string>; go: Record<string, string> } },
    tier: "zen" | "go",
    url: string,
  ): Promise<void> {
    try {
      const response = await this.request(url, {
        Accept: "text/plain, text/markdown, */*",
        "User-Agent": V2_USER_AGENT,
      });
      if (response.status < 200 || response.status >= 300) {
        return;
      }
      const protocols = parseProtocolDocs(response.text);
      for (const [model, protocol] of Object.entries(protocols)) {
        capabilities.protocols[tier][model] = protocol;
      }
    } catch {
      // A documentation page that cannot be fetched only costs the refinement.
    }
  }

  // fetchTierModels lists the models a tier advertises.
  private async fetchTierModels(
    baseURL: string,
    key: string,
  ): Promise<DiscoveredModelsResult> {
    const url = `${baseURL.replace(/\/+$/, "")}/v1/models`;
    const response = await this.request(url, {
      Authorization: `Bearer ${key}`,
      "User-Agent": isV1Upstream(baseURL)
        ? "opencode/1.19.3"
        : V2_USER_AGENT,
      "x-opencode-client": "cli",
    });
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`models endpoint returned HTTP ${response.status}`);
    }
    return parseModelsWithMetadata(response.text);
  }
}
