import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import type { Config } from "../../types/config.js";
import { loadConfig } from "../../config/loader.js";
import { configFromEnv, applyPlatformEnv } from "../../config/platform.js";
import { createRelayHandler, relayConfigFromEnv } from "../../relay/server.js";
import {
  ConfigStore,
  configSidecarPath,
  resolveConfigPath,
} from "../../config/store.js";
import { Gateway } from "../../server/gateway.js";
import { RequestDispatcher, startServer } from "../../server/dispatcher.js";
import { registerRoutes } from "../../server/routes.js";
import { startWebUIServer, WebUIServer } from "../../server/admin/server.js";
import { SessionStore } from "../../server/admin/session.js";
import { ServerStateManager } from "../../server/state-store.js";
import { CatalogRefresher } from "../../proxy/catalog-refresh.js";

// StartOptions are the options the start command accepts.
export interface StartOptions {
  port?: number;
  host?: string;
  key?: string;
  config?: string;
  webui?: boolean;
}

export interface StartRuntimeOptions {
  mountRelay?: boolean;
  relayToken?: string;
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

// runStartCommand starts the local daemon: the API server and, when the
// WebUI is enabled, the control WebUI server. With runtime.mountRelay it also
// serves the TLS relay at /relay/* on the same port.
export async function runStartCommand(
  options: StartOptions,
  runtime: StartRuntimeOptions = {},
): Promise<void> {
  const configPath = resolveConfigPath(options.config);
  const fileConfig = (await fileExists(configPath))
    ? await loadConfig(configPath)
    : configFromEnv();
  const config = applyPlatformEnv(fileConfig);
  const applied = applyOverrides(config, options);
  const store = new ConfigStore(applied, configPath);
  void store;
  const gateway = new Gateway(applied);

  const statePath = configSidecarPath(configPath, ".state.json");
  const sessions = new SessionStore();
  const stateManager = new ServerStateManager(statePath, {
    sessions,
    metrics: gateway.metrics,
    logs: gateway.logs,
  });
  await stateManager.load();
  stateManager.startPeriodicSave(5000);

  const dispatcher = new RequestDispatcher(() => gateway.serverKeys());
  registerRoutes(dispatcher, gateway);
  const relayFlag = (process.env["ENABLE_RELAY"] ?? process.env["OPENCODE2API_RELAY"] ?? "")
    .trim()
    .toLowerCase();
  const relayEnabled =
    runtime.mountRelay === true || ["1", "true", "yes", "on"].includes(relayFlag);
  const relayHandler = relayEnabled
    ? createRelayHandler(relayConfigFromEnv(process.env, runtime.relayToken))
    : undefined;
  const refresher = new CatalogRefresher(gateway, applied);
  const webuiSharedFlag = (process.env["WEBUI_SHARED_PORT"] ?? "").trim().toLowerCase();
  const webuiShared =
    applied.webui.enabled && ["1", "true", "yes", "on"].includes(webuiSharedFlag);
  const webuiPath = (applied.webui.path ?? "/").trim() || "/";
  if (webuiShared && webuiPath === "/") {
    throw new Error(
      "WEBUI_SHARED_PORT requires WEBUI_PATH to be a non-root path such as /admin",
    );
  }
  const webuiOptions = {
    sessions,
    stateManager,
    configStore: store,
    refresher,
  };
  const sharedWebui = webuiShared
    ? new WebUIServer(gateway, applied, webuiOptions)
    : undefined;
  const listen = hostPort(applied.listen, options);
  const server = await startServer(
    dispatcher,
    listen,
    {
      ...(relayHandler !== undefined ? { relay: relayHandler } : {}),
      ...(sharedWebui !== undefined
        ? {
            webui: {
              path: webuiPath,
              handle: (request, response) => sharedWebui.handle(request, response),
            },
          }
        : {}),
    },
  );
  const webuiBase = webuiPath === "/" ? "" : `/${webuiPath.replace(/^\/+|\/+$/g, "")}`;
  console.log(
    `[OpenCode2API] API server listening on ${listen} (models: ${gateway.catalog.list().length})` +
      (relayHandler !== undefined ? " [relay mounted at /relay/opencode]" : "") +
      (sharedWebui !== undefined ? ` [webui mounted at ${webuiBase || "/"}]` : ""),
  );

  await refresher.start();
  void gateway.startBackgroundTasks();

  let webuiServer: Awaited<ReturnType<typeof startWebUIServer>> | undefined;
  if (applied.webui.enabled && sharedWebui === undefined) {
    webuiServer = await startWebUIServer(gateway, applied.webui.listen, webuiOptions);
    console.log(`[OpenCode2API] Control WebUI listening on ${applied.webui.listen}`);
  } else if (sharedWebui !== undefined) {
    console.log(
      `[OpenCode2API] Control WebUI mounted on ${listen}${webuiBase || "/"}`,
    );
  }

  const shutdown = (): void => {
    console.log("[OpenCode2API] Shutting down...");
    stateManager.stop();
    void stateManager.saveNow().finally(() => {
      gateway.stopBackgroundTasks();
      refresher.stop();
      relayHandler?.close();
      server.close();
      webuiServer?.close();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

// applyOverrides applies the command line overrides to a configuration.
export function applyOverrides(config: Config, options: StartOptions): Config {
  const result = { ...config };
  if (options.key !== undefined && options.key !== "") {
    result.server_keys = [options.key];
  }
  if (options.host !== undefined || options.port !== undefined) {
    const host = options.host ?? hostOf(result.listen);
    const port = options.port ?? portOf(result.listen);
    result.listen = `${host}:${port}`;
  }
  if (options.webui === false) {
    result.webui = { ...result.webui, enabled: false };
  }
  return result;
}

// hostOf reads the host of a listen address.
export function hostOf(listen: string): string {
  const index = listen.lastIndexOf(":");
  return index === -1 ? "127.0.0.1" : listen.slice(0, index);
}

// portOf reads the port of a listen address.
export function portOf(listen: string): number {
  const index = listen.lastIndexOf(":");
  if (index === -1) {
    return 8080;
  }
  const port = Number(listen.slice(index + 1));
  return Number.isFinite(port) ? port : 8080;
}

// hostPort builds the listen address of the API server.
export function hostPort(listen: string, options: StartOptions): string {
  const host = options.host ?? hostOf(listen);
  const port = options.port ?? portOf(listen);
  return `${host}:${port}`;
}

// readConfigFile reads a configuration file, returning undefined when it does
// not exist.
export async function readConfigFile(path: string): Promise<Config | undefined> {
  try {
    const text = await readFile(resolve(path), "utf8");
    const { parseConfig } = await import("../../config/loader.js");
    return parseConfig(text, path);
  } catch {
    return undefined;
  }
}
