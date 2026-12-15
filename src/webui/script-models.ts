import { WEBUI_MODELS_VIEWS } from "./script-models-views.js";
import { WEBUI_MODELS_TOOLBAR } from "./script-models-toolbar.js";
import { WEBUI_MODELS_TEST } from "./script-models-test.js";

// Models view: catalog, search, filters, sorting, dynamic pagination, and view layout controls.
const WEBUI_MODELS_VIEW = `
const modelsState = {
  all: [],
  page: 1,
  pageSize: 25,
  search: "",
  tier: "all",
  cost: "all",
  protocol: "all",
  sortCol: "model",
  sortDir: "asc",
  testResults: {},
  testing: false,
  view: "columns",
};

async function loadModels() {
  const data = await api("/api/debug/models");
  renderModelsPage(data);
}

function renderModelsPage(data) {
  modelsState.all = data.models || [];
  const catalog = data.catalog || {};
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Models</h1>' +
    '<p>' + fmt(catalog.total) + " discovered, " + fmt(catalog.exposed) +
    " exposed" + (catalog.stale ? " (stale)" : "") + '</p></div></div>' +
    '<div class="catalog-section catalog-card"><h2>Catalog</h2>' +
    '<div class="grid">' +
    stat("Zen models", fmt(catalog.zen), "") +
    stat("Go models", fmt(catalog.go), "") +
    stat("Total", fmt(catalog.total), "") +
    stat("Exposed", fmt(catalog.exposed), "") +
    '</div></div>' +
    '<div class="list-head">' +
    '<div class="list-title"><h2>Models</h2><span class="count-badge" id="models-count-badge">0</span></div>' +
    '</div>' +
    renderModelsToolbar() +
    '<div class="table-card" id="models-card">' +
    '<div id="models-table-wrap"></div>' +
    '<div id="models-pagination-wrap"></div>' +
    '</div>'
  );
  setupModelsEvents();
  renderModelsContent();
}

function getFilteredModels() {
  return modelsState.all.filter((m) => {
    if (modelsState.tier !== "all" && m.tier !== modelsState.tier) return false;
    if (modelsState.cost === "free" && !m.anonymous) return false;
    if (modelsState.cost === "paid" && m.anonymous) return false;
    const proto = m.native_protocol || m.nativeProtocol || "";
    if (modelsState.protocol !== "all" && proto !== modelsState.protocol) return false;
    if (modelsState.search) {
      const q = modelsState.search.toLowerCase();
      const modelName = m.model || m.id || "";
      const displayName = m.name || "";
      const match = modelName.toLowerCase().includes(q) ||
        displayName.toLowerCase().includes(q) ||
        proto.toLowerCase().includes(q) ||
        (m.tier || "").toLowerCase().includes(q) ||
        modelProvider(m).toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  }).sort((a, b) => {
    const col = modelsState.sortCol;
    const dir = modelsState.sortDir === "asc" ? 1 : -1;
    const vA = (col === "model" ? (a.model || a.id || "") : (a[col] !== undefined ? a[col] : (col === "provider" ? modelProvider(a) : ""))).toString().toLowerCase();
    const vB = (col === "model" ? (b.model || b.id || "") : (b[col] !== undefined ? b[col] : (col === "provider" ? modelProvider(b) : ""))).toString().toLowerCase();
    return vA.localeCompare(vB) * dir;
  });
}

function renderModelsContent() {
  const filtered = getFilteredModels();
  const total = filtered.length;
  const badge = el("models-count-badge");
  if (badge) badge.textContent = fmt(total);
  const maxPage = Math.max(1, Math.ceil(total / modelsState.pageSize));
  if (modelsState.page > maxPage) modelsState.page = maxPage;
  const start = (modelsState.page - 1) * modelsState.pageSize;
  const paged = filtered.slice(start, start + modelsState.pageSize);

  if (modelsState.view === "cards") {
    el("models-table-wrap").innerHTML = renderModelsCards(paged);
  } else if (modelsState.view === "grid") {
    el("models-table-wrap").innerHTML = renderModelsGrid(paged);
  } else {
    renderModelsTable(paged);
  }
  renderModelsPagination(total, start, paged.length, maxPage);
  bindTableInteractions();
}

function renderModelsTable(paged) {
  const sortArrow = (col) => (modelsState.sortCol === col
    ? '<span class="sort-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + (modelsState.sortDir === "asc" ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6") + '"></path></svg></span>'
    : "");

  let headers = '<th class="sortable' + (modelsState.sortCol === "model" ? " sorted" : "") + '" data-sort="model" style="width:30%">Model' + sortArrow("model") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "native_protocol" ? " sorted" : "") + '" data-sort="native_protocol">Protocol' + sortArrow("native_protocol") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "tier" ? " sorted" : "") + '" data-sort="tier">Tier' + sortArrow("tier") + '</th>' +
    '<th class="sortable' + (modelsState.sortCol === "provider" ? " sorted" : "") + '" data-sort="provider">Provider' + sortArrow("provider") + '</th>' +
    '<th>Source</th>' +
    '<th class="sortable' + (modelsState.sortCol === "route_error" ? " sorted" : "") + '" data-sort="route_error">Status' + sortArrow("route_error") + '</th>' +
    '<th style="text-align:right">Actions</th>';

  el("models-table-wrap").innerHTML = (
    '<div class="table-container"><table><thead><tr>' + headers + '</tr></thead><tbody>' +
    (!paged.length
      ? '<tr><td colspan="7">' + renderEmptyState("No models match current filters", '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>') + '</td></tr>'
      : paged.map((entry) => {
        const modelName = entry.model || entry.id || "";
        const displayName = entry.name && entry.name !== modelName ? entry.name : "";
        const testRes = modelsState.testResults[modelName];
        const proto = entry.native_protocol || entry.nativeProtocol || "—";
        const tier = entry.tier || "—";
        const src = entry.protocol_source || entry.protocolSource || "—";
        const err = entry.route_error || entry.routeError || "";
        const prov = modelProvider(entry);
        const nameCell = displayName
          ? '<div class="cell-primary">' + escapeHtml(displayName) + '</div>' +
            '<div style="display:flex;align-items:center;gap:4px;margin-top:2px"><span class="cell-muted" style="font-family:var(--mono);font-size:12px">' + escapeHtml(modelName) + '</span>' +
            '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button></div>'
          : '<span class="cell-primary">' + escapeHtml(modelName) + '</span>' +
            '<button class="copy-btn" data-copy="' + escapeHtml(modelName) + '" title="Copy model ID">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
            '</button>';
        let cells = '<td style="width:30%">' + nameCell + '</td>' +
          '<td' + (proto === "—" ? ' class="cell-muted"' : '') + '>' + escapeHtml(proto) + '</td>' +
          '<td' + (tier === "—" ? ' class="cell-muted"' : '') + '>' + escapeHtml(tier) + '</td>' +
          '<td>' + (entry.anonymous ? '<span class="cell-muted">Anonymous</span>' : '<span>' + escapeHtml(prov) + '</span>') + '</td>' +
          '<td' + (src === "—" ? ' class="cell-muted"' : '') + '>' + escapeHtml(src) + '</td>' +
          '<td>' + (testRes ? (testRes.ok ? '<span class="badge ok">passed (' + testRes.ms + 'ms)</span>' : '<span class="badge bad" title="' + escapeHtml(testRes.err) + '">failed</span>') : (err ? '<span class="badge bad" style="max-width:320px;overflow:hidden;text-overflow:ellipsis" title="' + escapeHtml(err) + '">' + escapeHtml(err) + '</span>' : '<span class="badge ok">available</span>')) + '</td>' +
          '<td style="text-align:right"><button class="action-btn icon-only test-btn" data-model="' + escapeHtml(modelName) + '" data-protocol="' + escapeHtml(proto === "—" ? "chat" : proto) + '" title="Test model">' +
          FLASK_ICON +
          '</button></td>';
        return '<tr>' + cells + '</tr>';
      }).join("")) +
    '</tbody></table></div>'
  );
}

function renderModelsPagination(total, start, count, maxPage) {
  const from = total === 0 ? 0 : start + 1;
  const to = start + count;
  const cur = modelsState.page;
  const pageSet = new Set();
  pageSet.add(1);
  pageSet.add(maxPage);
  for (let p = Math.max(1, cur - 1); p <= Math.min(maxPage, cur + 1); p++) pageSet.add(p);
  if (cur <= 2) {
    for (let p = 1; p <= Math.min(maxPage, 4); p++) pageSet.add(p);
  }
  if (cur >= maxPage - 1) {
    for (let p = Math.max(1, maxPage - 3); p <= maxPage; p++) pageSet.add(p);
  }
  const sorted = Array.from(pageSet).sort((a, b) => a - b);
  let pagesHtml = "", lastP = 0;
  for (const p of sorted) {
    if (lastP && p > lastP + 1) pagesHtml += '<span class="page-ellipsis">…</span>';
    pagesHtml += '<button class="page-btn' + (p === cur ? " active" : "") + '" data-page="' + p + '">' + p + '</button>';
    lastP = p;
  }

  el("models-pagination-wrap").innerHTML = (
    '<div class="pagination-bar">' +
    '<div class="pagination-info">Showing ' + from + '–' + to + ' of ' + fmt(total) + ' models</div>' +
    '<div class="pagination-controls">' +
    renderCombobox("models-page-size", [10, 25, 50, 100].map((sz) => ({ value: sz, label: sz + " / page" })), modelsState.pageSize) +
    '<button class="page-btn page-step" id="btn-prev-page"' + (cur <= 1 ? " disabled" : "") + '>Prev</button>' +
    pagesHtml +
    '<button class="page-btn page-step" id="btn-next-page"' + (cur >= maxPage ? " disabled" : "") + '>Next</button>' +
    '</div></div>'
  );

  bindCombobox("models-page-size", (sz) => {
    modelsState.pageSize = Number(sz);
    modelsState.page = 1;
    renderModelsContent();
  });
  const prevBtn = el("btn-prev-page");
  if (prevBtn) prevBtn.addEventListener("click", () => { modelsState.page--; renderModelsContent(); });
  const nextBtn = el("btn-next-page");
  if (nextBtn) nextBtn.addEventListener("click", () => { modelsState.page++; renderModelsContent(); });
  for (const btn of el("models-pagination-wrap").querySelectorAll("[data-page]")) {
    btn.addEventListener("click", () => {
      modelsState.page = Number(btn.dataset.page);
      renderModelsContent();
    });
  }
}

function bindTableInteractions() {
  for (const th of el("models-table-wrap").querySelectorAll("th.sortable")) {
    th.addEventListener("click", () => {
      const col = th.dataset.sort;
      if (modelsState.sortCol === col) {
        modelsState.sortDir = modelsState.sortDir === "asc" ? "desc" : "asc";
      } else {
        modelsState.sortCol = col;
        modelsState.sortDir = "asc";
      }
      renderModelsContent();
    });
  }
  for (const btn of el("models-table-wrap").querySelectorAll("[data-copy]")) {
    btn.addEventListener("click", () => copyModel(btn.dataset.copy));
  }
  for (const btn of el("models-table-wrap").querySelectorAll(".test-btn")) {
    btn.addEventListener("click", () => testModel(btn.dataset.model, btn.dataset.protocol, btn));
  }
}
`;

export const WEBUI_MODELS_PAGE = `${WEBUI_MODELS_VIEWS}${WEBUI_MODELS_TOOLBAR}${WEBUI_MODELS_VIEW}${WEBUI_MODELS_TEST}`;
