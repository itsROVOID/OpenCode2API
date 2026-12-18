// Cloudflare deployment controller: token validation, worker script fetching, and fallback code viewer.
export const WEBSITE_SCRIPT_DEPLOY = `
const WORKER_RAW_URL = "https://raw.githubusercontent.com/itsROVOID/OpenCode2API/main/worker/worker.js";
const DEPLOY_BACKEND_URL = "https://opencode-deploy.roham-andarzgou.workers.dev";

function getDeployApiUrl(path) {
  const host = (typeof window !== "undefined" && window.location) ? window.location.hostname : "";
  if (host === "localhost" || host === "127.0.0.1" || host === "oc.alicarryme.kdns.fr" || (host.endsWith(".workers.dev") && host !== "opencode-deploy.roham-andarzgou.workers.dev")) {
    return path;
  }
  return DEPLOY_BACKEND_URL + path;
}

async function fetchWorkerScriptCode() {
  const viewer = el("fallback-worker-code");
  if (!viewer) return;

  try {
    viewer.textContent = "// Loading worker bundle...";
    let resp = await fetch(getDeployApiUrl("/worker.js")).catch(() => null);
    if (!resp || !resp.ok) {
      resp = await fetch("/worker.js").catch(() => null);
    }
    if (!resp || !resp.ok) {
      resp = await fetch(WORKER_RAW_URL).catch(() => null);
    }
    if (resp && resp.ok) {
      siteState.workerCode = await resp.text();
      viewer.textContent = siteState.workerCode;
      return;
    }
  } catch (err) {}

  viewer.textContent = "// Could not fetch worker.js automatically.\\n// Deploy via 1-Click: https://deploy.workers.cloudflare.com/?url=https://github.com/itsROVOID/OpenCode2API\\n// Or run in terminal: git clone https://github.com/itsROVOID/OpenCode2API.git && cd OpenCode2API && npx wrangler deploy";
}

async function verifyTokenInput(token) {
  const statusEl = el("deploy-token-status");
  const deployBtn = el("btn-auto-deploy");
  if (!statusEl) return;

  if (!token) {
    statusEl.innerHTML = "";
    if (deployBtn) deployBtn.disabled = true;
    return;
  }

  const clean = token.trim();
  if (clean.length < 16) {
    siteState.cfVerified = false;
    statusEl.innerHTML = '<span class="deploy-status-badge bad">✗ Token too short (' + clean.length + ' chars)</span>';
    if (deployBtn) deployBtn.disabled = true;
    return;
  }

  statusEl.innerHTML = '<span class="deploy-status-badge">Checking token...</span>';

  try {
    const url = getDeployApiUrl("/api/update/verify-token");
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_token: clean })
    }).catch((err) => {
      throw new Error("Network error contacting deploy service: " + (err.message || "Failed to fetch"));
    });

    const isJson = (resp.headers.get("content-type") || "").includes("application/json");
    const data = isJson ? await resp.json() : null;

    if (resp.ok && data && data.valid) {
      siteState.cfVerified = true;
      siteState.cfAccountId = data.account_id;
      siteState.cfScriptName = data.script_name || "opencode2api-proxy";
      siteState.cfSubdomain = data.subdomain;
      siteState.cfWorkerUrl = data.worker_url;
      const displayId = data.subdomain ? (data.subdomain + ".workers.dev") : (data.account_id ? data.account_id.slice(0, 8) + "..." : "active");
      statusEl.innerHTML = '<span class="deploy-status-badge ok">✓ Token verified (' + escapeHtml(displayId) + ')</span>';
      if (deployBtn) deployBtn.disabled = false;
      return;
    }

    siteState.cfVerified = false;
    const errorMsg = (data && data.error) ? data.error : ("Token verification failed (HTTP " + resp.status + ")");
    statusEl.innerHTML = '<span class="deploy-status-badge bad">✗ ' + escapeHtml(errorMsg) + '</span>';
    if (deployBtn) deployBtn.disabled = true;
  } catch (err) {
    siteState.cfVerified = false;
    statusEl.innerHTML = '<span class="deploy-status-badge bad">✗ ' + escapeHtml(err.message || "Invalid token") + '</span>';
    if (deployBtn) deployBtn.disabled = true;
  }
}

function initDeployView() {
  const tokenInput = el("cf-deploy-token");
  let timer = null;

  if (tokenInput) {
    tokenInput.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      siteState.cfToken = val;
      clearTimeout(timer);
      timer = setTimeout(() => { verifyTokenInput(val); }, 350);
    });
  }

  const pasteBtn = el("btn-paste-token");
  if (pasteBtn && tokenInput) {
    pasteBtn.addEventListener("click", async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          tokenInput.value = text.trim();
          siteState.cfToken = text.trim();
          verifyTokenInput(text.trim());
          toast("Token pasted from clipboard");
        }
      } catch (err) {
        toast("Clipboard access denied or empty", true);
      }
    });
  }

  const copyWranglerBtn = el("btn-copy-wrangler-deploy");
  if (copyWranglerBtn) {
    copyWranglerBtn.addEventListener("click", () => {
      copyToClipboard("git clone https://github.com/itsROVOID/OpenCode2API.git && cd OpenCode2API && npx wrangler deploy", "Command");
      const orig = copyWranglerBtn.innerHTML;
      copyWranglerBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => { copyWranglerBtn.innerHTML = orig; }, 1500);
    });
  }

  const deployBtn = el("btn-auto-deploy");
  if (deployBtn) {
    deployBtn.addEventListener("click", async () => {
      const token = (siteState.cfToken || (el("cf-deploy-token")?.value || "")).trim();
      if (!token) {
        toast("Please paste your Cloudflare API token first", true);
        return;
      }

      deployBtn.textContent = "Deploying...";
      deployBtn.disabled = true;
      const statusEl = el("deploy-token-status");
      if (statusEl) {
        statusEl.innerHTML = '<span class="deploy-status-badge">Deploying worker script to Cloudflare...</span>';
      }

      try {
        if (!siteState.workerCode) {
          await fetchWorkerScriptCode();
        }

        const randBytes = new Uint8Array(4);
        crypto.getRandomValues(randBytes);
        let randSuffix = "";
        for (const b of randBytes) randSuffix += b.toString(16).padStart(2, "0");
        const randomWebuiPath = "/dashboard-" + randSuffix;

        const url = getDeployApiUrl("/api/update/apply");
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_token: token,
            script_name: siteState.cfScriptName || "opencode2api-proxy",
            account_id: siteState.cfAccountId || undefined,
            worker_code: siteState.workerCode || undefined,
            webui_path: randomWebuiPath
          })
        }).catch((err) => {
          throw new Error("Network error contacting deploy service: " + (err.message || "Failed to fetch"));
        });

        const isJson = (resp.headers.get("content-type") || "").includes("application/json");
        const data = isJson ? await resp.json() : null;

        if (resp.ok && data && (data.updated || data.success)) {
          toast(data.message || "Successfully deployed to Cloudflare!", false);
          if (statusEl) {
            statusEl.innerHTML = '<span class="deploy-status-badge ok">✓ Successfully deployed opencode2api-proxy to Cloudflare!</span>';
          }
          renderDeployResult(data);
          return;
        }

        const errMsg = (data && data.error) ? data.error : ("Deployment failed (HTTP " + resp.status + ")");
        throw new Error(errMsg);
      } catch (err) {
        toast("Deployment failed: " + err.message, true);
        if (statusEl) {
          statusEl.innerHTML = '<span class="deploy-status-badge bad">✗ ' + escapeHtml(err.message) + '</span>';
        }
      } finally {
        deployBtn.textContent = "Deploy Worker";
        deployBtn.disabled = false;
      }
    });
  }

  const copyWorkerBtn = el("btn-copy-worker-code");
  if (copyWorkerBtn) {
    copyWorkerBtn.addEventListener("click", () => siteState.workerCode ? copyToClipboard(siteState.workerCode, "Worker Script") : toast("Script still loading...", true));
  }

  const dlWorkerBtn = el("btn-dl-fallback-worker");
  if (dlWorkerBtn) {
    dlWorkerBtn.addEventListener("click", () => {
      if (!siteState.workerCode) return window.open("https://github.com/itsROVOID/OpenCode2API/releases/latest/download/worker.js", "_blank");
      const url = URL.createObjectURL(new Blob([siteState.workerCode], { type: "application/javascript" }));
      const a = document.createElement("a");
      a.href = url; a.download = "worker.js"; a.click();
      URL.revokeObjectURL(url);
      toast("worker.js downloaded", false);
    });
  }

  fetchWorkerScriptCode();
}
`;
