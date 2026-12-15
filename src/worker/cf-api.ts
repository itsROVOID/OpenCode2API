export interface CloudflareTokenVerifyResult {
  valid: boolean;
  account_id?: string | undefined;
  script_name?: string | undefined;
  available_scripts?: string[] | undefined;
  subdomain?: string | undefined;
  worker_url?: string | undefined;
  error?: string | undefined;
}

const CF_API_BASE = "https://api.cloudflare.com/client/v4";

// verifyCloudflareToken validates the API token, checks Workers Scripts permissions, and resolves account/script.
export async function verifyCloudflareToken(
  token: string,
  options?: {
    accountId?: string | undefined;
    targetScript?: string | undefined;
    fetchFn?: typeof fetch | undefined;
  },
): Promise<CloudflareTokenVerifyResult> {
  const f = options?.fetchFn || globalThis.fetch;
  const cleanToken = token.trim();
  if (!cleanToken) {
    return { valid: false, error: "API token cannot be empty" };
  }

  // 1. Verify token status
  try {
    const verifyResp = await f(`${CF_API_BASE}/user/tokens/verify`, {
      headers: { Authorization: `Bearer ${cleanToken}` },
    });
    const verifyData = (await verifyResp.json()) as Record<string, unknown>;
    if (!verifyResp.ok || verifyData["success"] !== true) {
      const errs = Array.isArray(verifyData["errors"]) ? verifyData["errors"] : [];
      const msg =
        (errs[0] as Record<string, unknown>)?.["message"] ||
        `Token verification failed (HTTP ${verifyResp.status})`;
      return { valid: false, error: String(msg) };
    }
  } catch (err) {
    return {
      valid: false,
      error: `Network error verifying token: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  // 2. Resolve Account ID
  let accountId = options?.accountId?.trim() || "";
  try {
    if (!accountId) {
      const accResp = await f(`${CF_API_BASE}/accounts`, {
        headers: { Authorization: `Bearer ${cleanToken}` },
      });
      const accData = (await accResp.json()) as Record<string, unknown>;
      const accounts = Array.isArray(accData["result"]) ? accData["result"] : [];
      if (accounts.length === 0) {
        return {
          valid: false,
          error: "No Cloudflare accounts accessible with this API token",
        };
      }
      accountId = String((accounts[0] as Record<string, unknown>)["id"] || "");
    }
  } catch (err) {
    return {
      valid: false,
      error: `Failed to retrieve accounts: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  // 3. Verify Workers Scripts read/write permissions
  const availableScripts: string[] = [];
  let scriptName = options?.targetScript?.trim() || "opencode2api-proxy";

  try {
    const scriptsResp = await f(
      `${CF_API_BASE}/accounts/${accountId}/workers/scripts`,
      {
        headers: { Authorization: `Bearer ${cleanToken}` },
      },
    );
    const scriptsData = (await scriptsResp.json()) as Record<string, unknown>;
    if (!scriptsResp.ok || scriptsData["success"] !== true) {
      const errs = Array.isArray(scriptsData["errors"]) ? scriptsData["errors"] : [];
      const msg =
        (errs[0] as Record<string, unknown>)?.["message"] ||
        "Token lacks Workers Scripts permission";
      return { valid: false, error: String(msg) };
    }

    const list = Array.isArray(scriptsData["result"]) ? scriptsData["result"] : [];
    for (const item of list) {
      const sid = String((item as Record<string, unknown>)["id"] || "");
      if (sid) {
        availableScripts.push(sid);
      }
    }

    if (!options?.targetScript && !availableScripts.includes(scriptName) && availableScripts.length > 0) {
      scriptName = availableScripts[0] || scriptName;
    }
  } catch (err) {
    return {
      valid: false,
      error: `Failed checking workers: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  // 4. Resolve account workers subdomain (optional / best-effort)
  let subdomain: string | undefined;
  let workerUrl: string | undefined;
  try {
    const subResp = await f(`${CF_API_BASE}/accounts/${accountId}/workers/subdomain`, {
      headers: { Authorization: `Bearer ${cleanToken}` },
    });
    if (subResp.ok) {
      const subData = (await subResp.json()) as Record<string, unknown>;
      const sub = (subData["result"] as Record<string, unknown>)?.["subdomain"];
      if (typeof sub === "string" && sub) {
        subdomain = sub;
        workerUrl = `https://${scriptName}.${sub}.workers.dev`;
      }
    }
  } catch {
    // Best-effort lookup
  }

  return {
    valid: true,
    account_id: accountId,
    script_name: scriptName,
    available_scripts: availableScripts,
    subdomain,
    worker_url: workerUrl,
  };
}

// uploadWorkerScript uploads the bundled worker code via Cloudflare API with keep_bindings.
export async function uploadWorkerScript(
  accountId: string,
  scriptName: string,
  token: string,
  workerScriptCode: string,
  options?: { fetchFn?: typeof fetch | undefined; resolveSubdomain?: boolean | undefined },
): Promise<{ success: boolean; error?: string | undefined; worker_url?: string | undefined; subdomain?: string | undefined }> {
  const f = options?.fetchFn || globalThis.fetch;
  const form = new FormData();

  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2024-11-11",
    compatibility_flags: ["nodejs_compat"],
    keep_bindings: [
      "plain_text",
      "secret_text",
      "secret_key",
      "kv_namespace",
      "service",
      "json",
    ],
  };

  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" }),
  );
  form.append(
    "worker.js",
    new Blob([workerScriptCode], { type: "application/javascript+module" }),
    "worker.js",
  );

  try {
    const uploadUrl = `${CF_API_BASE}/accounts/${accountId}/workers/scripts/${scriptName}`;
    const resp = await f(uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token.trim()}` },
      body: form,
    });

    const data = (await resp.json()) as Record<string, unknown>;
    if (!resp.ok || data["success"] !== true) {
      const errs = Array.isArray(data["errors"]) ? data["errors"] : [];
      const msg =
        (errs[0] as Record<string, unknown>)?.["message"] ||
        `Upload rejected with HTTP ${resp.status}`;
      return { success: false, error: String(msg) };
    }

    let subdomain: string | undefined;
    let workerUrl: string | undefined;
    if (options?.resolveSubdomain) {
      try {
        await f(`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${scriptName}/subdomain`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ enabled: true }),
        }).catch(() => null);

        const subResp = await f(`${CF_API_BASE}/accounts/${accountId}/workers/subdomain`, {
          headers: { Authorization: `Bearer ${token.trim()}` },
        });
        if (subResp.ok) {
          const subData = (await subResp.json()) as Record<string, unknown>;
          const sub = (subData["result"] as Record<string, unknown>)?.["subdomain"];
          if (typeof sub === "string" && sub) {
            subdomain = sub;
            workerUrl = `https://${scriptName}.${sub}.workers.dev`;
          }
        }
      } catch {
        // Best-effort lookup
      }
    }

    return { success: true, worker_url: workerUrl, subdomain };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function getWorkerManualInstructions(): { command: string; guide: string } {
  return {
    command: "npx wrangler deploy",
    guide:
      "Run 'npx wrangler deploy' locally, or download worker.js from GitHub Releases and paste into Cloudflare Dashboard -> Workers & Pages -> Edit code -> Deploy.",
  };
}
