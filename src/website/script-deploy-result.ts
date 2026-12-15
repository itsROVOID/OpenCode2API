// Deployed worker info renderer and action handlers.
export const WEBSITE_SCRIPT_DEPLOY_RESULT = `
function renderDeployResult(data) {
  const container = el("deploy-result-container");
  if (!container) return;

  const scriptName = data.script_name || siteState.cfScriptName || "opencode2api-proxy";
  const accountId = data.account_id || siteState.cfAccountId || "";
  const sub = data.subdomain || siteState.cfSubdomain || "";
  const workerUrl = data.worker_url || (sub ? ("https://" + scriptName + "." + sub + ".workers.dev") : ("https://" + scriptName + ".workers.dev"));
  const webuiPath = data.webui_path || "/dashboard";
  const panelUrl = data.dashboard_url || (workerUrl ? (workerUrl + webuiPath) : "");
  const apiUrl = data.api_url || (workerUrl ? (workerUrl + "/v1") : "");
  const cfDashUrl = data.cf_dashboard_url || (accountId ? ("https://dash.cloudflare.com/" + accountId + "/workers-and-pages") : "https://dash.cloudflare.com");

  container.innerHTML = (
    '<div class="deploy-result-card">' +
      '<div class="result-header">' +
        '<div class="result-status-pill">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>' +
          '<span>Worker Deployed Successfully</span>' +
        '</div>' +
        '<span class="result-worker-tag">' + escapeHtml(scriptName) + ' // Cloudflare Workers</span>' +
      '</div>' +

      '<div class="result-row">' +
        '<div class="result-label">Worker Public URL</div>' +
        '<div class="result-value-bar">' +
          '<a class="result-link" href="' + escapeHtml(workerUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(workerUrl) + '</a>' +
          '<div class="result-actions">' +
            '<button class="result-icon-btn btn-copy-res" data-text="' + escapeHtml(workerUrl) + '" title="Copy Worker URL" aria-label="Copy Worker URL">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button>' +
            '<a class="result-link-btn" href="' + escapeHtml(workerUrl) + '" target="_blank" rel="noopener noreferrer">Open ↗</a>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="result-row">' +
        '<div class="result-label">Control Panel (WebUI)</div>' +
        '<div class="result-value-bar">' +
          '<a class="result-link" href="' + escapeHtml(panelUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(panelUrl) + '</a>' +
          '<div class="result-actions">' +
            '<button class="result-icon-btn btn-copy-res" data-text="' + escapeHtml(panelUrl) + '" title="Copy Panel URL" aria-label="Copy Panel URL">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button>' +
            '<a class="result-link-btn primary" href="' + escapeHtml(panelUrl) + '" target="_blank" rel="noopener noreferrer">Open WebUI ↗</a>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="result-row">' +
        '<div class="result-label">API Base URL (OpenAI / Claude SDKs)</div>' +
        '<div class="result-value-bar">' +
          '<code class="result-code">' + escapeHtml(apiUrl) + '</code>' +
          '<div class="result-actions">' +
            '<button class="result-icon-btn btn-copy-res" data-text="' + escapeHtml(apiUrl) + '" title="Copy Base URL" aria-label="Copy Base URL">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="result-info-box">' +
        '<div class="result-info-title">Next Steps & Security</div>' +
        '<ul class="result-info-list">' +
          '<li><strong>Create Admin Account:</strong> Click <a href="' + escapeHtml(panelUrl) + '" target="_blank" rel="noopener noreferrer">Open WebUI ↗</a> to set your admin username and password.</li>' +
          '<li><strong>Secret WebUI Path:</strong> Control Panel is secured at <code>' + escapeHtml(webuiPath) + '</code>. Keep this link private.</li>' +
          '<li><strong>Configure Models:</strong> Open your <a href="' + escapeHtml(panelUrl) + '" target="_blank" rel="noopener noreferrer">Control Panel</a> to add provider keys, auto-discover models, and test chats.</li>' +
          '<li><strong>Client Integration:</strong> Paste <code>' + escapeHtml(apiUrl) + '</code> as Base URL into Cursor, Claude Code, Cline, or OpenCode.</li>' +
        '</ul>' +
      '</div>' +
    '</div>'
  );

  container.classList.remove("hidden");

  container.querySelectorAll(".btn-copy-res").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-text");
      if (text) {
        copyToClipboard(text, "URL");
      }
    });
  });

  container.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
`;
