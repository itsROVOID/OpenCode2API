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
  }

  next(): ProxyRoute | undefined {
    const routes = this.#routes();
    if (routes.length === 0) {
      return undefined;
    }
    const route = routes[this.#cursor % routes.length]!;
    this.#cursor = (this.#cursor + 1) % routes.length;
    return route;
  }

  #routes(): ProxyRoute[] {
    return [...this.#staticRoutes, ...this.#dynamicTargets];
  }
}

export function isDirectRoute(route: ProxyRoute): route is DirectRoute {
  return "direct" in route;
}
