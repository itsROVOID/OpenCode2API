import { readFileSync } from "node:fs";

export const PROXY_SCHEMES = ["http", "https", "socks5", "socks5h"] as const;

export type ProxyScheme = (typeof PROXY_SCHEMES)[number];

export interface ProxyTarget {
  readonly scheme: ProxyScheme;
  readonly hostname: string;
  readonly port: number;
  readonly username?: string;
  readonly password?: string;
  readonly label: string;
}

export interface DirectRoute {
  readonly direct: true;
  readonly label: "direct";
}

export type ProxyRoute = ProxyTarget | DirectRoute;

const DEFAULT_PORTS: Record<ProxyScheme, number> = {
  http: 80,
  https: 443,
  socks5: 1080,
  socks5h: 1080,
};

function invalidProxyUrl(): Error {
  // Never echo the input: proxy URLs routinely carry credentials, and URL
  // parse errors quote the original string.
  return new Error("invalid proxy URL");
}

function decodePart(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw invalidProxyUrl();
  }
}

// parseProxyUrl accepts the proxy forms supported by the daemon. Blank entries
// and the literal "direct" mean "no proxy", matching the existing config
// semantics. Errors deliberately omit the input so credentials cannot leak
// into logs.
export function parseProxyUrl(raw: string): ProxyTarget | undefined {
  const value = raw.trim();
  if (value === "" || value.toLowerCase() === "direct") {
    return undefined;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw invalidProxyUrl();
  }

  const scheme = parsed.protocol.replace(/:$/, "").toLowerCase();
  if (!(PROXY_SCHEMES as readonly string[]).includes(scheme)) {
    throw new Error(`unsupported proxy scheme: ${scheme || "(none)"}`);
  }
  const proxyScheme = scheme as ProxyScheme;
  if (parsed.hostname === "") {
    throw invalidProxyUrl();
  }

  const port = parsed.port === "" ? DEFAULT_PORTS[proxyScheme] : Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw invalidProxyUrl();
  }

  const hostname = parsed.hostname;
  const username = parsed.username === "" ? undefined : decodePart(parsed.username);
  const password = parsed.password === "" ? undefined : decodePart(parsed.password);

  return {
    scheme: proxyScheme,
    hostname,
    port,
    ...(username !== undefined ? { username } : {}),
    ...(password !== undefined ? { password } : {}),
    label: `${hostname}:${port}`,
  };
}

// readProxyFile reads one proxy URL per line, ignoring blank lines and comments.
export function readProxyFile(path: string): string[] {
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}

// proxyEntriesFromConfig merges inline proxies with entries from the optional
// proxy file. A configured but unreadable file is an error so a fail-closed
// deployment does not silently lose its configured egress path.
export function proxyEntriesFromConfig(
  proxies: readonly string[],
  proxyfile: string,
): string[] {
  const fileEntries = proxyfile.trim() === "" ? [] : readProxyFile(proxyfile);
  return [...proxies, ...fileEntries];
}

export interface ProxyPoolOptions {
  // requireProxy makes the pool fail-closed even when it holds no routes: known
  // static proxies (including an explicit "direct") are the only routes, plus
  // dynamically discovered ones.
  requireProxy?: boolean;
}

// ProxyPool rotates configured routes round-robin. A pool containing at least
// one proxy but no explicit "direct" entry is fail-closed: callers must not
// silently fall back to the host's own egress address, which is what the
// upstream quota rejects. An empty pool is direct-only for backward
// compatibility. Dynamic targets (working free proxies) can be swapped in
// atomically without rebuilding the pool.
export class ProxyPool {
  readonly #staticRoutes: ProxyRoute[];
  readonly #requireProxy: boolean;
  readonly #routeCooldowns = new Map<string, number>();
  #dynamicTargets: ProxyTarget[] = [];
  #cursor = 0;

  constructor(entries: readonly string[], options: ProxyPoolOptions = {}) {
    this.#requireProxy = options.requireProxy === true;
    const routes: ProxyRoute[] = [];
    for (const entry of entries) {
      const target = parseProxyUrl(entry);
      if (target === undefined) {
        if (!this.#requireProxy) {
          routes.push({ direct: true, label: "direct" });
        }
      } else {
        routes.push(target);
      }
    }
    this.#staticRoutes = routes;
  }

  get size(): number {
    const staticProxies = this.#staticRoutes.filter(
      (route) => !("direct" in route),
    ).length;
    return staticProxies + this.#dynamicTargets.length;
  }

  allowsDirect(): boolean {
    if (this.#requireProxy) {
      return false;
    }
    const routes = this.#routes();
    return (
      routes.length === 0 || routes.some((route) => "direct" in route)
    );
  }

  unavailableReason(): string | undefined {
    if (this.#requireProxy && this.size === 0) {
      return "no working proxy available for upstream egress";
    }
    return undefined;
  }

  setDynamicTargets(targets: readonly ProxyTarget[]): void {
    this.#dynamicTargets = [...targets];
    this.#cursor = 0;
    const liveLabels = new Set(
      this.#routes()
        .filter((route) => !("direct" in route))
        .map((route) => route.label),
    );
    const now = Date.now();
    for (const [label, until] of this.#routeCooldowns) {
      if (!liveLabels.has(label) || until <= now) {
        this.#routeCooldowns.delete(label);
      }
    }
  }

  // markQuotaBurned cools a single proxy route after its egress IP hits a
  // quota wall. Direct routes have no proxy-specific egress identity to cool.
  markQuotaBurned(
    route: ProxyRoute,
    cooldownMs: number,
    nowMs: number = Date.now(),
  ): void {
    if ("direct" in route) {
      return;
    }
    if (!Number.isFinite(cooldownMs) || cooldownMs <= 0) {
      return;
    }
    this.#routeCooldowns.set(route.label, nowMs + Math.round(cooldownMs));
  }

  #routeCooling(route: ProxyRoute, nowMs: number): boolean {
    if ("direct" in route) {
      return false;
    }
    const until = this.#routeCooldowns.get(route.label);
    return until !== undefined && until > nowMs;
  }

  // usableCount counts proxy routes that are not currently quota-cooling.
  usableCount(nowMs: number = Date.now()): number {
    return this.#routes().filter(
      (route) => !("direct" in route) && !this.#routeCooling(route, nowMs),
    ).length;
  }

  // earliestCooldownRemainingMs is zero while any route is usable. Only when
  // every proxy route is cooling does it report the shortest wait to recovery.
  earliestCooldownRemainingMs(nowMs: number = Date.now()): number {
    const proxyRoutes = this.#routes().filter(
      (route): route is ProxyTarget => !("direct" in route),
    );
    if (proxyRoutes.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const route of proxyRoutes) {
      const until = this.#routeCooldowns.get(route.label);
      if (until === undefined || until <= nowMs) {
        return 0;
      }
      earliest = Math.min(earliest, until - nowMs);
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }

  next(nowMs: number = Date.now()): ProxyRoute | undefined {
    const routes = this.#routes();
    if (routes.length === 0) {
      return undefined;
    }
    const usable = routes.filter((route) => !this.#routeCooling(route, nowMs));
    if (usable.length > 0) {
      const route = usable[this.#cursor % usable.length]!;
      this.#cursor = (this.#cursor + 1) % usable.length;
      return route;
    }
    // Every proxy is quota-cooling: return the one closest to recovery so a
    // caller that insists on an attempt does not loop through burned routes.
    let earliestRoute: ProxyRoute | undefined;
    let earliestUntil = Infinity;
    for (const route of routes) {
      if ("direct" in route) {
        continue;
      }
      const until = this.#routeCooldowns.get(route.label) ?? 0;
      if (until < earliestUntil) {
        earliestUntil = until;
        earliestRoute = route;
      }
    }
    return earliestRoute ?? routes[0];
  }

  #routes(): ProxyRoute[] {
    return [...this.#staticRoutes, ...this.#dynamicTargets];
  }
}

export function isDirectRoute(route: ProxyRoute): route is DirectRoute {
  return "direct" in route;
}
