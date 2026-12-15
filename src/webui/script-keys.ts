// The API Keys management page: Client API Keys and Upstream Zen/Go keys.
export const WEBUI_KEYS_PAGE = `
async function loadKeys() {
  const data = await api("/api/api-keys");
  const keys = data.keys || [];
  const upstream = data.upstream_keys || [];
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>API Keys</h1>' +
    '<p>Client authentication and upstream credentials</p></div></div>' +
    '<div class="list-head"><div class="list-title"><h2>Client API Keys</h2><span class="count-badge">' + fmt(keys.length) + '</span></div>' +
    '<button class="primary shrink" id="create-key">Create key</button></div>' +
    '<div class="table-card">' + keysTable(keys) + '</div>' +
    '<div class="list-head" style="margin-top:28px"><div class="list-title"><h2>Upstream Keys (OpenCode Zen & Go)</h2><span class="count-badge">' + fmt(upstream.length) + '</span></div>' +
    '<button class="primary shrink" id="add-upstream-key">Add Key</button></div>' +
    '<div class="table-card">' + upstreamKeysTable(upstream) + '</div>'
  );
  el("create-key").addEventListener("click", createKey);
  const addUpBtn = el("add-upstream-key");
  if (addUpBtn) addUpBtn.addEventListener("click", createUpstreamKeyModal);
  for (const btn of document.querySelectorAll("[data-toggle]")) {
    btn.addEventListener("click", () => toggleKey(btn.dataset.toggle, btn.dataset.enabled === "true"));
  }
  for (const btn of document.querySelectorAll("[data-delete]")) {
    btn.addEventListener("click", () => deleteKey(btn.dataset.delete));
  }
  for (const btn of document.querySelectorAll("[data-copy]")) {
    btn.addEventListener("click", () => copyToClipboard(btn.dataset.copy, "key"));
  }
  for (const btn of document.querySelectorAll("[data-toggle-upstream]")) {
    btn.addEventListener("click", () => toggleUpstreamKey(btn.dataset.toggleUpstream, btn.dataset.enabled === "true"));
  }
  for (const btn of document.querySelectorAll("[data-delete-upstream]")) {
    btn.addEventListener("click", () => deleteUpstreamKey(btn.dataset.deleteUpstream));
  }
}

function keysTable(keys) {
  if (!keys.length) {
    return renderEmptyState("No keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:24%">Name</th><th style="width:28%">Value</th><th>Source</th><th>State</th>' +
    '<th>Requests</th><th>Created</th><th style="text-align:right">Actions</th></tr></thead><tbody>' +
    keys.map((entry) =>
      '<tr><td class="cell-primary">' + escapeHtml(entry.name) +
      '</td><td class="mono cell-muted">' + escapeHtml(entry.display) +
      '<button class="copy-btn" data-copy="' + escapeHtml(entry.key || entry.display) + '" title="Copy key value">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
      '</button></td><td>' +
      (entry.source === "env" ? '<span class="badge" style="background:rgba(59,130,246,0.15);color:#60a5fa">env</span>' : '<span class="badge cell-muted">config</span>') +
      '</td><td>' + (entry.enabled ? '<span class="badge ok">enabled</span>' : '<span class="badge bad">disabled</span>') +
      '</td><td>' + fmt((entry.usage || {}).lifetime ? entry.usage.lifetime.requests : 0) +
      '</td><td class="cell-muted">' + escapeHtml(entry.created_at ? new Date(entry.created_at).toLocaleDateString() : "—") +
      '</td><td style="text-align:right"><div class="keys-actions-cell">' +
      '<button class="toggle-switch" role="switch" aria-checked="' + (entry.enabled ? "true" : "false") +
      '" title="' + (entry.enabled ? "Disable key" : "Enable key") + '" data-toggle="' + escapeHtml(entry.id) +
      '" data-enabled="' + (entry.enabled ? "true" : "false") + '">' +
      '<span class="switch-track' + (entry.enabled ? ' active' : '') + '"><span class="switch-thumb"></span></span></button>' +
      (entry.deletable !== false
        ? '<button class="action-btn icon-only delete" title="Delete key" data-delete="' + escapeHtml(entry.id) +
          '"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>'
        : '') +
      '</div></td></tr>'
    ).join("") + '</tbody></table></div>';
}

function upstreamKeysTable(keys) {
  if (!keys.length) {
    return renderEmptyState("No upstream keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:14%">Tier</th><th style="width:24%">Name</th><th style="width:28%">Value</th><th>Source</th><th>State</th>' +
    '<th style="text-align:right">Actions</th></tr></thead><tbody>' +
    keys.map((entry) =>
      '<tr><td><span class="badge' + (entry.tier === "go" ? ' warn' : ' ok') + '">' + escapeHtml((entry.tier || "").toUpperCase()) + '</span>' +
      '</td><td class="cell-primary">' + escapeHtml(entry.name) +
      '</td><td class="mono cell-muted">' + escapeHtml(entry.display) +
      '<button class="copy-btn" data-copy="' + escapeHtml(entry.key || entry.display) + '" title="Copy key value">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
      '</button></td><td>' +
      (entry.source === "env" ? '<span class="badge" style="background:rgba(59,130,246,0.15);color:#60a5fa">env</span>' : '<span class="badge cell-muted">config</span>') +
      '</td><td>' + (entry.enabled ? '<span class="badge ok">enabled</span>' : '<span class="badge bad">disabled</span>') +
      '</td><td style="text-align:right"><div class="keys-actions-cell">' +
      '<button class="toggle-switch" role="switch" aria-checked="' + (entry.enabled ? "true" : "false") +
      '" title="' + (entry.enabled ? "Disable key" : "Enable key") + '" data-toggle-upstream="' + escapeHtml(entry.id) +
      '" data-enabled="' + (entry.enabled ? "true" : "false") + '">' +
      '<span class="switch-track' + (entry.enabled ? ' active' : '') + '"><span class="switch-thumb"></span></span></button>' +
      (entry.deletable !== false
        ? '<button class="action-btn icon-only delete" title="Delete key" data-delete-upstream="' + escapeHtml(entry.id) +
          '"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>'
        : '') +
      '</div></td></tr>'
    ).join("") + '</tbody></table></div>';
}

function createKey() {
  showModal({
    title: "Create API Key",
    bodyHtml: '<div class="field"><label for="new-key-name">Key Name</label>' +
      '<input id="new-key-name" placeholder="e.g. Production Client" autofocus></div>' +
      '<div class="field"><label for="new-key-val">API Key <span style="color:var(--muted);font-weight:400">(optional)</span></label>' +
      '<input id="new-key-val" placeholder="e.g. sk_live_... (auto-generated if empty)"></div>',
    confirmText: "Create Key",
    onConfirm: async () => {
      const input = el("new-key-name");
      const name = input ? input.value.trim() : "";
      if (!name) {
        toast("Please enter a key name", true);
        return false;
      }
      const valInput = el("new-key-val");
      const value = valInput ? valInput.value.trim() : "";
      try {
        const payload = { name };
        if (value) payload.value = value;
        const result = await api("/api/api-keys", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast("Key created: " + result.key);
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
        return false;
      }
    },
  });
}

function createUpstreamKeyModal() {
  showModal({
    title: "Add Upstream Key",
    bodyHtml: '<div class="field"><label>Tier</label>' +
      renderSegmented("new-up-tier", [{ value: "zen", label: "Zen" }, { value: "go", label: "Go" }], "zen", true) + '</div>' +
      '<div class="field"><label for="new-up-key">Key Value</label>' +
      '<input id="new-up-key" placeholder="opencode key..." autofocus></div>' +
      '<div class="field"><label for="new-up-name">Optional Label</label>' +
      '<input id="new-up-name" placeholder="e.g. Primary Go"></div>',
    confirmText: "Add Key",
    onConfirm: async () => {
      const tier = getSegmentedVal("new-up-tier") || "zen";
      const keyInput = el("new-up-key");
      const key = keyInput ? keyInput.value.trim() : "";
      const nameInput = el("new-up-name");
      const name = nameInput ? nameInput.value.trim() : "";
      if (!key) {
        toast("Please enter an upstream key value", true);
        return false;
      }
      try {
        await api("/api/upstream-keys", {
          method: "POST",
          body: JSON.stringify({ tier, key, name }),
        });
        toast("Upstream key added");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
        return false;
      }
    },
  });
  bindSegmented("new-up-tier");
  const keyInput = el("new-up-key");
  if (keyInput) {
    keyInput.addEventListener("input", (e) => {
      const v = e.target.value.toLowerCase().trim();
      if (
        v.startsWith("go_") ||
        v.startsWith("go-") ||
        v.startsWith("go:") ||
        v.includes("opencode-go") ||
        v.includes("opencode_go")
      ) {
        setSegmentedVal("new-up-tier", "go");
      } else if (
        v.startsWith("oc_sk_") ||
        v.startsWith("zen_") ||
        v.startsWith("zen-") ||
        v.includes("opencode-zen") ||
        v.includes("opencode_zen")
      ) {
        setSegmentedVal("new-up-tier", "zen");
      }
    });
  }
}

async function toggleKey(id, currentEnabled) {
  try {
    await api("/api/api-keys/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ enabled: !currentEnabled }),
    });
    toast(currentEnabled ? "Key disabled" : "Key enabled");
    await loadKeys();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteKey(id) {
  showModal({
    title: "Delete API Key",
    bodyHtml: '<p>Are you sure you want to permanently delete this API key? Clients using this key will lose access immediately.</p>',
    confirmText: "Delete Key",
    confirmDanger: true,
    onConfirm: async () => {
      try {
        await api("/api/api-keys/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Key deleted");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
      }
    },
  });
}

async function toggleUpstreamKey(id, currentEnabled) {
  try {
    await api("/api/upstream-keys/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ enabled: !currentEnabled }),
    });
    toast(currentEnabled ? "Upstream key disabled" : "Upstream key enabled");
    await loadKeys();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteUpstreamKey(id) {
  showModal({
    title: "Delete Upstream Key",
    bodyHtml: '<p>Are you sure you want to delete this upstream key from configuration?</p>',
    confirmText: "Delete Key",
    confirmDanger: true,
    onConfirm: async () => {
      try {
        await api("/api/upstream-keys/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Upstream key deleted");
        await loadKeys();
      } catch (error) {
        toast(error.message, true);
      }
    },
  });
}
`;
