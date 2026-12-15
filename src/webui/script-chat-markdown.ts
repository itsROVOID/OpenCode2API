// Chat markdown formatting, syntax highlighting, flowcharts, checklists, and link preview.
export const WEBUI_CHAT_MARKDOWN = `
function renderAttachmentCard(att) {
  const isImg = att.type && att.type.startsWith("image/");
  const isVid = att.type && att.type.startsWith("video/");
  let iconOrThumb = "";
  if (isImg && att.url) {
    iconOrThumb = '<img class="chat-attachment-thumb" src="' + escapeHtml(att.url) + '">';
  } else if (isVid) {
    iconOrThumb = '<div class="chat-attachment-thumb" style="display:flex;align-items:center;justify-content:center;color:#fff"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>';
  } else {
    iconOrThumb = '<div class="chat-attachment-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--muted)">' + getFileSvgIcon(att.name) + '</div>';
  }
  const isDoc = !isImg && !isVid;
  const sub = isDoc ? ('Document · ' + (typeof getPreviewFileFormat === 'function' ? getPreviewFileFormat(att.name, att.type) : 'FILE')) : (att.size || "");
  return '<div class="chat-attachment-card' + (isDoc ? ' chat-file-card-style' : '') + '" data-preview-att="' + escapeHtml(JSON.stringify(att)) + '">' +
    iconOrThumb +
    '<div class="chat-attachment-info">' +
    '<span class="chat-attachment-name">' + escapeHtml(att.name) + '</span>' +
    '<span class="chat-attachment-size">' + escapeHtml(sub) + '</span>' +
    '</div></div>';
}

function getFileSvgIcon(name) {
  const ext = (name || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  if (["js", "ts", "json", "py", "html", "css"].includes(ext)) return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>';
}

function openLightbox(att) {
  const isImg = att.type && att.type.startsWith("image/");
  const isVid = att.type && att.type.startsWith("video/");
  let content = "";
  if (isImg && att.url) {
    content = '<div class="chat-lightbox-img-wrap"><img class="chat-lightbox-content chat-lightbox-img" id="lightbox-img" src="' + escapeHtml(att.url) + '"></div>';
  } else if (isVid && att.url) {
    content = '<video class="chat-lightbox-content" controls src="' + escapeHtml(att.url) + '"></video>';
  } else {
    content = '<div style="background:var(--surface);padding:32px;border-radius:12px;text-align:center" class="chat-lightbox-content">' +
      '<div style="font-size:36px;margin-bottom:12px">' + getFileSvgIcon(att.name) + '</div>' +
      '<h3>' + escapeHtml(att.name) + '</h3><p style="color:var(--muted)">' + escapeHtml(att.size || "") + '</p></div>';
  }
  const modal = document.createElement("div");
  modal.className = "chat-lightbox";
  modal.innerHTML = '<div class="chat-lightbox-actions">' +
    (att.url ? '<a class="chat-lightbox-icon-btn" href="' + escapeHtml(att.url) + '" download="' + escapeHtml(att.name) + '" title="Download">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></a>' : '') +
    '<button class="chat-lightbox-icon-btn" id="lightbox-close" title="Close">' +
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div>' +
    content;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add("open"));
  const imgEl = modal.querySelector("#lightbox-img");
  if (imgEl && typeof setupLightboxZoom === "function") {
    setupLightboxZoom(imgEl, modal);
  }
  const dismiss = () => {
    modal.classList.remove("open");
    setTimeout(() => modal.remove(), 200);
  };
  modal.querySelector("#lightbox-close")?.addEventListener("click", dismiss);
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("chat-lightbox-img-wrap")) dismiss(); });
}

function highlightCode(raw) {
  let c = escapeHtml(raw);
  c = c.replace(/(\\/\\/.*$|#.*$)/gm, '<span class="tok-comm">$1</span>');
  c = c.replace(/(&quot;[\\s\\S]*?&quot;|&#39;[\\s\\S]*?&#39;|\\\`[\\s\\S]*?\\\`)/g, '<span class="tok-str">$1</span>');
  const kw = "\\\\b(const|let|var|function|return|import|export|from|class|interface|type|extends|if|else|for|while|switch|case|break|try|catch|new|typeof|async|await|def|lambda|print|in|is|not|and|or|None|True|False)\\\\b";
  c = c.replace(new RegExp(kw, "g"), '<span class="tok-kw">$1</span>');
  c = c.replace(/\\b(\\d+(\\.\\d+)?)\\b/g, '<span class="tok-num">$1</span>');
  c = c.replace(/\\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\\s*\\()/g, '<span class="tok-fn">$1</span>');
  return c;
}

function renderMarkdown(md) {
  if (!md) return "";
  let s = md;

  let thoughtsHtml = "";
  s = s.replace(/<think>([\\s\\S]*?)<\\/think>/i, (m, th) => {
    thoughtsHtml = '<div class="chat-thoughts-wrap">' +
      '<button class="chat-thoughts-toggle" type="button">' +
      '<span style="display:inline-flex;align-items:center;gap:6px">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 3 2 5.5 5 7v3h6v-3c3-1.5 5-4 5-7a8 8 0 0 0-8-8z"/><line x1="9" y1="21" x2="15" y2="21"/></svg>' +
      '<span>Thought Process</span></span>' +
      '<svg class="chat-thoughts-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
      '</button><div class="chat-thoughts-content">' + escapeHtml(th.trim()) + '</div></div>';
    return "";
  });

  const codeBlocks = [];
  s = s.replace(/\\\`\\\`\\\`([a-zA-Z0-9_-]*)\\n([\\s\\S]*?)\\\`\\\`\\\`/g, (m, lang, code) => {
    const l = (lang || "").toLowerCase().trim();
    if (l === "flowchart" || l === "mermaid") {
      const flow = escapeHtml(code.trim())
        .replace(/\\[([^\\]]+)\\]/g, '<span class="chat-flow-node">$1</span>')
        .replace(/(──▶|──&gt;|--&gt;|--▶)/g, '<span class="chat-flow-arrow">──▶</span>')
        .replace(/(▼)/g, '<span class="chat-flow-arrow">▼</span>')
        .replace(/(│)/g, '<span class="chat-flow-arrow">│</span>');
      const idx = codeBlocks.length;
      const flowActions = '<div class="chat-flowchart-actions">' +
        '<button class="chat-action-btn chat-chart-copy-btn" type="button" title="Copy flowchart">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
        '<button class="chat-action-btn chat-chart-dl-btn" type="button" title="Download flowchart">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>';
      codeBlocks.push('<div class="chat-flowchart-card"><div class="chat-flowchart-title">' +
        '<div class="chat-flowchart-title-left"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg><span>System Flowchart</span></div>' +
        flowActions + '</div><pre class="mono chat-flowchart-body">' + flow + '</pre></div>');
      return "%%CODEBLOCK_" + idx + "%%";
    }
    const idx = codeBlocks.length;
    const codeActions = '<div class="chat-code-actions">' +
      '<button class="chat-code-copy-btn" type="button" title="Copy code"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span></button>' +
      '<button class="chat-action-btn chat-code-dl-btn" type="button" title="Download code"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button></div>';
    codeBlocks.push('<div class="chat-code-block"><div class="chat-code-header"><span>' + (lang || "code") + '</span>' + codeActions + '</div><pre class="mono"><code>' + highlightCode(code) + '</code></pre></div>');
    return "%%CODEBLOCK_" + idx + "%%";
  });

  s = escapeHtml(s);

  s = s.replace(/(?:^|\\n)((?:\\|.+?\\|(?:\\r?\\n|$))+)/g, (match, tableBlock) => {
    const lines = tableBlock.trim().split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return match;
    let html = '<div class="chat-table-wrap"><table class="chat-md-table">';
    let inBody = false;
    for (let i = 0; i < lines.length; i++) {
      if (/^\\|(?:\\s*:?-+:?\\s*\\|)+$/.test(lines[i])) { inBody = true; continue; }
      const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
      const tag = inBody ? "td" : "th";
      const row = cells.map((c) => '<' + tag + '>' + c + '</' + tag + '>').join("");
      if (!inBody) html += '<thead><tr>' + row + '</tr></thead><tbody>';
      else html += '<tr>' + row + '</tr>';
    }
    if (inBody) html += '</tbody>';
    return html + '</table></div>';
  });

  const chkSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  s = s.replace(/(?:^|\\n)((?:- \\[(?: |x)\\] .*(?:\\r?\\n|$))+)/gi, (m, block) => {
    const items = block.trim().split(/\\r?\\n/).map((line) => {
      const isChecked = /^- \\[x\\] /i.test(line);
      const text = line.replace(/^- \\[(?: |x)\\] /i, "");
      return '<div class="chat-task-item"><span class="chat-checkbox-sq' + (isChecked ? ' checked' : '') + '">' + (isChecked ? chkSvg : '') + '</span><span>' + text + '</span></div>';
    }).join("");
    return '<div class="chat-checklist-card">' + items + '</div>';
  });

  s = s.replace(/^### (.*$)/gim, '<h4 class="chat-h4">$1</h4>');
  s = s.replace(/^## (.*$)/gim, '<h3 class="chat-h3">$1</h3>');
  s = s.replace(/^# (.*$)/gim, '<h2 class="chat-h2">$1</h2>');
  s = s.replace(/^&gt; (.*$)/gim, '<blockquote class="chat-blockquote">$1</blockquote>');
  s = s.replace(/^[*-] (.*$)/gim, '<li class="chat-li">$1</li>');
  s = s.replace(/^\\d+\\. (.*$)/gim, '<li class="chat-li-num">$1</li>');
  s = s.replace(/\\\`([^\\\`]+)\\\`/g, '<code class="mono chat-inline-code">$1</code>');
  s = s.replace(/\\*\\*([^\\*]+)\\*\\*/g, '<strong>$1</strong>');
  s = s.replace(/\\*([^\\*]+)\\*/g, '<em>$1</em>');
  s = s.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a class="chat-md-link" href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/\\n\\n+/g, '<div class="chat-para-break"></div>');
  s = s.replace(/\\n/g, '<br>');

  s = s.replace(/%%CODEBLOCK_(\\d+)%%/g, (m, id) => codeBlocks[Number(id)] || "");
  return thoughtsHtml + s;
}

function stripMarkdown(md) {
  if (!md) return "";
  return md.replace(/<think>[\\s\\S]*?<\\/think>/gi, "")
    .replace(/\\\`\\\`\\\`[a-zA-Z0-9_-]*\\n([\\s\\S]*?)\\\`\\\`\\\`/g, "$1")
    .replace(/\\\`([^\\\`]+)\\\`/g, "$1")
    .replace(/\\*\\*([^\\*]+)\\*\\*/g, "$1")
    .replace(/\\*([^\\*]+)\\*/g, "$1")
    .replace(/^#+\\s+/gm, "")
    .replace(/^>\\s+/gm, "");
}

const CHAT_GREETINGS = [
  "What can I help you with today?",
  "What would you like to build or explore?",
  "What's on your mind today?",
  "How can I assist your workflow?",
  "Ready to code? What are we working on?",
  "Where should we start today?",
];

function getRandomGreeting() {
  return CHAT_GREETINGS[Math.floor(Math.random() * CHAT_GREETINGS.length)];
}

const CHAT_RECS = [
  { cat: "Code Analysis", prompt: "Review my repository architecture and identify bottlenecks" },
  { cat: "Test Generation", prompt: "Write comprehensive unit tests with 80%+ coverage" },
  { cat: "Security Audit", prompt: "Check for hardcoded secrets, injection, and auth bypasses" },
  { cat: "API Design", prompt: "Design a clean RESTful and streaming SSE API pattern" },
  { cat: "System Flowchart", prompt: "Generate a system architecture flowchart in text" },
  { cat: "Optimization", prompt: "Optimize latency budgets and streaming response speed" },
];
let chatRecOffset = 0;

function renderRecItemsHtml(slice) {
  return slice.map((r) => (
    '<div class="chat-rec-item" data-rec-prompt="' + escapeHtml(r.prompt) + '">' +
    '<span class="chat-rec-cat">' + escapeHtml(r.cat) + '</span>' +
    '<span class="chat-rec-prompt">' + escapeHtml(r.prompt) + '</span></div>'
  )).join("");
}

function bindRecItemClicks(container) {
  for (const it of container.querySelectorAll("[data-rec-prompt]")) {
    it.addEventListener("click", () => {
      const ta = el("chat-textarea");
      if (ta) { ta.value = it.dataset.recPrompt; autoResizeTextarea(ta); }
      sendChatMessage();
    });
  }
}

function renderRecommendationsHtml() {
  const slice = CHAT_RECS.slice(chatRecOffset, chatRecOffset + 3);
  return '<div class="chat-recommendations">' +
    '<div class="chat-rec-header"><span>Suggested questions</span>' +
    '<div class="chat-rec-header-actions">' +
    '<button class="chat-rec-refresh-btn" id="chat-rec-refresh" type="button" aria-label="Shuffle suggestions" title="Shuffle suggestions">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></button>' +
    '<button class="chat-rec-dismiss-btn" id="chat-rec-dismiss" type="button" aria-label="Dismiss suggestions" title="Dismiss">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
    '</div></div>' +
    '<div class="chat-rec-list" id="chat-rec-list">' + renderRecItemsHtml(slice) + '</div></div>';
}

function formatMessageTime(ts, durationMs) {
  const d = new Date(ts || Date.now());
  const timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const durStr = durationMs ? " · " + (durationMs >= 1000 ? (durationMs / 1000).toFixed(1) + "s" : durationMs + "ms") : "";
  return timeStr + durStr;
}

function setupLinkPreviewEvents(container) {
  let pop = el("chat-link-preview");
  if (!pop) {
    pop = document.createElement("div");
    pop.id = "chat-link-preview";
    pop.className = "chat-link-preview";
    document.body.appendChild(pop);
  }
  for (const a of container.querySelectorAll(".chat-md-link")) {
    a.addEventListener("mouseenter", () => {
      const href = a.getAttribute("href") || "";
      let host = "";
      try { host = new URL(href).hostname.replace(/^www\\./, ""); } catch { host = href; }
      const fav = getFaviconUrl(href, host);
      const icon = fav ? '<img class="chat-link-preview-favicon" src="' + escapeHtml(fav) + '" onerror="this.remove()">' : '';
      pop.innerHTML = '<div class="chat-link-preview-header">' + icon + '<span>' + escapeHtml(host) + '</span></div>' +
        '<div class="chat-link-preview-title">' + escapeHtml(a.textContent || host) + '</div>' +
        '<div class="chat-link-preview-desc">External link · Click to open resource</div>';
      const rect = a.getBoundingClientRect();
      pop.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - 300)) + "px";
      pop.style.top = (rect.bottom + 8) + "px";
      pop.classList.add("show");
    });
    a.addEventListener("mouseleave", () => pop.classList.remove("show"));
  }
}

function renderChatRecommendations() {
  const wrap = el("chat-rec-container");
  if (!wrap) return;
  wrap.innerHTML = renderRecommendationsHtml();
  bindRecItemClicks(wrap);
  let rot = 0;
  el("chat-rec-refresh")?.addEventListener("click", () => {
    rot += 180;
    const btn = el("chat-rec-refresh");
    if (btn) btn.style.transform = "rotate(" + rot + "deg)";
    const list = el("chat-rec-list");
    if (list) {
      list.classList.add("anim-out");
      setTimeout(() => {
        chatRecOffset = (chatRecOffset + 3) % CHAT_RECS.length;
        list.innerHTML = renderRecItemsHtml(CHAT_RECS.slice(chatRecOffset, chatRecOffset + 3));
        bindRecItemClicks(list);
        list.classList.remove("anim-out");
      }, 150);
    }
  });
  el("chat-rec-dismiss")?.addEventListener("click", () => {
    wrap.style.transition = "opacity 160ms ease";
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.innerHTML = ""; wrap.style.opacity = ""; }, 160);
  });
}
`;
