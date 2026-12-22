import { createRelayServer, relayConfigFromEnv } from "../../relay/server.js";

// RelayCommandOptions are the options the relay command accepts.
export interface RelayCommandOptions {
  host?: string;
  port?: number;
  token?: string;
}

// runRelayCommand starts the standalone TLS relay that the Cloudflare Worker
// forwards OpenCode free-lane requests to.
export async function runRelayCommand(options: RelayCommandOptions): Promise<void> {
  const config = relayConfigFromEnv();
  if (options.host !== undefined && options.host !== "") {
    config.host = options.host;
  }
  if (options.port !== undefined && Number.isFinite(options.port)) {
    config.port = options.port;
  }
  if (options.token !== undefined && options.token !== "") {
    config.token = options.token;
  }
  const server = createRelayServer(config);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.port, config.host, () => resolve());
  });
  console.log(
    `[OpenCode2API] Relay listening on http://${config.host}:${config.port} ` +
      `(concurrency=${config.maxConcurrency}, queue=${config.maxQueue}, ` +
      `auth=${config.token === "" ? "none" : "token"})`,
  );
  const shutdown = (): void => {
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
