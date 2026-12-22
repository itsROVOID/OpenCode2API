import { sha256Hex } from "../protocol/sha256.js";

export const DEFAULT_COOLDOWN_MS = 15_000;
export const MAX_COOLDOWN_MS = 300_000;
export const MAX_EXPLICIT_DELAY_MS = 3_600_000;
export const MAX_BOUNDED_WAIT_MS = 8_000;
const BREAKER_MAX_ENTRIES = 256;

interface BreakerEntry {
  failures: number;
  cooldownUntil: number;
  lastFailure?: { status: number; body: string } | undefined;
}

export interface BreakerFailureSnapshot {
  readonly status: number;
  readonly body: string;
}

const MAX_REPLAY_BODY_CHARS = 4096;

// parseDurationMs parses Go/OpenAI-style reset durations (e.g. "1m30s", "500ms", "2s", "45").
function parseDurationMs(raw: string, nowMs: number): number {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.length > 128) {
    return 0;
  }
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    if (numeric >= 1e12) {
      return Math.max(0, Math.round(numeric - nowMs));
    }
    if (numeric >= 1e9) {
      return Math.max(0, Math.round(numeric * 1000 - nowMs));
    }
    return Math.round(numeric * 1000);
  }
  let totalMs = 0;
  let matched = false;
  const pattern = /(?<!\d|\.)(\d+(?:\.\d+)?)(ms|s|m|h)/gi;
  for (const match of trimmed.matchAll(pattern)) {
    const amount = Number(match[1]);
    const unit = (match[2] ?? "").toLowerCase();
    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }
    matched = true;
    if (unit === "ms") totalMs += amount;
    else if (unit === "s") totalMs += amount * 1000;
    else if (unit === "m") totalMs += amount * 60_000;
    else if (unit === "h") totalMs += amount * 3_600_000;
  }
  if (matched) {
    return Math.round(totalMs);
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return 0;
}

// parseRateLimitDelayMs extracts the longest valid rate-limit reset delay from
// standard/vendor headers and JSON error bodies, capped at MAX_EXPLICIT_DELAY_MS.
export function parseRateLimitDelayMs(
  headers?: Headers,
  bodyText = "",
  nowMs: number = Date.now(),
): number {
  let maxDelay = 0;
  const record = (ms: number): void => {
    if (Number.isFinite(ms) && ms > maxDelay) {
      maxDelay = ms;
    }
  };

  if (headers !== undefined) {
    const retryAfterMs = Number((headers.get("retry-after-ms") ?? "").trim());
    if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
      record(Math.round(retryAfterMs));
    }
    const retryAfter = headers.get("retry-after");
    if (retryAfter !== null) {
      record(parseDurationMs(retryAfter, nowMs));
    }
    for (const headerName of [
      "x-ratelimit-reset",
      "x-ratelimit-reset-requests",
      "x-ratelimit-reset-tokens",
    ]) {
      const value = headers.get(headerName);
      if (value !== null) {
        record(parseDurationMs(value, nowMs));
      }
    }
  }

  if (bodyText !== "") {
    const match = /"retryAfterMs"\s*:\s*(\d+)/.exec(bodyText);
    if (match !== null) {
      const bodyMs = Number(match[1]);
      if (Number.isFinite(bodyMs) && bodyMs > 0) {
        record(bodyMs);
      }
    }
  }

  return Math.min(maxDelay, MAX_EXPLICIT_DELAY_MS);
}

// shouldProactivelyCooldown reports whether response headers indicate the
// current lane/key has exhausted its remaining quota window.
export function shouldProactivelyCooldown(headers?: Headers): boolean {
  if (headers === undefined) {
    return false;
  }
  for (const name of [
    "x-ratelimit-remaining",
    "x-ratelimit-remaining-requests",
  ]) {
    const raw = headers.get(name);
    if (raw !== null && raw.trim() === "0") {
      return true;
    }
  }
  return false;
}

// computeJitteredWaitMs returns a bounded jittered wait duration when a short
// cooldown is worth waiting out, or 0 when the delay exceeds maxWaitMs.
export function computeJitteredWaitMs(
  delayMs: number,
  maxWaitMs: number = MAX_BOUNDED_WAIT_MS,
): number {
  if (!Number.isFinite(delayMs) || delayMs <= 0 || delayMs > maxWaitMs) {
    return 0;
  }
  return Math.min(Math.round(delayMs + Math.random() * 250), maxWaitMs);
}

// CandidateCircuitBreaker tracks per-candidate cooldowns and failure counts,
// ordering healthy candidates first and allowing half-open recovery on expiry.
export class CandidateCircuitBreaker {
  private readonly entries = new Map<string, BreakerEntry>();

  private keyOf(id: string): string {
    return id.length <= 160 ? id : `sha256:${sha256Hex(id)}`;
  }

  isCooling(id: string, nowMs: number = Date.now()): boolean {
    const entry = this.entries.get(this.keyOf(id));
    return entry !== undefined && entry.cooldownUntil > nowMs;
  }

  remainingMs(id: string, nowMs: number = Date.now()): number {
    const entry = this.entries.get(this.keyOf(id));
    if (entry === undefined) {
      return 0;
    }
    return Math.max(0, entry.cooldownUntil - nowMs);
  }

  failureSnapshot(id: string): BreakerFailureSnapshot | undefined {
    return this.entries.get(this.keyOf(id))?.lastFailure;
  }

  recordSuccess(id: string, headers?: Headers, nowMs: number = Date.now()): void {
    const key = this.keyOf(id);
    if (shouldProactivelyCooldown(headers)) {
      const delay = parseRateLimitDelayMs(headers, "", nowMs) || DEFAULT_COOLDOWN_MS;
      this.setEntry(key, { failures: 0, cooldownUntil: nowMs + delay });
      return;
    }
    this.entries.delete(key);
  }

  recordFailure(
    id: string,
    status: number,
    headers?: Headers,
    bodyText = "",
    nowMs: number = Date.now(),
  ): number {
    const key = this.keyOf(id);
    const prev = this.entries.get(key);
    const failures = (prev?.failures ?? 0) + 1;
    const expDelay = Math.min(
      DEFAULT_COOLDOWN_MS * 2 ** Math.min(failures - 1, 4),
      MAX_COOLDOWN_MS,
    );
    const explicitDelay = parseRateLimitDelayMs(headers, bodyText, nowMs);
    // Cap cached cooldowns so a long upstream reset window (e.g. a daily free
    // quota) still probes again within minutes instead of fast-failing for an
    // hour after the upstream quota has already recovered.
    const delay = Math.min(Math.max(expDelay, explicitDelay), MAX_COOLDOWN_MS);
    const body =
      bodyText.length > MAX_REPLAY_BODY_CHARS
        ? bodyText.slice(0, MAX_REPLAY_BODY_CHARS)
        : bodyText;
    this.setEntry(key, {
      failures,
      cooldownUntil: nowMs + delay,
      lastFailure: { status, body },
    });
    return delay;
  }

  order<T>(
    items: readonly T[],
    idOf: (item: T) => string,
    nowMs: number = Date.now(),
  ): T[] {
    const ready: T[] = [];
    const cooling: Array<{ item: T; until: number }> = [];
    for (const item of items) {
      const entry = this.entries.get(this.keyOf(idOf(item)));
      if (entry === undefined || entry.cooldownUntil <= nowMs) {
        ready.push(item);
      } else {
        cooling.push({ item, until: entry.cooldownUntil });
      }
    }
    cooling.sort((a, b) => a.until - b.until);
    return [...ready, ...cooling.map((c) => c.item)];
  }

  earliestCooldownMs<T>(
    items: readonly T[],
    idOf: (item: T) => string,
    nowMs: number = Date.now(),
  ): number {
    if (items.length === 0) {
      return 0;
    }
    let earliest = Infinity;
    for (const item of items) {
      const rem = this.remainingMs(idOf(item), nowMs);
      if (rem === 0) {
        return 0;
      }
      if (rem < earliest) {
        earliest = rem;
      }
    }
    return Number.isFinite(earliest) ? earliest : 0;
  }

  clear(): void {
    this.entries.clear();
  }

  private setEntry(id: string, entry: BreakerEntry): void {
    if (this.entries.has(id)) {
      this.entries.delete(id);
    } else if (this.entries.size >= BREAKER_MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) {
        this.entries.delete(oldest);
      }
    }
    this.entries.set(id, entry);
  }
}

const EMPTY_ASYNC_STREAM: AsyncIterable<Uint8Array> = {
  async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
    // empty
  },
};

// peekErrorBody reads up to maxBytes from a non-2xx stream for quota
// inspection without cancelling the underlying stream, replaying all chunks.
export async function peekErrorBody(
  stream: AsyncIterable<Uint8Array> | null | undefined,
  maxBytes = 4096,
): Promise<{ text: string; stream: AsyncIterable<Uint8Array> }> {
  if (stream == null) {
    return { text: "", stream: EMPTY_ASYNC_STREAM };
  }
  const iterator = stream[Symbol.asyncIterator]();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let done = false;
  while (total < maxBytes) {
    const next = await iterator.next();
    if (next.done) {
      done = true;
      break;
    }
    chunks.push(next.value);
    total += next.value.byteLength;
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    text: new TextDecoder().decode(combined),
    stream: {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        for (const chunk of chunks) yield chunk;
        while (!done) {
          const next = await iterator.next();
          if (next.done) break;
          yield next.value;
        }
      },
    },
  };
}
