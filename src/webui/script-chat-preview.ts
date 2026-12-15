// Chat File Preview Panel: document and raw viewer, line numbers, split dropdown, and fullscreen mode.
export const WEBUI_CHAT_PREVIEW = `
const chatPreviewState = {
  isOpen: false,
  file: null,
  mode: "preview",
  isFullscreen: false,
};
const chatPreviewByChat = {};

function getPreviewFileFormat(filename, type) {
  const ext = (filename || "").split(".").pop().toLowerCase();
  if (["md", "markdown"].includes(ext)) return "MD";
  if (ext === "pdf" || (type && type.includes("pdf"))) return "PDF";
  if (["html", "htm", "svg"].includes(ext)) return "HTML";
  if (["csv", "tsv"].includes(ext)) return "CSV";
  if (["json"].includes(ext)) return "JSON";
  if (["js", "jsx", "ts", "tsx", "py", "sh", "css", "yaml", "yml", "sql", "rs", "go"].includes(ext)) return ext.toUpperCase();
  return "TXT";
}

function isSupportedPreviewFile(file) {
  if (!file) return false;
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (type.startsWith("image/") || type.startsWith("video/")) return false;
  const exts = ["md", "markdown", "txt", "log", "pdf", "html", "htm", "csv", "tsv", "json", "js", "jsx", "ts", "tsx", "py", "css", "yaml", "yml", "sh", "sql", "rs", "go", "env", "conf"];
  return exts.some((e) => name.endsWith("." + e)) || type.includes("text") || type.includes("pdf") || type.includes("json");
}

function decodeBase64Utf8(b64) {
  try {
    const binStr = atob(b64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    try { return atob(b64); } catch { return ""; }
  }
}

function extractFileContent(file) {
  if (file.content) return file.content;
  if (!file.url) return "";
  const comma = file.url.indexOf(",");
  if (comma === -1) return "";
  const meta = file.url.slice(0, comma);
  const data = file.url.slice(comma + 1);
  if (meta.includes(";base64")) {
    return decodeBase64Utf8(data);
  }
  try {
    return decodeURIComponent(data);
  } catch {
    return data;
  }
}

function openFilePreview(file, preferredMode) {
  if (!file) return;
  chatPreviewState.file = { ...file };
  chatPreviewState.isOpen = true;
  chatPreviewState.mode = preferredMode || "preview";
  const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
  chatPreviewByChat[curId] = { isOpen: true, file: { ...file }, mode: chatPreviewState.mode };
  const panel = el("chat-preview-panel");
  const workspace = el("chat-workspace");
  if (panel) {
    panel.classList.add("open");
    workspace?.classList.add("has-preview");
    renderFilePreviewHeader();
    renderFilePreviewBody();
    if (typeof setSegmentedVal === "function") setSegmentedVal("chat-preview-mode", chatPreviewState.mode);
  }
}

function closeFilePreview() {
  chatPreviewState.isOpen = false;
  const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
  if (chatPreviewByChat[curId]) chatPreviewByChat[curId].isOpen = false;
  const panel = el("chat-preview-panel");
  const workspace = el("chat-workspace");
  if (panel) {
    panel.classList.remove("open");
    workspace?.classList.remove("has-preview");
  }
  if (chatPreviewState.isFullscreen) togglePreviewFullscreen();
}

function syncChatPreviewForActiveChat(chatId) {
  const key = chatId || "draft";
  const saved = chatPreviewByChat[key];
  if (saved && saved.isOpen && saved.file) {
    chatPreviewState.file = { ...saved.file };
    chatPreviewState.mode = saved.mode || "preview";
    chatPreviewState.isOpen = true;
    const panel = el("chat-preview-panel");
    const workspace = el("chat-workspace");
    if (panel) {
      panel.classList.add("open");
      workspace?.classList.add("has-preview");
      renderFilePreviewHeader();
      renderFilePreviewBody();
      if (typeof setSegmentedVal === "function") setSegmentedVal("chat-preview-mode", chatPreviewState.mode);
    }
  } else {
    closeFilePreview();
  }
}

function togglePreviewFullscreen() {
  chatPreviewState.isFullscreen = !chatPreviewState.isFullscreen;
  document.body.classList.toggle("chat-preview-fullscreen", chatPreviewState.isFullscreen);
  const btn = el("chat-preview-fullscreen-btn");
  if (btn) {
    btn.blur();
    btn.setAttribute("title", chatPreviewState.isFullscreen ? "Exit Fullscreen" : "Fullscreen");
    btn.innerHTML = chatPreviewState.isFullscreen
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h6v6m10-10h-6V4m0 16v-6h6M10 4v6H4"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }
  setTimeout(() => updateSegmentedThumb("chat-preview-mode"), 100);
}

function renderFilePreviewHeader() {
  const f = chatPreviewState.file;
  if (!f) return;
  const titleEl = el("chat-preview-title");
  const fmtEl = el("chat-preview-format");
  const fmt = getPreviewFileFormat(f.name, f.type);
  if (titleEl) titleEl.textContent = f.name || "Untitled";
  if (fmtEl) fmtEl.textContent = fmt;
}

function renderFilePreviewBody() {
  const body = el("chat-preview-body");
  const f = chatPreviewState.file;
  if (!body || !f) return;
  const fmt = getPreviewFileFormat(f.name, f.type);
  const rawText = extractFileContent(f);

  if (chatPreviewState.mode === "raw") {
    const lines = (rawText || f.content || "").split("\\n");
    const gutterHtml = lines.map((_, i) => '<div>' + (i + 1) + '</div>').join("");
    const codeHtml = lines.map((line) => '<div>' + (highlightCode(line) || "&nbsp;") + '</div>').join("");
    body.innerHTML = '<div class="chat-preview-ide"><div class="chat-preview-gutter">' + gutterHtml + '</div>' +
      '<div class="chat-preview-code-wrap mono"><code>' + codeHtml + '</code></div></div>';
    return;
  }

  if (fmt === "HTML") {
    const safeHtml = rawText || '<p style="color:#888;font-family:sans-serif;padding:20px">No HTML content</p>';
    body.innerHTML = '<iframe class="chat-preview-iframe" sandbox="allow-same-origin" srcdoc="' + escapeHtml(safeHtml) + '"></iframe>';
    return;
  }

  if (fmt === "PDF" && f.url && f.url.startsWith("data:application/pdf")) {
    body.innerHTML = '<iframe class="chat-preview-iframe" src="' + escapeHtml(f.url) + '" title="' + escapeHtml(f.name) + '"></iframe>';
    return;
  }

  if (fmt === "CSV") {
    const lines = (rawText || "").trim().split(/\\r?\\n/).map((l) => l.split(/,|\\t/).map((c) => c.trim()));
    if (lines.length > 0) {
      const header = lines[0].map((c) => '<th>' + escapeHtml(c) + '</th>').join("");
      const rows = lines.slice(1).map((r) => '<tr>' + r.map((c) => '<td>' + escapeHtml(c) + '</td>').join("") + '</tr>').join("");
      body.innerHTML = '<div class="chat-table-wrap"><table class="chat-md-table"><thead><tr>' + header + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      return;
    }
  }

  const contentToRender = rawText || f.content || "# " + (f.name || "Untitled") + "\\n\\nNo file content available to preview.";
  body.innerHTML = '<div class="chat-preview-doc">' + renderMarkdown(contentToRender) + '</div>';
}

function copyPreviewAsMarkdown() {
  const f = chatPreviewState.file;
  if (!f) return;
  const content = extractFileContent(f) || f.content || "";
  copyToClipboard(content, "file markdown");
}

function downloadPreviewFormat(fmt) {
  const f = chatPreviewState.file;
  if (!f) return;
  const raw = extractFileContent(f) || f.content || "";
  const baseName = (f.name || "document").replace(/\\.[^/.]+$/, "");
  if (fmt === "markdown") {
    downloadBlob(raw, baseName + ".md", "text/markdown");
  } else if (fmt === "txt") {
    downloadBlob(stripMarkdown(raw), baseName + ".txt", "text/plain");
  } else if (fmt === "html") {
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtml(f.name) + '</title>' +
      '<style>body{background:#111;color:#eee;font-family:sans-serif;max-width:800px;margin:30px auto;padding:0 20px;line-height:1.6}' +
      'table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:8px 12px}pre{background:#181818;padding:12px;border-radius:8px}</style></head><body>' +
      renderMarkdown(raw) + '</body></html>';
    downloadBlob(html, baseName + ".html", "text/html");
  } else if (fmt === "pdf") {
    const pwin = window.open("", "_blank");
    if (pwin) {
      pwin.document.write('<!DOCTYPE html><html><head><title>' + escapeHtml(f.name) + '</title><style>body{font-family:sans-serif;padding:24px;line-height:1.6}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:8px}</style></head><body>' + renderMarkdown(raw) + '</body></html>');
      pwin.document.close();
      pwin.focus();
      pwin.print();
    } else {
      window.print();
    }
  }
}

function initChatPreview() {
  const eyeIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const codeIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  const segSlot = el("chat-preview-seg-slot");
  if (segSlot) {
    segSlot.innerHTML = renderSegmented("chat-preview-mode", [
      { value: "preview", html: eyeIcon },
      { value: "raw", html: codeIcon },
    ], "preview");
    bindSegmented("chat-preview-mode", (val) => {
      chatPreviewState.mode = val;
      const curId = (typeof chatState !== "undefined" && chatState?.activeId) ? chatState.activeId : "draft";
      if (chatPreviewByChat[curId]) chatPreviewByChat[curId].mode = val;
      renderFilePreviewBody();
    });
  }

  el("chat-preview-copy-btn")?.addEventListener("click", copyPreviewAsMarkdown);

  const dlToggle = el("chat-preview-dl-toggle");
  const dlMenu = el("chat-preview-dl-menu");
  dlToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    dlMenu?.classList.toggle("open");
  });
  dlMenu?.querySelectorAll("[data-dl-fmt]")?.forEach((btn) => {
    btn.addEventListener("click", () => {
      dlMenu?.classList.remove("open");
      downloadPreviewFormat(btn.dataset.dlFmt);
    });
  });
  document.addEventListener("click", (e) => {
    if (dlMenu && !dlMenu.contains(e.target) && e.target !== dlToggle) dlMenu.classList.remove("open");
  });

  el("chat-preview-fullscreen-btn")?.addEventListener("click", togglePreviewFullscreen);
  el("chat-preview-close-btn")?.addEventListener("click", closeFilePreview);
}

function renderChatPreviewPanelHtml() {
  return '<aside class="chat-preview-panel' + (chatPreviewState?.isOpen ? ' open' : '') + '" id="chat-preview-panel">' +
    '<header class="chat-preview-header">' +
    '<div class="chat-preview-header-left">' +
    '<div id="chat-preview-seg-slot"></div>' +
    '<div class="chat-preview-title-wrap">' +
    '<span class="chat-preview-title" id="chat-preview-title">Preview</span>' +
    '<span class="chat-preview-format-badge" id="chat-preview-format">MD</span>' +
    '</div></div>' +
    '<div class="chat-preview-header-right">' +
    '<div class="chat-preview-action-group">' +
    '<button class="chat-preview-copy-btn" id="chat-preview-copy-btn" type="button" title="Copy as Markdown">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
    '<button class="chat-preview-dl-toggle" id="chat-preview-dl-toggle" type="button" title="Download options">' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<div class="popover-menu chat-preview-dl-menu" id="chat-preview-dl-menu" style="right:0;left:auto;min-width:140px">' +
    '<div class="chat-preview-dl-header">Download as</div>' +
    '<button class="popover-item" data-dl-fmt="markdown">Markdown</button>' +
    '<button class="popover-item" data-dl-fmt="pdf">PDF</button>' +
    '<button class="popover-item" data-dl-fmt="txt">TXT</button>' +
    '<button class="popover-item" data-dl-fmt="html">HTML</button></div></div>' +
    '<button class="chat-preview-icon-btn" id="chat-preview-fullscreen-btn" type="button" title="Fullscreen">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg></button>' +
    '<button class="chat-preview-icon-btn" id="chat-preview-close-btn" type="button" title="Close Preview">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div></header>' +
    '<div class="chat-preview-body" id="chat-preview-body"></div>' +
    '</aside>';
}
`;
