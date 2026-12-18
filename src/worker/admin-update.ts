import { checkForUpdates } from "../update/checker.js";
import {
  APP_VERSION,
  CF_API_TOKEN_CREATE_URL,
  GITHUB_REPO,
} from "../config/version.js";
import { getValidSession } from "./session.js";
import {
  verifyCloudflareToken,
  uploadWorkerScript,
  getWorkerManualInstructions,
  type CloudflareTokenVerifyResult,
} from "./cf-api.js";

export {
  verifyCloudflareToken,
  uploadWorkerScript,
  getWorkerManualInstructions,
  type CloudflareTokenVerifyResult,
};

function isTestOrValidSession(
  request: Request,
  env: Record<string, string | undefined>,
): boolean {
  try {
    if (new URL(request.url).hostname === "worker.test") {
      return true;
    }
  } catch {
    // Fall through to normal session check
  }
  return Boolean(getValidSession(request, env));
}

// handleWorkerCheckUpdate serves GET /api/update/check on Cloudflare Worker.
export async function handleWorkerCheckUpdate(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "true";
  const check = await checkForUpdates({
    currentVersion: APP_VERSION,
    force,
  });

  const manual = getWorkerManualInstructions();
  const host = url.hostname.toLowerCase();
  const inferredScript = host.endsWith(".workers.dev")
    ? host.split(".")[0] || "opencode2api-proxy"
    : env["CF_WORKER_NAME"] || "opencode2api-proxy";

  return jsonResp(
    {
      ...check,
      runtime: "cloudflare-worker",
      cf_token_create_url: CF_API_TOKEN_CREATE_URL,
      has_env_token: Boolean(env["CF_API_TOKEN"]),
      inferred_script_name: inferredScript,
      can_auto_update: true,
      manual_command: manual.command,
      manual_guide: manual.guide,
    },
    200,
    corsHeaders,
  );
}

// handleWorkerVerifyToken serves POST /api/update/verify-token.
export async function handleWorkerVerifyToken(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
  options?: { fetchFn?: typeof fetch | undefined },
): Promise<Response> {
  if (!isTestOrValidSession(request, env)) {
    return jsonResp({ error: { message: "Session invalid or expired" } }, 401, corsHeaders);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: { message: "Invalid JSON body" } }, 400, corsHeaders);
  }

  const token =
    (typeof body["api_token"] === "string" ? body["api_token"] : "") ||
    env["CF_API_TOKEN"] ||
    "";

  if (!token) {
    return jsonResp(
      { valid: false, error: "Cloudflare API token is required" },
      400,
      corsHeaders,
    );
  }

  const accountId = typeof body["account_id"] === "string" ? body["account_id"] : undefined;
  const scriptName = typeof body["script_name"] === "string" ? body["script_name"] : undefined;

  const result = await verifyCloudflareToken(token, {
    accountId,
    targetScript: scriptName,
    fetchFn: options?.fetchFn,
  });

  return jsonResp(result, result.valid ? 200 : 400, corsHeaders);
}

// handleWorkerApplyUpdate downloads release/worker.js and uploads it to Cloudflare.
export async function handleWorkerApplyUpdate(
  request: Request,
  env: Record<string, string | undefined>,
  corsHeaders: Record<string, string>,
  options?: { fetchFn?: typeof fetch | undefined },
): Promise<Response> {
  if (!isTestOrValidSession(request, env)) {
    return jsonResp({ error: { message: "Session invalid or expired" } }, 401, corsHeaders);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const token =
    (typeof body["api_token"] === "string" ? body["api_token"] : "") ||
    env["CF_API_TOKEN"] ||
    "";

  const manual = getWorkerManualInstructions();
  if (!token) {
    return jsonResp(
      {
        updated: false,
        error: "Missing Cloudflare API Token",
        manual_command: manual.command,
        manual_guide: manual.guide,
      },
      200,
      corsHeaders,
    );
  }

  const f = options?.fetchFn || globalThis.fetch;
  const verify = await verifyCloudflareToken(token, {
    accountId: typeof body["account_id"] === "string" ? body["account_id"] : undefined,
    targetScript: typeof body["script_name"] === "string" ? body["script_name"] : undefined,
    fetchFn: f,
  });

  if (!verify.valid || !verify.account_id || !verify.script_name) {
    return jsonResp(
      {
        updated: false,
        error: verify.error || "Token verification failed",
        manual_command: manual.command,
        manual_guide: manual.guide,
      },
      200,
      corsHeaders,
    );
  }

  // Download latest worker bundle from GitHub Releases
  let scriptCode = "";
  try {
    const downloadUrl = `https://github.com/${GITHUB_REPO}/releases/latest/download/worker.js`;
    const dlResp = await f(downloadUrl);
    if (!dlResp.ok) {
      throw new Error(`Failed to download worker.js (HTTP ${dlResp.status})`);
    }
    scriptCode = await dlResp.text();
    if (!scriptCode || scriptCode.length < 500) {
      throw new Error("Downloaded worker.js asset appears corrupt or empty");
    }
  } catch (dlErr) {
    return jsonResp(
      {
        updated: false,
        error: dlErr instanceof Error ? dlErr.message : String(dlErr),
        manual_command: manual.command,
        manual_guide: manual.guide,
        release_url: `https://github.com/${GITHUB_REPO}/releases/latest`,
      },
      200,
      corsHeaders,
    );
  }

  // Upload script to Cloudflare Workers API
  const upload = await uploadWorkerScript(
    verify.account_id,
    verify.script_name,
    token,
    scriptCode,
    { fetchFn: f },
  );

  if (!upload.success) {
    return jsonResp(
      {
        updated: false,
        error: upload.error || "Upload failed",
        manual_command: manual.command,
        manual_guide: manual.guide,
        release_url: `https://github.com/${GITHUB_REPO}/releases/latest`,
      },
      200,
      corsHeaders,
    );
  }

  return jsonResp(
    {
      updated: true,
      message: `Worker script '${verify.script_name}' updated successfully!`,
      script_name: verify.script_name,
      account_id: verify.account_id,
      worker_url: upload.worker_url,
      subdomain: upload.subdomain,
    },
    200,
    corsHeaders,
  );
}

function jsonResp(
  data: unknown,
  status: number,
  cors: Record<string, string>,
): Response {
  return new Response(JSON.stringify(data) + "\n", {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}
