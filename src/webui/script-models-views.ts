// Alternate layout renderers for models list: Cards and Grid layouts.
export const WEBUI_MODELS_VIEWS = `
function fmtCtx(entry) {
  const c = entry.context_window || entry.context_length || (entry.metadata ? entry.metadata.contextWindow : 0);
  if (!c) return "";
  const label = c >= 1000000 ? (c / 1000000).toFixed(1).replace(/\\.0$/, "") + "M" : Math.round(c / 1000) + "k";
  return '<span class="badge" title="' + c + ' tokens context">' + label + '</span>';
}

function renderModelsCards(paged) {
  if (!paged.length) {
    return renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>');
  }
  return '<div class="models-cards-wrap">' +
    paged.map((entry) => {
      const modelName = entry.model || entry.id || "";
      const displayName = entry.name && entry.name !== modelName ? entry.name : modelName;
      const testRes = modelsState.testResults[modelName];
      const proto = entry.native_protocol || entry.nativeProtocol || "—";
      const tier = entry.tier || "—";
      const prov = modelProvider(entry);
      const err = entry.route_error || entry.routeError || "";
      const statusBadge = testRes
        ? (testRes.ok ? '<span class="badge ok">passed (' + testRes.ms + 'ms)</span>' : '<span class="badge bad" title="' + escapeHtml(testRes.err) + '">failed</span>')
        : (err ? '<span class="badge bad">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>');
      return '<div class="model-card-item">' +
        '<div class="model-card-header">' +
        '<div><div><span class="cell-primary" style="font-size:15px">' + escapeHtml(displayName) + '</span></div>' +
        (displayName !== modelName ? '<div style="display:flex;align-items:center;gap:4px;margin-top:2px"><span class="cell-muted" style="font-family:var(--mono);font-size:12px">' + escapeHtml(modelName) + '</span>' : '') +
        '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
        '</button>' + (displayName !== modelName ? '</div>' : '') + '</div>' +
        '<button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "—" ? "chat" : proto) + '" title="Test model">' +
        FLASK_ICON +
        '</button>' +
        '</div>' +
        '<div class="model-card-tags">' +
        statusBadge +
        fmtCtx(entry) +
        '<span class="badge">' + escapeHtml(prov) + '</span>' +
        '<span class="badge">' + escapeHtml(tier) + '</span>' +
        '<span class="badge">' + escapeHtml(proto) + '</span>' +
        '</div>' +
        '</div>';
    }).join("") + '</div>';
}

function renderModelsGrid(paged) {
  if (!paged.length) {
    return renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>');
  }
  return '<div class="models-grid-wrap">' +
    paged.map((entry) => {
      const modelName = entry.model || entry.id || "";
      const displayName = entry.name && entry.name !== modelName ? entry.name : modelName;
      const testRes = modelsState.testResults[modelName];
      const proto = entry.native_protocol || entry.nativeProtocol || "—";
      const tier = entry.tier || "—";
      const prov = modelProvider(entry);
      const err = entry.route_error || entry.routeError || "";
      const statusBadge = testRes
        ? (testRes.ok ? '<span class="badge ok">passed</span>' : '<span class="badge bad">failed</span>')
        : (err ? '<span class="badge bad">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>');
      return '<div class="model-card-item">' +
        '<div class="model-card-header">' +
        '<div style="overflow:hidden;text-overflow:ellipsis"><div style="display:inline-flex;align-items:center;max-width:100%"><span class="cell-primary" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(displayName) + '</span>' +
        '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
        '</button></div>' +
        (displayName !== modelName ? '<div class="cell-muted" style="font-family:var(--mono);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(modelName) + '</div>' : '') + '</div>' +
        '<button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "—" ? "chat" : proto) + '" title="Test model">' +
        FLASK_ICON +
        '</button>' +
        '</div>' +
        '<div class="model-card-tags">' +
        statusBadge +
        fmtCtx(entry) +
        '<span class="badge">' + escapeHtml(prov) + '</span>' +
        '<span class="badge">' + escapeHtml(tier) + '</span>' +
        '</div>' +
        '</div>';
    }).join("") + '</div>';
}
`;
