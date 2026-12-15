import { existsSync } from "node:fs";
import { checkForUpdates } from "../../update/checker.js";
import { APP_VERSION, GITHUB_REPO, NPM_PACKAGE } from "../../config/version.js";
import { writeAdminJSON } from "./responses.js";
import type { IncomingMessageLike, ResponseLike } from "./config-routes.js";
import type { WebUIServer } from "./server.js";

export type NodeInstallType = "git" | "npm" | "release";

export interface NodeUpdateExecutorResult {
  success: boolean;
  output?: string;
  error?: string;
}

export type NodeUpdateExecutor = () => Promise<NodeUpdateExecutorResult>;

// detectNodeInstallType identifies whether the server is running from source, npm, or release archive.
export function detectNodeInstallType(): NodeInstallType {
  try {
    if (existsSync(".git")) {
      return "git";
    }
    const scriptPath = process.argv[1] || "";
    if (
      scriptPath.includes("node_modules") ||
      Boolean(process.env["npm_config_user_agent"])
    ) {
      return "npm";
    }
  } catch {
    // Default to release on any inspection error
  }
  return "release";
}

// getNodeManualInstructions returns manual upgrade steps tailored to the install type.
export function getNodeManualInstructions(
  type: NodeInstallType,
  latestVersion?: string,
): { command: string; guide: string } {
  const ver = latestVersion ? `@${latestVersion}` : "@latest";
  if (type === "git") {
    return {
      command: "git pull && npm install && npm run build",
      guide:
        "Run 'git pull && npm install && npm run build' in the repository root, then restart the service.",
    };
  }
  if (type === "npm") {
    return {
      command: `npm install -g ${NPM_PACKAGE}${ver}`,
      guide: `Run 'npm install -g ${NPM_PACKAGE}${ver}' to update the global package, then restart.`,
    };
  }
  return {
    command: `https://github.com/${GITHUB_REPO}/releases/latest`,
    guide:
      "Download the matching release archive from GitHub Releases, extract the executable to your installation folder, and restart the daemon.",
  };
}

// Automatic updates via the admin API are disabled. Operators must apply
// updates manually using the instructions returned by /api/update/check.
export async function applyNodeUpdate(): Promise<NodeUpdateExecutorResult> {
  throw new Error(
    "Automatic updates are disabled. Apply updates manually using the instructions from /api/update/check.",
  );
}

// handleCheckUpdate answers with update availability and runtime info.
export async function handleCheckUpdate(
  _server: WebUIServer,
  _request: IncomingMessageLike,
  response: ResponseLike,
  url: URL,
): Promise<void> {
  const force = url.searchParams.get("force") === "true";
  const check = await checkForUpdates({
    currentVersion: APP_VERSION,
    force,
  });

  const installType = detectNodeInstallType();
  const manual = getNodeManualInstructions(installType, check.latest_version);

  writeAdminJSON(
    response,
    200,
    {
      ...check,
      runtime: "node",
      install_type: installType,
      can_auto_update: installType === "git" || installType === "npm",
      manual_command: manual.command,
      manual_guide: manual.guide,
    },
    true,
  );
}

// handleApplyUpdate executes the Node.js update or returns manual guidance.
export async function handleApplyUpdate(
  _server: WebUIServer,
  _request: IncomingMessageLike,
  response: ResponseLike,
): Promise<void> {
  const installType = detectNodeInstallType();
  const manual = getNodeManualInstructions(installType);

  try {
    const result = await applyNodeUpdate();
    writeAdminJSON(response, 200, {
      updated: true,
      restart_required: true,
      message:
        "Update installed successfully. Please restart the daemon to apply changes.",
      output: result.output,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeAdminJSON(response, 200, {
      updated: false,
      error: message,
      manual_command: manual.command,
      manual_guide: manual.guide,
      release_url: `https://github.com/${GITHUB_REPO}/releases/latest`,
    });
  }
}
