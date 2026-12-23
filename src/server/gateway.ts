import type { ServerResponse } from "node:http";
import type { Config, Tier } from "../types/config.js";
import { KeyPool } from "../auth/key-pool.js";
import { ModelCatalog } from "../proxy/model-catalog.js";
import { AttemptRunner } from "../proxy/attempt-runner.js";
import {
  ProxyPool,
  parseProxyUrl,
  proxyEntriesFromConfig,
  type ProxyRoute,
} from "../proxy/proxy-pool.js";
import { FreeProxyProvider } from "../proxy/free-proxy-provider.js";
import { Logger } from "../telemetry/logger.js";
import { LogBroker } from "../telemetry/log-broker.js";
import { Metrics } from "../telemetry/metrics.js";
import { fingerprintSecret } from "../config/secrets.js";
import { handleCompletion } from "./completion-handler.js";

// proxyPasswords extracts decoded proxy passwords so the logger masks them even
// if a transport error ever prints a credential separately from its URL.
function proxyPasswords(entries: readonly string[]): string[] {
  const passwords: string[] = [];
  for (const entry of entries) {
    try {
      const password = parseProxyUrl(entry)?.password;
      if (password !== undefined && password !== "") {
        passwords.push(password);
      }
    } catch {
      // Invalid entries fail when the pool is built; nothing to mask here.
    }
  }
  return passwords;
}

// proxyEntriesEqual reports whether two proxy lists are identical.
function proxyEntriesEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry === b[index]);
}

// Gateway serves the public API. It owns the key pools, the model catalog and
// the telemetry, and routes every client request to the upstream lane that
// can serve it.
export class Gateway {
  readonly logger: Logger;
  readonly logs: LogBroker;
  readonly metrics = new Metrics();
  readonly catalog: ModelCatalog;
  runner: AttemptRunner;

  private zenPool: KeyPool;
  private goPool: KeyPool;
  private proxyEntries: string[] = [];
  private proxyPool: ProxyPool;
  private freeProxyProvider: FreeProxyProvider | undefined;
  private backgroundStarted = false;
  private config: Config;
  constructor(config: Config) {
    this.config = config;
    this.logs = new LogBroker(config.logging.ring_size);
    this.logger = new Logger(this.logs);
    this.catalog = new ModelCatalog({
      prefer: config.prefer,
      protocols: config.models.protocols,
      freeOnly: config.models.free_only,
    });
    this.zenPool = new KeyPool(config.zen_keys);
    this.goPool = new KeyPool(config.go_keys);
    this.proxyEntries = proxyEntriesFromConfig(
      config.proxies,
      config.proxyfile,
    );
    this.proxyPool = this.buildProxyPool();
    this.freeProxyProvider = this.buildFreeProxyProvider();
    this.runner = this.buildRunner();
    this.logger.setLevel(config.logging.level);
    this.logger.replaceSecrets(this.secrets());
  }

  // apply swaps the running configuration.
  apply(config: Config): void {
    // Load the proxy file and build any replacement route pool before mutating
    // live state so a bad entry or unreadable file leaves the previous
    // configuration serving requests unchanged.
    const proxyEntries = proxyEntriesFromConfig(config.proxies, config.proxyfile);
    const egressChanged =
      !proxyEntriesEqual(proxyEntries, this.proxyEntries) ||
      JSON.stringify(config.free_proxies) !==
        JSON.stringify(this.config.free_proxies);
    let nextPool = this.proxyPool;
    let nextProvider = this.freeProxyProvider;
    if (egressChanged) {
      nextPool = new ProxyPool(proxyEntries, {
        requireProxy: config.free_proxies.enabled,
      });
      nextProvider = config.free_proxies.enabled
        ? new FreeProxyProvider({
            config: config.free_proxies,
            pool: nextPool,
            logger: this.logger,
          })
        : undefined;
    }
    const nextZenPool = new KeyPool(config.zen_keys);
    const nextGoPool = new KeyPool(config.go_keys);
    if (egressChanged) {
      this.freeProxyProvider?.stop();
    }
    this.config = config;
    this.zenPool = nextZenPool;
    this.goPool = nextGoPool;
    this.proxyEntries = proxyEntries;
    this.proxyPool = nextPool;
    this.freeProxyProvider = nextProvider;
    this.runner = this.buildRunner();
    if (
      this.backgroundStarted &&
      egressChanged &&
      this.freeProxyProvider !== undefined
    ) {
      void this.freeProxyProvider.start();
    }
    this.catalog.setOptions({
      prefer: config.prefer,
      protocols: config.models.protocols,
      freeOnly: config.models.free_only,
    });
    this.logger.setLevel(config.logging.level);
    this.logger.replaceSecrets(this.secrets());
    this.logs.resize(config.logging.ring_size);
  }

  // current returns the running configuration.
  current(): Config {
    return this.config;
  }

  // buildProxyPool creates the route pool of the running configuration. Free
  // proxies make egress require a proxy: the pool then fails closed until a
  // working proxy exists instead of leaking the host's egress IP.
  private buildProxyPool(): ProxyPool {
    return new ProxyPool(this.proxyEntries, {
      requireProxy: this.config.free_proxies.enabled,
    });
  }

  // buildFreeProxyProvider creates the dynamic free-proxy refresher when that
  // feature is enabled.
  private buildFreeProxyProvider(): FreeProxyProvider | undefined {
    if (!this.config.free_proxies.enabled) {
      return undefined;
    }
    return new FreeProxyProvider({
      config: this.config.free_proxies,
      pool: this.proxyPool,
      logger: this.logger,
    });
  }

  // startBackgroundTasks starts the dynamic free-proxy refresher. It is a
  // no-op when free proxies are disabled.
  async startBackgroundTasks(): Promise<void> {
    this.backgroundStarted = true;
    await this.freeProxyProvider?.start();
  }

  // stopBackgroundTasks stops the free-proxy refresher and clears its dynamic
  // routes.
  stopBackgroundTasks(): void {
    this.backgroundStarted = false;
    this.freeProxyProvider?.stop();
  }

  // buildRunner creates the attempt runner of the running configuration.
  private buildRunner(): AttemptRunner {
    return new AttemptRunner(
      { zen: this.zenPool, go: this.goPool },
      this.config.upstream,
      this.config.retry.max_attempts,
      this.config.retry.timeout_seconds,
      this.logger,
      this.metrics,
      this.config.performance.failure_cooldown_seconds,
      this.proxyPool,
    );
  }

  // secrets lists the values the logger masks out of its output.
  private secrets(): string[] {
    const config = this.config;
    const values = [
      ...config.server_keys,
      ...config.zen_keys,
      ...config.go_keys,
      ...this.proxyEntries,
      ...proxyPasswords(this.proxyEntries),
    ];
    if (config.webui.password !== undefined) {
      values.push(config.webui.password);
    }
    return values;
  }

  // serverKeys returns the local server keys the client authenticates with.
  serverKeys(): string[] {
    return this.config.server_keys;
  }

  // hasZenKeys reports whether the Zen tier has a key.
  hasZenKeys(): boolean {
    return !this.zenPool.isEmpty();
  }

  // hasGoKeys reports whether the Go tier has a key.
  hasGoKeys(): boolean {
    return !this.goPool.isEmpty();
  }

  // nextProxyRoute returns the next egress route of the running proxy pool, or
  // undefined when no proxy route is available. Helper traffic such as the
  // catalog refresh uses it while free proxies require egress.
  nextProxyRoute(): ProxyRoute | undefined {
    return this.proxyPool.next();
  }

  // tierBase returns the base URL of a tier.
  tierBase(tier: Tier): string {
    return tier === "go" ? this.config.upstream.go : this.config.upstream.zen;
  }

  // handleCompletion serves one completion request.
  async handleCompletion(
    protocol: Parameters<typeof handleCompletion>[1],
    body: Buffer,
    headers: NodeJS.Dict<string | string[]>,
    response: ServerResponse,
    scope: string,
  ): Promise<void> {
    await handleCompletion(this, protocol, body, headers, response, scope);
  }

  // debugRequest runs one request in-process for the Playground. The response
  // is captured rather than forwarded to a client.
  async debugRequest(
    protocol: Parameters<typeof handleCompletion>[1],
    payload: Record<string, unknown>,
    serverKey: string,
  ): Promise<{ status: number; body: unknown; requestId: string }> {
    const body = Buffer.from(JSON.stringify(payload), "utf8");
    const headers: NodeJS.Dict<string | string[]> = {
      authorization: `Bearer ${serverKey}`,
      "content-type": "application/json",
    };
    const chunks: Buffer[] = [];
    let status = 0;
    const response = {
      writeHead(code: number): typeof response {
        status = code;
        return response;
      },
      setHeader(): void {},
      end(chunk?: Buffer | string): void {
        if (chunk !== undefined) {
          chunks.push(
            Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, "utf8"),
          );
        }
      },
      headersSent: false,
    } as unknown as ServerResponse;
    await this.handleCompletion(
      protocol,
      body,
      headers,
      response,
      serverKeyScope(serverKey),
    );
    const text = Buffer.concat(chunks).toString("utf8");
    let parsed: unknown = text;
    try {
      parsed = text === "" ? null : (JSON.parse(text) as unknown);
    } catch {
      parsed = text;
    }
    return { status, body: parsed, requestId: "" };
  }
}

// serverKeyScope returns the scope a server key scopes its sessions with.
export function serverKeyScope(key: string): string {
  return key === "" ? "" : fingerprintSecret(key);
}
