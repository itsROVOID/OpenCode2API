import { runStartCommand, type StartOptions } from "./commands/start.js";
import { runRelayCommand, type RelayCommandOptions } from "./commands/relay.js";
import { APP_VERSION } from "../config/version.js";

const VERSION = APP_VERSION;

function printHelp(): void {
  console.log(`
OpenCode2API-Proxy v${VERSION}
OpenCode Zen and Go to an OpenAI-compatible API proxy

Usage:
  opencode2api-proxy <command> [options]

Commands:
  start               Start the local API daemon and control WebUI (default)
  relay               Start the standalone TLS relay for Cloudflare Workers
  both                Start the API daemon and relay together on one port
  version             Display version information

Options:
  -p, --port <number>     Override the API server / relay port
  -h, --host <host>       Override the API server / relay host
  -k, --key <string>      Set the Bearer API key clients authenticate with
  -c, --config <path>     Path to the config file (default: ./config.json)
      --token <string>    Relay auth token (relay/both; default RELAY_AUTH_TOKEN)
      --with-relay        Mount the relay at /relay/* on the start command port
      --no-webui          Disable the control WebUI
  -v, --version           Display version information
      --help              Display this help message

Examples:
  opencode2api-proxy start --port 8080 --key sk-my-secret-key
  opencode2api-proxy start --config ./config.json
  opencode2api-proxy relay --port 8090 --token relay-secret
  opencode2api-proxy both --port 8080 --token relay-secret
`);
}

// CliOptions are the options the command line accepts.
export interface CliOptions extends StartOptions {
  token?: string;
  withRelay?: boolean;
  version?: boolean;
  help?: boolean;
}

// parseArgs reads the command line.
export function parseArgs(args: string[]): {
  command: string;
  options: CliOptions;
  extraArgs: string[];
} {
  let command = "start";
  const options: CliOptions = {};
  const extraArgs: string[] = [];
  const knownCommands = new Set(["start", "relay", "both", "version"]);
  let index = 0;
  if (args[0] !== undefined && knownCommands.has(args[0])) {
    command = args[0];
    index = 1;
  }
  while (index < args.length) {
    const arg = args[index];
    if (arg === undefined) {
      index += 1;
      continue;
    }
    if (arg === "-p" || arg === "--port") {
      options.port = Number(args[(index += 1)] ?? "8080");
    } else if (arg === "-h" || arg === "--host") {
      const host = args[index + 1];
      if (host !== undefined) {
        options.host = host;
      }
      index += 1;
    } else if (arg === "-k" || arg === "--key") {
      const key = args[index + 1];
      if (key !== undefined) {
        options.key = key;
      }
      index += 1;
    } else if (arg === "-c" || arg === "--config") {
      const config = args[index + 1];
      if (config !== undefined) {
        options.config = config;
      }
      index += 1;
    } else if (arg === "--no-webui") {
      options.webui = false;
    } else if (arg === "--with-relay") {
      options.withRelay = true;
    } else if (arg === "--token") {
      const token = args[index + 1];
      if (token !== undefined) {
        options.token = token;
      }
      index += 1;
    } else if (arg === "-v" || arg === "--version") {
      options.version = true;
    } else if (arg === "--help") {
      options.help = true;
    } else {
      extraArgs.push(arg);
    }
    index += 1;
  }
  return { command, options, extraArgs };
}

async function main(): Promise<void> {
  const { command, options } = parseArgs(process.argv.slice(2));
  if (options.version === true || command === "version") {
    console.log(`opencode2api-proxy v${VERSION}`);
    return;
  }
  if (options.help === true) {
    printHelp();
    return;
  }
  if (command === "relay") {
    const token = options.token ?? options.key;
    const relayOptions: RelayCommandOptions = {
      ...(options.host !== undefined ? { host: options.host } : {}),
      ...(options.port !== undefined ? { port: options.port } : {}),
      ...(token !== undefined ? { token } : {}),
    };
    await runRelayCommand(relayOptions);
    return;
  }
  if (command === "both") {
    const token = options.token ?? options.key;
    await runStartCommand(
      {
        ...(options.port !== undefined ? { port: options.port } : {}),
        ...(options.host !== undefined ? { host: options.host } : {}),
        ...(options.key !== undefined ? { key: options.key } : {}),
        ...(options.config !== undefined ? { config: options.config } : {}),
        ...(options.webui !== undefined ? { webui: options.webui } : {}),
      },
      {
        mountRelay: true,
        ...(token !== undefined ? { relayToken: token } : {}),
      },
    );
    return;
  }
  await runStartCommand(options, { mountRelay: options.withRelay === true });
}

main().catch((error) => {
  console.error("[OpenCode2API] Fatal error:", error);
  process.exit(1);
});
