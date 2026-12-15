// Models view toolbar: filter popover, view switcher popover, search box and event bindings.
export const WEBUI_MODELS_TOOLBAR = `
const VIEW_ICONS = {
  columns: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>',
  cards: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="2"></rect><rect x="3" y="14" width="18" height="6" rx="2"></rect></svg>',
  grid: '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>',
};
function getViewMeta(v) {
  if (v === "cards") return { label: "Cards", icon: VIEW_ICONS.cards };
  if (v === "grid") return { label: "Grid", icon: VIEW_ICONS.grid };
  return { label: "Columns", icon: VIEW_ICONS.columns };
}

function renderModelsToolbar() {
  const vMeta = getViewMeta(modelsState.view);
  return '<div class="list-toolbar">' +
    '<div class="toolbar-left">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-filter-toggle">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="7" y1="12" x2="17" y2="12"></line><line x1="10" y1="18" x2="14" y2="18"></line></svg>' +
    '<span>Filter</span></button>' +
    '<div class="popover-menu" id="models-filter-popover">' +
    renderFilterMenu() +
    '</div></div>' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-view-toggle">' +
    vMeta.icon +
    '<span>' + vMeta.label + '</span></button>' +
    '<div class="popover-menu" id="models-view-popover">' +
    renderViewMenu() +
    '</div></div>' +
    '</div>' +
    '<div class="toolbar-right">' +
    '<button class="bulk-test-btn" id="btn-sync-models" title="Sync OpenCode models from upstream">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path></svg>' +
    '<span>Sync</span>' +
    '</button>' +
    '<button class="bulk-test-btn" id="btn-test-all" title="Test filtered models">' +
    FLASK_ICON +
    '<span>Test</span>' +
    '</button>' +
    '<div class="search-box' + (modelsState.search ? ' expanded' : '') + '" id="models-search-box">' +
    '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
    '<input class="search-input" id="models-search" placeholder="Search..." value="' + escapeHtml(modelsState.search) + '">' +
    '</div></div></div>';
}

function renderFilterMenu() {
  const item = (type, val, label) => '<button class="popover-item' + (modelsState[type] === val ? ' selected' : '') + '" data-filter-type="' + type + '" data-filter-val="' + val + '">' + label + (modelsState[type] === val ? ' ✓' : '') + '</button>';
  return '<div class="models-filter-masonry">' +
    '<div class="models-filter-col">' +
    '<div id="models-filter-tier" class="popover-section-title">Tier</div>' +
    item("tier", "all", "All") + item("tier", "zen", "Zen") + item("tier", "go", "Go") +
    '<div id="models-filter-cost" class="popover-section-title">Cost</div>' +
    item("cost", "all", "All") + item("cost", "free", "Free (Anonymous)") + item("cost", "paid", "Paid") +
    '</div>' +
    '<div class="models-filter-col">' +
    '<div id="models-filter-protocol" class="popover-section-title">Protocol</div>' +
    item("protocol", "all", "All") + item("protocol", "chat", "Chat") + item("protocol", "responses", "Responses") + item("protocol", "anthropic", "Anthropic") +
    '</div></div>';
}

function renderViewMenu() {
  const opt = (val, label, iconSvg) => '<button class="popover-item' + (modelsState.view === val ? ' selected' : '') + '" data-set-view="' + val + '"><span style="display:inline-flex;align-items:center;gap:8px">' + iconSvg + label + '</span>' + (modelsState.view === val ? ' ✓' : '') + '</button>';
  return '<div class="popover-section-title">Display layout</div>' +
    opt("columns", "Columns", VIEW_ICONS.columns) +
    opt("cards", "Cards", VIEW_ICONS.cards) +
    opt("grid", "Grid", VIEW_ICONS.grid);
}

function setupModelsEvents() {
  const searchBox = el("models-search-box");
  const searchInput = el("models-search");
  if (searchInput && searchBox) {
    searchBox.addEventListener("click", (e) => {
      e.stopPropagation();
      searchBox.classList.add("expanded");
      searchInput.focus();
    });
    searchInput.addEventListener("input", (e) => {
      modelsState.search = e.target.value;
      modelsState.page = 1;
      renderModelsContent();
    });
    document.addEventListener("click", (e) => {
      if (!searchBox.contains(e.target) && !modelsState.search) {
        searchBox.classList.remove("expanded");
      }
    });
  }
  const filterBtn = el("btn-filter-toggle");
  const filterPop = el("models-filter-popover");
  const viewBtn = el("btn-view-toggle");
  const viewPop = el("models-view-popover");
  if (filterBtn && filterPop) {
    filterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = filterPop.classList.contains("open");
      filterPop.classList.toggle("open", !isOpen);
      if (viewPop) viewPop.classList.remove("open");
    });
  }
  if (viewBtn && viewPop) {
    viewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = viewPop.classList.contains("open");
      viewPop.classList.toggle("open", !isOpen);
      if (filterPop) filterPop.classList.remove("open");
    });
  }
  document.addEventListener("click", (e) => {
    if (filterPop && !filterPop.contains(e.target) && e.target !== filterBtn) filterPop.classList.remove("open");
    if (viewPop && !viewPop.contains(e.target) && e.target !== viewBtn) viewPop.classList.remove("open");
  });
  if (filterPop) {
    filterPop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-type]");
      if (!btn) return;
      modelsState[btn.dataset.filterType] = btn.dataset.filterVal;
      modelsState.page = 1;
      filterPop.innerHTML = renderFilterMenu();
      renderModelsContent();
    });
  }
  if (viewPop) {
    viewPop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-set-view]");
      if (!btn) return;
      modelsState.view = btn.dataset.setView;
      const newMeta = getViewMeta(modelsState.view);
      const vToggle = el("btn-view-toggle");
      if (vToggle) vToggle.innerHTML = newMeta.icon + '<span>' + newMeta.label + '</span>';
      viewPop.innerHTML = renderViewMenu();
      renderModelsContent();
    });
  }
  const syncBtn = el("btn-sync-models");
  if (syncBtn) {
    syncBtn.addEventListener("click", async () => {
      syncBtn.disabled = true;
      toast("Syncing models from upstream...");
      try {
        const res = await api("/api/models/sync", { method: "POST" });
        const syncedCount = res && typeof res.count === "number" ? res.count : null;
        toast(syncedCount !== null ? ("Synced " + syncedCount + " models from OpenCode") : "Models synced successfully");
        if (res && Array.isArray(res.models)) {
          renderModelsPage(res);
        } else {
          await loadModels();
        }
      } catch (err) {
        toast(err.message || "Failed to sync models", true);
      } finally {
        syncBtn.disabled = false;
      }
    });
  }
  const testAllBtn = el("btn-test-all");
  if (testAllBtn) testAllBtn.addEventListener("click", testAllModels);
}
`;
