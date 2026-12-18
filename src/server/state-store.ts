import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { SessionStore } from "./admin/session.js";
import type { Metrics, MetricsState } from "../telemetry/metrics.js";
import type { LogBroker, LogEvent } from "../telemetry/log-broker.js";
import type { AdminSession } from "./admin/session.js";

// PersistedServerState is the JSON document format stored on disk.
export interface PersistedServerState {
  version: 1;
  saved_at: string;
  sessions?: Record<string, AdminSession>;
  metrics?: MetricsState;
  logs?: { next: number; buffer: LogEvent[] };
}

// ManagedComponents are the subsystems whose state is persisted.
export interface ManagedComponents {
  sessions?: SessionStore;
  metrics?: Metrics;
  logs?: LogBroker;
}

// ServerStateManager coordinates persistent state for WebUI sessions,
// telemetry metrics and recent logs across server restarts.
export class ServerStateManager {
  private readonly path: string;
  private readonly components: ManagedComponents;
  private timer: NodeJS.Timeout | undefined;
  private dirty = false;
  private savingPromise: Promise<void> | undefined;

  constructor(path: string, components: ManagedComponents = {}) {
    this.path = path;
    this.components = components;
    this.components.metrics?.onChange(() => this.markDirty());
    this.components.logs?.onChange(() => this.markDirty());
    this.components.sessions?.onChange(() => this.markDirty());
  }

  // load reads the state file if it exists and hydrates the components.
  async load(): Promise<boolean> {
    try {
      const raw = await readFile(this.path, "utf8");
      const parsed = JSON.parse(raw) as PersistedServerState;
      if (!parsed || typeof parsed !== "object") {
        return false;
      }
      if (parsed.sessions && this.components.sessions) {
        this.components.sessions.restoreState(parsed.sessions);
      }
      if (parsed.metrics && this.components.metrics) {
        this.components.metrics.restoreState(parsed.metrics);
      }
      if (parsed.logs && this.components.logs) {
        this.components.logs.restoreState(parsed.logs);
      }
      return true;
    } catch {
      // File does not exist or cannot be parsed; start fresh.
      return false;
    }
  }

  // saveNow exports all state and atomically writes it to disk.
  async saveNow(): Promise<void> {
    if (this.savingPromise !== undefined) {
      this.dirty = true;
      await this.savingPromise;
      if (!this.dirty) {
        return;
      }
    }
    this.savingPromise = this.flushLoop();
    try {
      await this.savingPromise;
    } finally {
      this.savingPromise = undefined;
    }
  }

  private async flushLoop(): Promise<void> {
    do {
      this.dirty = false;
      const state: PersistedServerState = {
        version: 1,
        saved_at: new Date().toISOString(),
      };
      if (this.components.sessions) {
        state.sessions = this.components.sessions.exportState();
      }
      if (this.components.metrics) {
        state.metrics = this.components.metrics.exportState();
      }
      if (this.components.logs) {
        state.logs = this.components.logs.exportState();
      }

      const serialized = `${JSON.stringify(state, null, 2)}\n`;
      const tempPath = `${this.path}.tmp`;
      const backupPath = `${this.path}.bak`;

      await mkdir(dirname(this.path), { recursive: true });
      try {
        await copyFile(this.path, backupPath);
      } catch {
        // No previous state to backup.
      }
      await writeFile(tempPath, serialized, { encoding: "utf8", mode: 0o600 });
      await rename(tempPath, this.path);
    } while (this.dirty);
  }

  // markDirty marks that state has changed and needs saving.
  markDirty(): void {
    this.dirty = true;
  }

  // isDirty reports whether unsaved changes exist.
  isDirty(): boolean {
    return this.dirty;
  }

  // startPeriodicSave runs a periodic background flush.
  startPeriodicSave(intervalMs = 5000): void {
    this.stop();
    const interval = Math.max(1000, intervalMs);
    this.timer = setInterval(() => {
      if (this.dirty) {
        void this.saveNow().catch(() => undefined);
      }
    }, interval);
    this.timer.unref();
  }

  // stop clears the periodic timer and flushes pending state.
  stop(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
}
