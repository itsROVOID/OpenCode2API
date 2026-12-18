// The auto-update checker, Cloudflare API token validator, and self-updater WebUI controller.
export const WEBUI_UPDATE = `
state.update = {
  data: null,
  tokenVerified: false,
  verifiedAccount: "",
  verifiedScript: "",
  tokenTimer: null,
};

async function initUpdateChecker() {
  const btn = el("sidebar-update-btn");
  if (btn) {
    btn.addEventListener("click", async () => {
      await navigateTo("config");
      const scrollToUpdate = () => {
        const sec = el("section-updates");
        if (sec) {
          sec.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };
      if (!scrollToUpdate()) {
        const timer = setInterval(() => {
          if (scrollToUpdate()) clearInterval(timer);
        }, 50);
        setTimeout(() => clearInterval(timer), 2500);
      }
    });
  }
  await fetchUpdateStatus(false);
  setInterval(() => { void fetchUpdateStatus(false); }, 30 * 60 * 1000);
}

async function fetchUpdateStatus(force) {
  try {
    const url = "/api/update/check" + (force ? "?force=true" : "");
    const res = await api(url);
    state.update.data = res;
    updateSidebarIndicator(res.update_available);
    return res;
  } catch (err) {
    return null;
  }
}

function updateSidebarIndicator(isAvailable) {
  const btn = el("sidebar-update-btn");
  if (btn) {
    btn.classList.toggle("hidden", !isAvailable);
  }
}

function renderUpdateCardHtml(data) {
  const u = data || state.update.data || {};
  const curVer = u.current_version || "1.1.0";
  const latVer = u.latest_version || curVer;
  const isAvail = Boolean(u.update_available);
  const isWorker = u.runtime === "cloudflare-worker";
  const statusBadge = isAvail
    ? '<span class="badge warn">Update available: ' + escapeHtml(latVer) + '</span>'
    : '<span class="badge ok">Up to date</span>';

  let workerHtml = "";
  if (isWorker && isAvail) {
    const cfUrl = u.cf_token_create_url || "https://dash.cloudflare.com/profile/api-tokens";
    const savedToken = (typeof localStorage !== "undefined" && localStorage.getItem("opencode_cf_api_token")) || "";
    workerHtml = (
      '<div class="field">' +
      '<div class="label-with-link">' +
      '<label for="cf-api-token" style="margin-bottom:0">Cloudflare API Token</label>' +
      '<a href="' + escapeHtml(cfUrl) + '" target="_blank" rel="noopener noreferrer" class="redirect-icon-link" title="Open Cloudflare Token Creation page with required permissions pre-selected">' +
      'Create Token <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
      '</a>' +
      '</div>' +
      '<input id="cf-api-token" type="password" placeholder="Paste Cloudflare API Token with Workers Scripts permissions" value="' + escapeHtml(savedToken) + '">' +
      '<div id="cf-token-status" class="update-status-msg"></div>' +
      '</div>' +
      '<div class="update-guide-callout">' +
      '<strong>Auto-Update Guide:</strong>' +
      '<ol>' +
      '<li>Click <b>Create Token ↗</b> above (Workers Scripts: Edit and Account Settings: Read permissions are pre-selected).</li>' +
      '<li>Click <b>Continue to summary</b> → <b>Create Token</b> in Cloudflare Dashboard and copy the token.</li>' +
      '<li>Paste it into the field above. The panel will automatically validate your token and enable the Update button.</li>' +
      '</ol>' +
      '</div>'
    );
  }

  const repoUrl = u.repo_url || u.github_url || "https://github.com/itsROVOID/OpenCode2API";
  const isEnabled = isWorker ? (isAvail && state.update.tokenVerified) : isAvail;

  return (
    '<div class="card-head-row">' +
    '<h2 style="margin:0">Updates</h2>' +
    '<a href="' + escapeHtml(repoUrl) + '" target="_blank" rel="noopener noreferrer" class="redirect-icon-link" id="update-github-link" title="Open GitHub repository">' +
    'GitHub Repo <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
    '</a>' +
    '</div>' +
    '<div class="update-version-stats">' +
    '<div class="update-stat-box"><div class="stat-label">Current Version</div><div class="stat-val">' + escapeHtml(curVer) + '</div></div>' +
    '<div class="update-stat-box"><div class="stat-label">Latest Version</div><div class="stat-val">' + escapeHtml(latVer) + ' ' + statusBadge + '</div></div>' +
    '<div class="update-stat-box"><div class="stat-label">Runtime</div><div class="stat-val">' + (isWorker ? "Cloudflare Worker" : "Node.js Daemon") + '</div></div>' +
    '</div>' +
    workerHtml +
    '<div id="update-error-container" class="hidden"></div>' +
    '<div class="update-actions-bar">' +
    '<button id="btn-check-update" class="ghost">Check for updates</button>' +
    '<button id="btn-apply-update" class="primary' + (isEnabled ? '' : ' disabled') + '"' + (isEnabled ? '' : ' disabled') + '>Update</button>' +
    '</div>'
  );
}

function bindUpdateCardEvents() {
  const checkBtn = el("btn-check-update");
  if (checkBtn) {
    checkBtn.addEventListener("click", async () => {
      checkBtn.textContent = "Checking...";
      checkBtn.disabled = true;
      const res = await fetchUpdateStatus(true);
      checkBtn.textContent = "Check for updates";
      checkBtn.disabled = false;
      if (res) {
        refreshUpdateCard();
        toast(res.update_available ? "New update available: v" + res.latest_version : "You are on the latest version.");
      } else {
        toast("Failed to check for updates", true);
      }
    });
  }

  const applyBtn = el("btn-apply-update");
  if (applyBtn) {
    applyBtn.addEventListener("click", onApplyUpdateClick);
  }

  const tokenInput = el("cf-api-token");
  if (tokenInput) {
    tokenInput.addEventListener("input", onTokenInput);
    if (tokenInput.value.trim()) {
      triggerTokenValidation(tokenInput.value.trim());
    }
  }
}

function onTokenInput(e) {
  const val = e.target.value.trim();
  if (typeof localStorage !== "undefined") {
    localStorage.setItem("opencode_cf_api_token", val);
  }
  clearTimeout(state.update.tokenTimer);
  state.update.tokenTimer = setTimeout(() => {
    triggerTokenValidation(val);
  }, 450);
}

async function triggerTokenValidation(token) {
  const statusEl = el("cf-token-status");
  const applyBtn = el("btn-apply-update");
  const u = state.update.data || {};
  if (!token) {
    state.update.tokenVerified = false;
    if (statusEl) statusEl.innerHTML = "";
    if (applyBtn) applyBtn.disabled = true;
    return;
  }
  if (statusEl) {
    statusEl.innerHTML = '<span class="badge">Validating token permissions...</span>';
  }
  try {
    const res = await api("/api/update/verify-token", {
      method: "POST",
      body: JSON.stringify({ api_token: token }),
    });
    if (res.valid) {
      state.update.tokenVerified = true;
      state.update.verifiedAccount = res.account_id || "";
      state.update.verifiedScript = res.script_name || "";
      if (statusEl) {
        statusEl.innerHTML = '<span class="badge ok">✓ Token verified (' + escapeHtml(res.script_name || res.account_id) + ')</span>';
      }
      if (applyBtn && u.update_available) {
        applyBtn.disabled = false;
        applyBtn.classList.remove("disabled");
      }
    } else {
      throw new Error(res.error || "Token validation failed");
    }
  } catch (err) {
    state.update.tokenVerified = false;
    if (statusEl) {
      statusEl.innerHTML = '<span class="badge bad">✗ ' + escapeHtml(err.message) + '</span>';
    }
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.classList.add("disabled");
    }
  }
}

async function onApplyUpdateClick() {
  const applyBtn = el("btn-apply-update");
  const errBox = el("update-error-container");
  if (errBox) errBox.classList.add("hidden");

  if (applyBtn) {
    applyBtn.textContent = "Updating...";
    applyBtn.disabled = true;
  }

  const tokenInput = el("cf-api-token");
  const token = tokenInput ? tokenInput.value.trim() : "";
  const body = token ? { api_token: token } : {};

  try {
    const res = await api("/api/update/apply", {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (res.updated) {
      toast(res.message || "Update installed successfully!");
      await fetchUpdateStatus(true);
      refreshUpdateCard();
    } else {
      renderUpdateError(res.error || "Update could not be applied automatically", res.manual_command, res.manual_guide);
    }
  } catch (err) {
    renderUpdateError(err.message, "npm install -g opencode2api-proxy@latest", "Please check your network and update manually.");
  } finally {
    if (applyBtn) {
      applyBtn.textContent = "Update";
      applyBtn.disabled = false;
    }
  }
}

function renderUpdateError(errorMsg, command, guide) {
  const errBox = el("update-error-container");
  if (!errBox) return;
  const cmdHtml = command
    ? ('<div class="update-fallback-block"><code>' + escapeHtml(command) + '</code>' +
       '<button type="button" class="action-btn sm" id="btn-copy-update-cmd">Copy</button></div>')
    : "";

  errBox.innerHTML = (
    '<div class="update-error-box">' +
    '<div class="error-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg> Update Failed</div>' +
    '<p>' + escapeHtml(errorMsg) + '</p>' +
    (guide ? '<p style="margin-top:8px;font-size:12px;color:var(--muted)">' + escapeHtml(guide) + '</p>' : '') +
    cmdHtml +
    '</div>'
  );
  errBox.classList.remove("hidden");

  const copyBtn = el("btn-copy-update-cmd");
  if (copyBtn && command) {
    copyBtn.addEventListener("click", () => {
      copyToClipboard(command, "Command");
    });
  }
}

function refreshUpdateCard() {
  const card = el("section-updates");
  if (card) {
    card.innerHTML = renderUpdateCardHtml();
    bindUpdateCardEvents();
  }
}
`;
