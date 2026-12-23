import { parseProxyUrl, type ProxyTarget } from "./proxy-pool.js";
import { sendHttpsWithOpenCodeCiphers } from "./node-https.js";

export const DEFAULT_FREE_PROXY_PROBE_URL = "https://opencode.ai/";

export type FreeProxyProbe = (
  target: ProxyTarget,
  signal: AbortSignal,
) => Promise<void>;

export interface FreeProxyTesterOptions {
  probe?: FreeProxyProbe;
  timeoutMs: number;
  concurrency: number;
  maxActive: number;
}

export interface FreeProxyTestResult {
  working: ProxyTarget[];
  tested: number;
  failed: number;
}

// defaultProbe performs a full tunnel, TLS handshake (with the OpenCode cipher
// list) and HTTP request through the candidate. Any HTTP response proves the
// egress path works; the response body is discarded immediately.
async function defaultProbe(
  target: ProxyTarget,
  signal: AbortSignal,
): Promise<void> {
  const response = await sendHttpsWithOpenCodeCiphers(
    DEFAULT_FREE_PROXY_PROBE_URL,
    new Headers({ accept: "*/*" }),
    "",
    signal,
    "",
    undefined,
    target,
  );
  const stream = response.stream as AsyncIterable<Uint8Array> & {
    destroy?: () => void;
  };
  stream.destroy?.();
}

function probeOnce(
  probe: FreeProxyProbe,
  target: ProxyTarget,
  timeoutMs: number,
): Promise<void> {
  const controller = new AbortController();
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown): void => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      if (error === undefined) {
        resolve();
      } else {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    const timer = setTimeout(() => {
      controller.abort();
      finish(new Error("proxy test timed out"));
    }, timeoutMs);
    Promise.resolve()
      .then(() => probe(target, controller.signal))
      .then(
        () => finish(),
        (error: unknown) => finish(error),
      );
  });
}

// testFreeProxyCandidates probes parsed candidates with bounded concurrency and
// a per-candidate timeout, stopping once maxActive working proxies are found.
// Invalid or duplicate candidates are skipped silently.
export async function testFreeProxyCandidates(
  candidates: readonly string[],
  options: FreeProxyTesterOptions,
): Promise<FreeProxyTestResult> {
  const probe = options.probe ?? defaultProbe;
  const timeoutMs = Math.max(1, Math.floor(options.timeoutMs));
  const concurrency = Math.max(1, Math.floor(options.concurrency));
  const maxActive = Math.max(1, Math.floor(options.maxActive));

  const targets: ProxyTarget[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    let target: ProxyTarget | undefined;
    try {
      target = parseProxyUrl(candidate);
    } catch {
      continue;
    }
    if (target === undefined) {
      continue;
    }
    const key = `${target.scheme}://${target.hostname}:${target.port}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    targets.push(target);
  }

  let cursor = 0;
  const working: ProxyTarget[] = [];
  let tested = 0;
  let failed = 0;

  const worker = async (): Promise<void> => {
    for (;;) {
      if (working.length >= maxActive || cursor >= targets.length) {
        return;
      }
      const target = targets[cursor]!;
      cursor += 1;
      tested += 1;
      try {
        await probeOnce(probe, target, timeoutMs);
        if (working.length < maxActive) {
          working.push(target);
        }
      } catch {
        failed += 1;
      }
    }
  };

  const workers = Math.min(concurrency, targets.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return { working: working.slice(0, maxActive), tested, failed };
}
