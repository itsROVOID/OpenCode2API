// Configuration page: settings form, per-field reset buttons, and reset-all-defaults action.
export const WEBUI_CONFIG_PAGE = `
const CFG_DEFAULTS = {
  "cfg-zen": "https://opencode.ai/zen",
  "cfg-go": "https://opencode.ai/zen/go",
  "cfg-anon": "https://opencode.ai/inference",
  "cfg-prefer": "go",
  "cfg-attempts": "3",
  "cfg-timeout": "300",
  "cfg-refresh": "300",
  "cfg-level": "info",
  "cfg-ring": "2000",
  "cfg-freeonly": "false",
};

async function loadConfig() {
  const config = await api("/api/config");
  state.config = config;
  const upstream = config.upstream || {};
  const retry = config.retry || {};
  const models = config.models || {};
  const logging = config.logging || {};
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Configuration</h1>' +
    '<p>Upstream lanes, retries and server behavior</p></div>' +
    '<div style="display:flex;gap:8px;align-items:center">' +
    '<button class="action-btn icon-only" id="btn-reset-defaults" title="Reset all fields to defaults">' +
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>' +
    '</button>' +
    '<button class="primary shrink" id="save-config">Save</button></div></div>' +
    '<div class="card"><h2>Upstream</h2>' +
    cfgField("cfg-zen", "Zen base URL", upstream.zen || "") +
    cfgField("cfg-go", "Go base URL", upstream.go || "") +
    cfgField("cfg-anon", "Anonymous base URL", upstream.anonymous || "") +
    '</div>' +
    '<div class="card"><h2>Behavior</h2><div class="row">' +
    cfgSegmented("cfg-prefer", "Prefer tier", [{ value: "go", label: "go" }, { value: "zen", label: "zen" }], config.prefer || "go") +
    cfgField("cfg-attempts", "Max attempts", retry.max_attempts || 3, "number") +
    cfgField("cfg-timeout", "Timeout (seconds)", retry.timeout_seconds || 300, "number") +
    cfgField("cfg-refresh", "Catalog refresh", models.refresh_seconds || 300, "number") +
    '</div>' +
    '<div class="row">' +
    cfgSegmented("cfg-level", "Log level", ["debug", "info", "warn", "error"].map((lvl) => ({ value: lvl, label: lvl })), logging.level || "info") +
    cfgField("cfg-ring", "Log ring size", logging.ring_size || 2000, "number") +
    '</div>' +
    cfgCombobox("cfg-freeonly", "Free models only", [{ value: "false", label: "no" }, { value: "true", label: "yes" }], String(!models.free_only ? "false" : "true")) +
    '</div>' +
    '<div class="card update-card" id="section-updates">' +
    (typeof renderUpdateCardHtml === "function" ? renderUpdateCardHtml() : "") +
    '</div>' +
    (config.restart_required_fields && config.restart_required_fields.length
      ? '<div class="card"><span class="badge warn">Restart required: ' + escapeHtml(config.restart_required_fields.join(", ")) + '</span></div>'
      : "")
  );
  bindSegmented("cfg-prefer", () => checkFieldDiff("cfg-prefer"));
  bindSegmented("cfg-level", () => checkFieldDiff("cfg-level"));
  bindCombobox("cfg-freeonly", () => checkFieldDiff("cfg-freeonly"));
  if (typeof bindUpdateCardEvents === "function") {
    bindUpdateCardEvents();
  }
  setupConfigEvents();
  if (typeof fetchUpdateStatus === "function" && (!state.update || !state.update.data)) {
    void fetchUpdateStatus(false).then(() => {
      if (typeof refreshUpdateCard === "function") refreshUpdateCard();
    });
  }
}

function cfgField(id, label, val, type = "text") {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">↺</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    '<input id="' + id + '" type="' + type + '" value="' + escapeHtml(val) + '"></div>';
}

function cfgSegmented(id, label, options, val) {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">↺</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    renderSegmented(id, options, val, true) + '</div>';
}

function cfgCombobox(id, label, options, val) {
  const isDiff = String(val) !== String(CFG_DEFAULTS[id]);
  const btn = '<button type="button" class="field-reset-btn' + (isDiff ? '' : ' hidden') +
    '" data-reset-id="' + id + '" title="Reset to default">↺</button>';
  return '<div class="field"><label>' + escapeHtml(label) + btn + '</label>' +
    renderCombobox(id, options, val, "100%") + '</div>';
}

function setupConfigEvents() {
  el("save-config").addEventListener("click", saveConfig);
  el("btn-reset-defaults").addEventListener("click", resetAllConfigDefaults);

  for (const btn of document.querySelectorAll("[data-reset-id]")) {
    btn.addEventListener("click", () => resetSingleField(btn.dataset.resetId));
  }
  for (const id of Object.keys(CFG_DEFAULTS)) {
    const input = el(id);
    if (input) {
      input.addEventListener("input", () => checkFieldDiff(id));
      input.addEventListener("change", () => checkFieldDiff(id));
    }
  }
}

function checkFieldDiff(id) {
  const cur = getSegmentedVal(id) || getComboboxVal(id) || (el(id) ? el(id).value.trim() : "");
  const def = CFG_DEFAULTS[id];
  const btn = document.querySelector('[data-reset-id="' + id + '"]');
  if (btn) btn.classList.toggle("hidden", String(cur) === String(def));
}

function resetSingleField(id) {
  const def = CFG_DEFAULTS[id];
  const seg = el("seg-" + id);
  if (seg) {
    setSegmentedVal(id, def);
  } else if (el(id + "-wrap")) {
    setComboboxVal(id, def);
  } else {
    const input = el(id);
    if (input) input.value = def;
  }
  checkFieldDiff(id);
  toast("Field reset to default (" + def + ")");
}

function resetAllConfigDefaults() {
  for (const [id, def] of Object.entries(CFG_DEFAULTS)) {
    const seg = el("seg-" + id);
    if (seg) {
      setSegmentedVal(id, def);
    } else if (el(id + "-wrap")) {
      setComboboxVal(id, def);
    } else {
      const input = el(id);
      if (input) input.value = def;
    }
    checkFieldDiff(id);
  }
  toast("All fields reset to defaults. Click Save to apply.");
}

async function saveConfig() {
  const config = state.config;
  const body = JSON.parse(JSON.stringify(config));
  body.upstream.zen = el("cfg-zen").value.trim();
  body.upstream.go = el("cfg-go").value.trim();
  body.upstream.anonymous = el("cfg-anon").value.trim();
  body.prefer = getSegmentedVal("cfg-prefer") || config.prefer;
  body.retry.max_attempts = Number(el("cfg-attempts").value);
  body.retry.timeout_seconds = Number(el("cfg-timeout").value);
  body.models.refresh_seconds = Number(el("cfg-refresh").value);
  body.models.free_only = (getComboboxVal("cfg-freeonly") || getSegmentedVal("cfg-freeonly")) === "true";
  body.logging.level = getSegmentedVal("cfg-level") || config.logging.level;
  body.logging.ring_size = Number(el("cfg-ring").value);
  delete body.effective;
  delete body.restart_required_fields;
  try {
    await api("/api/config", { method: "PUT", body: JSON.stringify(body) });
    toast("Configuration saved");
    await loadConfig();
  } catch (error) {
    toast(error.message, true);
  }
}
`;
