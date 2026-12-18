import type { MetricsState } from "../telemetry/metrics.js";
import {
  exportWorkerLogsState,
  restoreWorkerLogsState,
  type WorkerLogEntry,
} from "./admin-logs.js";
import { getWorkerMetrics } from "./admin.js";

export interface WorkerKVNamespace {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface WorkerStateEnv {
  STATE_KV?: WorkerKVNamespace;
  OPENCODE_STATE?: WorkerKVNamespace;
}

export interface WorkerAuthState {
  username: string;
  passHash: string;
  credVersion: string;
  sessionSecret: string;
}

export interface WorkerPersistedState {
  version: 1;
  saved_at: string;
  metrics: MetricsState;
  logs: { next: number; buffer: WorkerLogEntry[] };
}

const KV_STATE_KEY = "opencode2api:state:v1";
const KV_AUTH_KEY = "opencode2api:auth:v1";
const CACHE_STATE_URL = "https://opencode2api.internal/__state/v1.json";

let isolateLoaded = false;
let lastSyncAt = 0;
let loadingPromise: Promise<void> | undefined;
let savingPromise: Promise<void> | undefined;
let pendingSave = false;

export function resetWorkerStateCache(): void {
  isolateLoaded = false;
  lastSyncAt = 0;
  loadingPromise = undefined;
  savingPromise = undefined;
  pendingSave = false;
}

function getKV(env?: WorkerStateEnv): WorkerKVNamespace | undefined {
  return env?.STATE_KV ?? env?.OPENCODE_STATE;
}

// loadWorkerAuth loads persisted setup credentials from KV if present.
export async function loadWorkerAuth(
  env?: WorkerStateEnv,
): Promise<WorkerAuthState | null> {
  const kv = getKV(env);
  if (!kv) return null;
  try {
    const raw = (await kv.get(KV_AUTH_KEY, "json")) as Partial<WorkerAuthState> | null;
    if (
      raw &&
      typeof raw.username === "string" &&
      typeof raw.passHash === "string" &&
      typeof raw.sessionSecret === "string"
    ) {
      return {
        username: raw.username,
        passHash: raw.passHash,
        credVersion: typeof raw.credVersion === "string" ? raw.credVersion : "v1",
        sessionSecret: raw.sessionSecret,
      };
    }
  } catch {
    // Ignore transient KV read errors.
  }
  return null;
}

// saveWorkerAuth persists setup credentials to KV.
export async function saveWorkerAuth(
  env: WorkerStateEnv | undefined,
  auth: WorkerAuthState,
): Promise<void> {
  const kv = getKV(env);
  if (!kv) return;
  try {
    await kv.put(KV_AUTH_KEY, JSON.stringify(auth));
  } catch {
    // Ignore transient KV write errors.
  }
}

function getDefaultCache(): Cache | undefined {
  const cachesObj = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  return cachesObj?.default;
}

function applyPersistedState(parsed: Partial<WorkerPersistedState> | null | undefined): void {
  if (!parsed || typeof parsed !== "object") {
    return;
  }
  if (parsed.metrics && typeof parsed.metrics === "object") {
    getWorkerMetrics().restoreState(parsed.metrics);
  }
  if (parsed.logs && typeof parsed.logs === "object") {
    restoreWorkerLogsState(parsed.logs);
  }
}

// ensureWorkerStateLoaded hydrates worker metrics and logs from KV or Cache API.
export async function ensureWorkerStateLoaded(
  env?: WorkerStateEnv,
  forceRefresh = false,
): Promise<void> {
  const kv = getKV(env);
  const now = Date.now();
  if (isolateLoaded && (!forceRefresh || !kv || now - lastSyncAt < 2000)) {
    return;
  }
  if (loadingPromise) {
    await loadingPromise;
    return;
  }
  loadingPromise = (async () => {
    try {
      let loaded: Partial<WorkerPersistedState> | null = null;
      if (kv) {
        try {
          loaded = (await kv.get(KV_STATE_KEY, "json")) as Partial<WorkerPersistedState> | null;
        } catch {
          loaded = null;
        }
      } else {
        const cache = getDefaultCache();
        if (cache) {
          try {
            const match = await cache.match(CACHE_STATE_URL);
            if (match) {
              loaded = (await match.json()) as Partial<WorkerPersistedState>;
            }
          } catch {
            loaded = null;
          }
        }
      }
      if (loaded) {
        const currentTotal = getWorkerMetrics().snapshot().lifetime.total;
        const loadedTotal =
          typeof loaded.metrics?.total === "number" ? loaded.metrics.total : 0;
        if (!isolateLoaded || loadedTotal >= currentTotal) {
          applyPersistedState(loaded);
        }
      }
      isolateLoaded = true;
      lastSyncAt = Date.now();
    } finally {
      loadingPromise = undefined;
    }
  })();
  await loadingPromise;
}

// saveWorkerState persists worker metrics and logs to KV and/or Cache API.
export async function saveWorkerState(env?: WorkerStateEnv): Promise<void> {
  if (savingPromise) {
    pendingSave = true;
    await savingPromise;
    if (!pendingSave) {
      return;
    }
  }
  savingPromise = (async () => {
    do {
      pendingSave = false;
      const state: WorkerPersistedState = {
        version: 1,
        saved_at: new Date().toISOString(),
        metrics: getWorkerMetrics().exportState(),
        logs: exportWorkerLogsState(),
      };
      const serialized = JSON.stringify(state);

      const kv = getKV(env);
      if (kv) {
        try {
          await kv.put(KV_STATE_KEY, serialized);
        } catch {
          // Ignore transient KV write failures.
        }
      }

      const cache = getDefaultCache();
      if (cache) {
        try {
          await cache.put(
            CACHE_STATE_URL,
            new Response(serialized, {
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "max-age=2592000",
              },
            }),
          );
        } catch {
          // Ignore cache write failures in non-CF environments.
        }
      }
      lastSyncAt = Date.now();
    } while (pendingSave);
  })();
  try {
    await savingPromise;
  } finally {
    savingPromise = undefined;
  }
}

// scheduleWorkerStateSave flushes state via ctx.waitUntil when available.
export function scheduleWorkerStateSave(
  env?: WorkerStateEnv,
  ctx?: WorkerExecutionContext,
): void {
  const task = saveWorkerState(env).catch(() => undefined);
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(task);
  }
}
