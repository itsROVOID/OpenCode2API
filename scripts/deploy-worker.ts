import fs from "node:fs";
import path from "node:path";
import { verifyCloudflareToken, uploadWorkerScript } from "../src/worker/cf-api.js";

interface DeployArgs {
  token: string;
  name: string;
  accountId?: string | undefined;
  file: string;
}

function parseArgs(argv: string[]): DeployArgs {
  let token =
    process.env["CLOUDFLARE_API_TOKEN"] ??
    process.env["CF_API_TOKEN"] ??
    process.env["CF_TOKEN"] ??
    "";
  let name =
    process.env["CLOUDFLARE_WORKER_NAME"] ??
    process.env["CF_WORKER_NAME"] ??
    "opencode2api-proxy";
  let accountId =
    process.env["CLOUDFLARE_ACCOUNT_ID"] ??
    process.env["CF_ACCOUNT_ID"] ??
    undefined;
  let file = "worker/worker.js";

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if ((arg === "--token" || arg === "-t") && next) {
      token = next;
      i += 1;
    } else if ((arg === "--name" || arg === "-n") && next) {
      name = next;
      i += 1;
    } else if ((arg === "--account" || arg === "-a") && next) {
      accountId = next;
      i += 1;
    } else if ((arg === "--file" || arg === "-f") && next) {
      file = next;
      i += 1;
    } else if (arg === "--help" || arg === "-h") {
      printUsage();
      process.exit(0);
    }
  }

  return { token: token.trim(), name: name.trim(), accountId: accountId?.trim() || undefined, file };
}

function printUsage(): void {
  console.log(
    [
      "Usage: npm run deploy:worker -- [--name <worker-name>] [--token <cf-token>] [--account <account-id>] [--file worker/worker.js]",
      "",
      "Environment variables (preferred over --token):",
      "  CLOUDFLARE_API_TOKEN | CF_API_TOKEN | CF_TOKEN",
      "  CLOUDFLARE_WORKER_NAME | CF_WORKER_NAME   (default: opencode2api-proxy)",
      "  CLOUDFLARE_ACCOUNT_ID | CF_ACCOUNT_ID     (optional auto-detect)",
    ].join("\n"),
  );
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.token) {
    console.error("Error: Cloudflare API token is required (set CLOUDFLARE_API_TOKEN or pass --token).");
    process.exit(1);
  }
  const bundlePath = path.resolve(process.cwd(), args.file);
  if (!fs.existsSync(bundlePath)) {
    console.error(`Error: worker bundle not found at ${bundlePath}. Run 'npm run build' first.`);
    process.exit(1);
  }

  const verified = await verifyCloudflareToken(args.token, {
    accountId: args.accountId,
    targetScript: args.name,
  });
  if (!verified.valid || !verified.account_id) {
    console.error(`Error: token verification failed: ${verified.error ?? "unknown error"}`);
    process.exit(1);
  }

  const available = verified.available_scripts ?? [];
  const ciMatch = available.find((s) => s.toLowerCase() === args.name.toLowerCase());
  const targetScript = available.includes(args.name) ? args.name : (ciMatch ?? args.name);

  console.log(
    `[deploy:worker] Deploying ${args.file} -> ${targetScript} (account: ${verified.account_id}, exists: ${available.includes(targetScript)})`,
  );

  const code = fs.readFileSync(bundlePath, "utf8");
  const uploaded = await uploadWorkerScript(
    verified.account_id,
    targetScript,
    args.token,
    code,
    { resolveSubdomain: true },
  );
  if (!uploaded.success) {
    console.error(`Error: upload failed: ${uploaded.error ?? "unknown error"}`);
    process.exit(1);
  }

  const url = uploaded.worker_url ?? verified.worker_url ?? "(no workers.dev subdomain)";
  console.log(`[deploy:worker] Deployed successfully: ${targetScript} -> ${url}`);
}

main().catch((err: unknown) => {
  console.error("Error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
