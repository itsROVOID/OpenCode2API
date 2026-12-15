// Logs view: live SSE stream, filter popover with time filter, search, copy & download (TXT, JSON, CSV).
export const WEBUI_LOGS_PAGE = `
let logSource = null;
let logsBuffer = [];
let logsFilter = { level: "all", time: "all", search: "" };

function isSameLog(a, b) {
  if (a.sequence && b.sequence) return a.sequence === b.sequence;
  return a.time === b.time && a.message === b.message;
}

async function loadLogs() {
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Logs</h1><p>Live structured log stream</p></div></div>' +
    renderLogsToolbar() +
    '<div class="card"><h2>Stream</h2><div id="log-lines"></div></div>'
  );
  setupLogsEvents();
  renderFilteredLogs();
  try {
    const lastSeq = logsBuffer.reduce((m, e) => Math.max(m, e.sequence || 0), 0);
    const data = await api(lastSeq > 0 ? "/api/logs?after=" + lastSeq : "/api/logs");
    if (data && Array.isArray(data.events) && data.events.length) {
      for (const ev of data.events) {
        if (!logsBuffer.some((e) => isSameLog(e, ev))) logsBuffer.push(ev);
      }
      logsBuffer.sort((a, b) => Date.parse(b.time || 0) - Date.parse(a.time || 0));
      if (logsBuffer.length > 500) logsBuffer.length = 500;
      renderFilteredLogs();
    }
  } catch {}
  connectLogsStream();
}

function renderLogsToolbar() {
  return '<div class="list-toolbar" style="margin-bottom:16px">' +
    '<div class="toolbar-left">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-filter">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="7" y1="12" x2="17" y2="12"></line><line x1="10" y1="18" x2="14" y2="18"></line></svg>' +
    '<span id="logs-filter-label">Filter: All</span></button>' +
    '<div class="popover-menu" id="logs-filter-popover" style="min-width:300px">' +
    '<div class="models-filter-masonry">' +
    '<div class="models-filter-col">' +
    '<div class="popover-section-title">Level</div>' +
    '<button class="popover-item selected" data-log-level="all">All ✓</button>' +
    '<button class="popover-item" data-log-level="info">Info</button>' +
    '<button class="popover-item" data-log-level="warn">Warn</button>' +
    '<button class="popover-item" data-log-level="error">Error</button>' +
    '<button class="popover-item" data-log-level="debug">Debug</button>' +
    '</div>' +
    '<div class="models-filter-col">' +
    '<div class="popover-section-title">Time</div>' +
    '<button class="popover-item selected" data-log-time="all">All time ✓</button>' +
    '<button class="popover-item" data-log-time="15m">Last 15m</button>' +
    '<button class="popover-item" data-log-time="1h">Last 1 hour</button>' +
    '<button class="popover-item" data-log-time="24h">Last 24 hours</button>' +
    '</div></div>' +
    '</div></div></div>' +
    '<div class="toolbar-right">' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-copy" title="Copy logs">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
    '<span>Copy</span></button>' +
    '<div class="popover-menu" id="logs-copy-popover">' +
    '<button class="popover-item" data-log-copy="txt">Raw TXT</button>' +
    '<button class="popover-item" data-log-copy="json">JSON</button>' +
    '<button class="popover-item" data-log-copy="csv">CSV</button>' +
    '</div></div>' +
    '<div class="popover-wrap">' +
    '<button class="pill-btn" id="btn-logs-dl" title="Download logs">' +
    '<svg class="pill-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>' +
    '<span>Download</span></button>' +
    '<div class="popover-menu" id="logs-dl-popover">' +
    '<button class="popover-item" data-log-dl="txt">Raw TXT</button>' +
    '<button class="popover-item" data-log-dl="json">JSON</button>' +
    '<button class="popover-item" data-log-dl="csv">CSV</button>' +
    '</div></div>' +
    '<div class="search-box" id="logs-search-box">' +
    '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
    '<input class="search-input" id="logs-search" placeholder="Search logs...">' +
    '</div></div></div>';
}

function connectLogsStream() {
  if (logSource) { logSource.close(); logSource = null; }
  const lastSeq = logsBuffer.reduce((m, e) => Math.max(m, e.sequence || 0), 0);
  const q = lastSeq > 0 ? "?after=" + lastSeq : "";
  const base = (typeof apiUrl === "function") ? apiUrl("/api/logs/stream") : "/api/logs/stream";
  const source = new EventSource(base + q);
  logSource = source;
  source.addEventListener("log", (event) => {
    try {
      const entry = JSON.parse(event.data);
      if (!logsBuffer.some((e) => isSameLog(e, entry))) {
        logsBuffer.unshift(entry);
        if (logsBuffer.length > 500) logsBuffer.pop();
        if (logMatches(entry)) appendLogLine(entry);
      }
    } catch {}
  });
  source.addEventListener("gap", () => {
    toast("Some log events were skipped", true);
  });
}

function logMatches(entry) {
  if (logsFilter.level !== "all" && (entry.level || "").toLowerCase() !== logsFilter.level) {
    return false;
  }
  if (logsFilter.time !== "all") {
    const t = new Date(entry.time).getTime();
    const diffMs = Date.now() - t;
    if (logsFilter.time === "15m" && diffMs > 15 * 60 * 1000) return false;
    if (logsFilter.time === "1h" && diffMs > 60 * 60 * 1000) return false;
    if (logsFilter.time === "24h" && diffMs > 24 * 60 * 60 * 1000) return false;
  }
  if (logsFilter.search) {
    const q = logsFilter.search.toLowerCase();
    const msg = (entry.message || "").toLowerCase();
    const comp = (entry.component || "").toLowerCase();
    if (!msg.includes(q) && !comp.includes(q)) return false;
  }
  return true;
}

function updateLogsButtons(hasLogs) {
  const copyBtn = el("btn-logs-copy");
  const dlBtn = el("btn-logs-dl");
  if (copyBtn) {
    copyBtn.disabled = !hasLogs;
    copyBtn.style.opacity = hasLogs ? "" : "0.38";
    copyBtn.style.pointerEvents = hasLogs ? "" : "none";
  }
  if (dlBtn) {
    dlBtn.disabled = !hasLogs;
    dlBtn.style.opacity = hasLogs ? "" : "0.38";
    dlBtn.style.pointerEvents = hasLogs ? "" : "none";
  }
}

function appendLogLine(entry) {
  const container = el("log-lines");
  if (!container) return;
  const empty = container.querySelector(".empty-state-box");
  if (empty) {
    container.innerHTML = "";
    updateLogsButtons(true);
  }
  const line = document.createElement("div");
  line.className = "log-line";
  line.innerHTML = '<span class="time">' +
    escapeHtml(new Date(entry.time).toLocaleTimeString()) +
    '</span><span class="level ' + escapeHtml(entry.level) + '">' +
    escapeHtml(entry.level) + '</span><span class="message">' +
    escapeHtml(entry.message) +
    (entry.component ? ' [' + escapeHtml(entry.component) + ']' : "") +
    '</span>';
  container.prepend(line);
  while (container.children.length > 500) {
    container.removeChild(container.lastChild);
  }
}

function renderFilteredLogs() {
  const container = el("log-lines");
  if (!container) return;
  const filtered = logsBuffer.filter(logMatches);
  updateLogsButtons(filtered.length > 0);
  if (filtered.length === 0) {
    container.innerHTML = renderEmptyState("No logs recorded",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>'
    );
    return;
  }
  container.innerHTML = "";
  for (let i = filtered.length - 1; i >= 0; i--) {
    appendLogLine(filtered[i]);
  }
}

function getExportContent(format) {
  const list = logsBuffer.filter(logMatches);
  if (format === "json") {
    return { data: JSON.stringify(list, null, 2), mime: "application/json", ext: "json" };
  }
  if (format === "csv") {
    const header = '"Time","Level","Component","Message"\\n';
    const rows = list.map((e) =>
      '"' + (e.time || "") + '","' + (e.level || "") + '","' +
      (e.component || "").replace(/"/g, '""') + '","' +
      (e.message || "").replace(/"/g, '""') + '"'
    ).join("\\n");
    return { data: header + rows, mime: "text/csv", ext: "csv" };
  }
  const lines = list.map((e) =>
    '[' + new Date(e.time).toISOString() + '] [' + (e.level || "INFO").toUpperCase() +
    ']' + (e.component ? ' [' + e.component + ']' : "") + ' ' + (e.message || "")
  ).join("\\n");
  return { data: lines, mime: "text/plain", ext: "txt" };
}

function setupLogsEvents() {
  const searchBox = el("logs-search-box");
  const searchInput = el("logs-search");
  if (searchInput && searchBox) {
    searchBox.addEventListener("click", (e) => {
      e.stopPropagation();
      searchBox.classList.add("expanded");
      searchInput.focus();
    });
    searchInput.addEventListener("input", (e) => {
      logsFilter.search = e.target.value.trim();
      renderFilteredLogs();
    });
    document.addEventListener("click", (e) => {
      if (!searchBox.contains(e.target) && !logsFilter.search) {
        searchBox.classList.remove("expanded");
      }
    });
  }
  bindLogsPopover("btn-logs-filter", "logs-filter-popover");
  bindLogsPopover("btn-logs-copy", "logs-copy-popover");
  bindLogsPopover("btn-logs-dl", "logs-dl-popover");

  for (const item of document.querySelectorAll("[data-log-level]")) {
    item.addEventListener("click", () => {
      logsFilter.level = item.dataset.logLevel;
      for (const b of document.querySelectorAll("[data-log-level]")) {
        b.classList.toggle("selected", b.dataset.logLevel === logsFilter.level);
        b.textContent = b.textContent.replace(" ✓", "") + (b.dataset.logLevel === logsFilter.level ? " ✓" : "");
      }
      updateFilterLabel();
      renderFilteredLogs();
    });
  }

  for (const item of document.querySelectorAll("[data-log-time]")) {
    item.addEventListener("click", () => {
      logsFilter.time = item.dataset.logTime;
      for (const b of document.querySelectorAll("[data-log-time]")) {
        b.classList.toggle("selected", b.dataset.logTime === logsFilter.time);
        b.textContent = b.textContent.replace(" ✓", "") + (b.dataset.logTime === logsFilter.time ? " ✓" : "");
      }
      updateFilterLabel();
      renderFilteredLogs();
    });
  }

  for (const item of document.querySelectorAll("[data-log-copy]")) {
    item.addEventListener("click", () => {
      const exp = getExportContent(item.dataset.logCopy);
      navigator.clipboard.writeText(exp.data).then(() => toast("Logs copied (" + item.dataset.logCopy.toUpperCase() + ")"));
      el("logs-copy-popover").classList.remove("open");
    });
  }
  for (const item of document.querySelectorAll("[data-log-dl]")) {
    item.addEventListener("click", () => {
      const exp = getExportContent(item.dataset.logDl);
      const blob = new Blob([exp.data], { type: exp.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "logs-" + Date.now() + "." + exp.ext;
      a.click();
      URL.revokeObjectURL(url);
      el("logs-dl-popover").classList.remove("open");
    });
  }
}

function updateFilterLabel() {
  const parts = [];
  if (logsFilter.level !== "all") parts.push("Level: " + logsFilter.level.toUpperCase());
  if (logsFilter.time !== "all") parts.push(logsFilter.time);
  const text = parts.length ? parts.join(" · ") : "All";
  const lbl = el("logs-filter-label");
  if (lbl) lbl.textContent = "Filter: " + text;
}

function bindLogsPopover(btnId, popId) {
  const btn = el(btnId);
  const pop = el(popId);
  if (!btn || !pop) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = pop.classList.contains("open");
    for (const p of document.querySelectorAll(".popover-menu.open")) p.classList.remove("open");
    pop.classList.toggle("open", !isOpen);
  });
  document.addEventListener("click", (e) => {
    if (!pop.contains(e.target) && !btn.contains(e.target)) pop.classList.remove("open");
  });
}
`;
