// Chat View: sidebar, header, message thread, sources accordion, and copy popover.
export const WEBUI_CHAT_VIEW = `
function renderChatItem(c) {
  const isAct = c.id === chatState.activeId;
  const chatIcon = '<svg class="chat-item-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  return '<div class="chat-item' + (isAct ? ' active' : '') + '" data-chat-id="' + c.id + '">' +
    '<div class="chat-item-title">' + chatIcon + '<span>' + escapeHtml(c.title || "Untitled") + '</span></div><div class="chat-actions">' +
    '<button class="chat-act-icon chat-action-rename" title="Rename" data-act="rename"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg></button>' +
    '<button class="chat-act-icon chat-action-pin" title="' + (c.pinned ? 'Unpin' : 'Pin') + '" data-act="pin"><svg width="12" height="12" viewBox="0 0 24 24" fill="' + (c.pinned ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg></button>' +
    '<button class="chat-act-icon chat-action-delete" title="Delete" data-act="delete"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button></div></div>';
}

function getChatTimelineBucket(timestamp) {
  const diff = Date.now() - (timestamp || 0);
  const oneDay = 86400000;
  if (diff < oneDay) return "Today";
  if (diff < 2 * oneDay) return "Yesterday";
  if (diff < 7 * oneDay) return "Previous 7 Days";
  if (diff < 30 * oneDay) return "Previous 30 Days";
  return "Older";
}

function renderChatSidebar() {
  const nav = el("nav");
  if (!nav) return;
  const brand = el("brand"); if (brand) brand.textContent = "Playground";
  const pinned = chatState.chats.filter((c) => c.pinned), unpinned = chatState.chats.filter((c) => !c.pinned);
  const pinnedHtml = pinned.length ? ('<div class="chat-recents-header">Pinned</div><div class="chat-recents-list" id="chat-pinned">' + pinned.map(renderChatItem).join("") + '</div>') : '';
  const groups = { "Today": [], "Yesterday": [], "Previous 7 Days": [], "Previous 30 Days": [], "Older": [] }, order = ["Today", "Yesterday", "Previous 7 Days", "Previous 30 Days", "Older"];
  unpinned.forEach((c) => { const b = getChatTimelineBucket(c.updatedAt); (groups[b] || groups["Older"]).push(c); });

  let recentsHtml = "";
  order.forEach((bucket) => {
    const list = groups[bucket];
    if (!list.length) return;
    const isExp = chatState.timelineExpanded?.[bucket];
    const visible = isExp ? list : list.slice(0, 5);
    const hasMore = list.length > 5;
    recentsHtml += '<div class="chat-timeline-header">' + bucket + '</div><div class="chat-timeline-list">' + visible.map(renderChatItem).join("") + '</div>' +
      (hasMore ? '<button class="chat-timeline-expand chat-expand-btn" data-bucket="' + bucket + '">' + (isExp ? 'Show less' : 'Expand (' + (list.length - 5) + ' more)') + '</button>' : '');
  });

  nav.innerHTML = '<div class="chat-sidebar">' +
    '<button class="chat-new-btn" id="chat-new-btn">' +
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
    '<span>New Chat</span></button>' + pinnedHtml + recentsHtml + '</div>';

  (el("sidebar-back-btn") || el("chat-back-btn"))?.addEventListener("click", () => navigateTo("dashboard"));
  el("chat-new-btn")?.addEventListener("click", () => createNewChat());
  for (const b of nav.querySelectorAll(".chat-timeline-expand")) {
    b.addEventListener("click", () => {
      const bucket = b.dataset.bucket;
      if (!chatState.timelineExpanded) chatState.timelineExpanded = {};
      chatState.timelineExpanded[bucket] = !chatState.timelineExpanded[bucket];
      renderChatSidebar();
    });
  }

  for (const item of nav.querySelectorAll(".chat-item")) {
    const id = item.dataset.chatId;
    item.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b) {
        e.stopPropagation();
        const act = b.dataset.act;
        if (act === "rename") renameChat(id);
        else if (act === "pin") togglePinChat(id);
        else if (act === "delete") deleteChat(id);
        return;
      }
      selectChat(id);
    });
  }
}

function renderChatHeader() {
  const header = el("chat-header");
  if (!header) return;
  const chat = getActiveChat();
  const title = chat ? chat.title : "Playground Chat";
  const updatedText = chat && chat.updatedAt ? "Updated " + formatTimeAgo(chat.updatedAt) : "Updated Just now";
  const hasMessages = Boolean(chat && chat.messages && chat.messages.length > 0);

  const renameHtml = hasMessages ? '<button class="chat-rename-btn" id="chat-rename-btn" title="Rename chat"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg></button>' : '';

  const controlsHtml = hasMessages ? ('<div class="chat-header-right">' +
    '<div class="chat-search-pill' + (chatState.searchQuery ? ' open' : '') + '" id="chat-search-pill"><svg class="chat-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><span class="chat-search-label" id="chat-search-label">Search</span><input class="chat-search-input" id="chat-search-input" placeholder="Search in chat..." value="' + escapeHtml(chatState.searchQuery) + '"></div>' +
    '<div class="popover-wrap chat-export-combobox" id="chat-export-combobox"><button class="chat-export-btn" id="chat-export-btn" type="button" title="Export chat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg><span>Export</span></button><div class="popover-menu" id="chat-export-popover" style="right:0;left:auto;min-width:140px"><button class="popover-item" data-export-fmt="markdown">Markdown</button><button class="popover-item" data-export-fmt="html">HTML</button><button class="popover-item" data-export-fmt="pdf">PDF</button></div></div>' +
    '<div class="popover-wrap"><button class="chat-more-btn" id="chat-more-btn" title="Chat controls"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg></button>' +
    '<div class="popover-menu" id="chat-more-popover" style="right:0;left:auto;min-width:140px">' +
    '<button class="popover-item" id="chat-more-pin"><svg width="13" height="13" viewBox="0 0 24 24" fill="' + (chat && chat.pinned ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg><span>' + (chat && chat.pinned ? 'Unpin Chat' : 'Pin Chat') + '</span></button>' +
    '<button class="popover-item" id="chat-more-delete" style="color:#ef4444"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>Delete Chat</span></button></div></div></div>') : '';

  header.innerHTML = '<div class="chat-header-left">' +
    '<button id="chat-sidebar-toggle-btn" class="chat-header-collapse-btn" aria-label="Toggle sidebar" title="Toggle sidebar">' +
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path></svg></button>' +
    '<div class="chat-header-meta"><div class="chat-title-row"><h2 class="chat-title" id="chat-title">' + escapeHtml(title) + '</h2>' +
    renameHtml + '</div><span class="chat-subtitle">' + escapeHtml(updatedText) + '</span></div></div>' +
    controlsHtml;

  el("chat-sidebar-toggle-btn")?.addEventListener("click", () => {
    if (window.innerWidth <= 768) toggleDrawer();
    else el("sidebar-toggle")?.click();
  });
  el("chat-rename-btn")?.addEventListener("click", () => chat && renameChat(chat.id));

  const searchPill = el("chat-search-pill");
  const searchInp = el("chat-search-input");
  searchPill?.addEventListener("click", (e) => {
    if (e.target !== searchInp) {
      const open = searchPill.classList.toggle("open");
      header.classList.toggle("search-open", open);
      if (open) searchInp?.focus();
    }
  });
  searchInp?.addEventListener("input", (e) => {
    chatState.searchQuery = e.target.value;
    if (typeof highlightChatMatches === "function") highlightChatMatches(chatState.searchQuery);
  });
  searchInp?.addEventListener("blur", () => {
    if (!searchInp.value) { searchPill?.classList.remove("open"); header.classList.remove("search-open"); }
  });

  const exportBtn = el("chat-export-btn");
  const exportPop = el("chat-export-popover");
  exportBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    exportPop?.classList.toggle("open");
  });
  for (const item of header.querySelectorAll("[data-export-fmt]")) {
    item.addEventListener("click", () => {
      exportPop?.classList.remove("open");
      exportChat(item.dataset.exportFmt);
    });
  }

  const moreBtn = el("chat-more-btn");
  const morePop = el("chat-more-popover");
  moreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    morePop?.classList.toggle("open");
  });
  el("chat-more-pin")?.addEventListener("click", () => {
    morePop?.classList.remove("open");
    if (chat) togglePinChat(chat.id);
  });
  el("chat-more-delete")?.addEventListener("click", () => {
    morePop?.classList.remove("open");
    if (chat) deleteChat(chat.id);
  });
  document.addEventListener("click", (e) => {
    if (morePop && !morePop.contains(e.target) && e.target !== moreBtn) morePop.classList.remove("open");
    if (exportPop && !exportPop.contains(e.target) && e.target !== exportBtn) exportPop.classList.remove("open");
  });
}

function formatTimeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  return d < 60 ? "Just now" : d < 3600 ? Math.floor(d / 60) + "m ago" : d < 86400 ? Math.floor(d / 3600) + "h ago" : Math.floor(d / 86400) + "d ago";
}

function downloadTextFile(name, content) {
  const blob = new Blob([content || ""], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function renderChatMessages() {
  const container = el("chat-messages");
  if (!container) return;
  const chat = getActiveChat();
  const hasMessages = Boolean(chat && chat.messages && chat.messages.length > 0);
  const chatBox = el("chat-container");
  if (chatBox) chatBox.classList.toggle("empty-chat", !hasMessages);
  if (!hasMessages) {
    container.innerHTML = '<div class="chat-empty-state"><div class="chat-empty-title">' + escapeHtml(getRandomGreeting()) + '</div></div>';
    renderChatRecommendations();
    return;
  }
  const recC = el("chat-rec-container");
  if (recC) recC.innerHTML = "";
  let msgs = chat.messages;
  if (chatState.searchQuery) {
    const q = chatState.searchQuery.toLowerCase();
    msgs = msgs.filter((m) => (m.content || "").toLowerCase().includes(q));
  }
  container.innerHTML = msgs.map((m, idx) => {
    const isUser = m.role === "user";
    const attachmentsHtml = (m.attachments && m.attachments.length)
      ? '<div class="chat-attachments-row">' + m.attachments.map(renderAttachmentCard).join("") + '</div>'
      : '';
    const formattedContent = renderMarkdown(m.content);
    const processHtml = !isUser
      ? (m.isLive && m.liveProcessState
          ? (typeof renderLiveProcessHtml === "function" ? renderLiveProcessHtml(m.liveProcessState) : "")
          : (m.processItems?.length && typeof renderProcessAccordionHtml === "function" ? renderProcessAccordionHtml(m.processItems) : ""))
      : "";
    const sources = m.sources || (!isUser ? extractSources(m.content) : []);
    const sourcesHtml = (!isUser && sources.length) ? renderSourcesAccordion(sources, idx) : '';
    const metaStr = (!isUser) ? '<span class="chat-msg-meta">' + escapeHtml(formatMessageTime(m.timestamp, m.durationMs)) + '</span>' : '';

    const userFooterHtml = '<div class="chat-msg-footer">' +
      '<button class="chat-btn-action chat-copy-user-btn" data-copy-text="' + escapeHtml(m.content) + '" title="Copy"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '<button class="chat-btn-action chat-revert-btn" data-revert-idx="' + idx + '" title="Revert to this message"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg></button></div>';

    const aiCopyHtml = '<div class="chat-msg-actions">' +
      '<div class="popover-wrap">' +
      '<button class="chat-btn-action chat-copy-ai-btn" data-menu-id="copy-menu-' + idx + '" title="Copy response"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '<div class="popover-menu chat-copy-menu" id="copy-menu-' + idx + '" style="bottom:100%;top:auto;min-width:140px">' +
      '<button class="popover-item" data-copy-raw="' + escapeHtml(stripMarkdown(m.content)) + '">Copy Raw (TXT)</button>' +
      '<button class="popover-item" data-copy-md="' + escapeHtml(m.content) + '">Copy Markdown</button>' +
      '</div></div>' + metaStr + '</div>';

    return '<div class="chat-msg ' + m.role + '" id="msg-' + idx + '">' +
      attachmentsHtml +
      '<div class="chat-bubble">' + (isUser ? formattedContent : ('<div class="chat-process-wrap">' + processHtml + '</div><div class="chat-msg-body">' + formattedContent + '</div>')) + '</div>' +
      (isUser ? userFooterHtml : (!m.isLive ? (aiCopyHtml + sourcesHtml) : "")) +
      '</div>';
  }).join("");

  bindChatMessagesEvents(container);
  const scrollArea = el("chat-scroll-area") || container;
  if (chatState.isScrolledToBottom !== false) scrollArea.scrollTop = scrollArea.scrollHeight;
  if (typeof renderMessageJumpTicks === "function") renderMessageJumpTicks();
}

function bindChatMessagesEvents(container) {
  for (const b of container.querySelectorAll("[data-copy-text]")) b.addEventListener("click", () => copyToClipboard(b.dataset.copyText, "message"));
  for (const b of container.querySelectorAll(".chat-copy-ai-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); el(b.dataset.menuId)?.classList.toggle("open"); });
  for (const it of container.querySelectorAll("[data-copy-raw]")) it.addEventListener("click", () => { it.closest(".popover-menu")?.classList.remove("open"); copyToClipboard(it.dataset.copyRaw, "raw text"); });
  for (const it of container.querySelectorAll("[data-copy-md]")) it.addEventListener("click", () => { it.closest(".popover-menu")?.classList.remove("open"); copyToClipboard(it.dataset.copyMd, "markdown"); });
  for (const b of container.querySelectorAll(".chat-code-copy-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-code-block")?.querySelector("code")?.innerText; if (c) copyToClipboard(c, "code"); });
  for (const b of container.querySelectorAll(".chat-code-dl-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const blk = b.closest(".chat-code-block"), c = blk?.querySelector("code")?.innerText || "", l = (blk?.querySelector(".chat-code-header span")?.innerText || "txt").toLowerCase(); downloadTextFile("snippet." + (l === "code" ? "txt" : l), c); });
  for (const b of container.querySelectorAll(".chat-chart-copy-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const t = b.closest(".chat-flowchart-card")?.querySelector(".chat-flowchart-body")?.innerText; if (t) copyToClipboard(t, "flowchart"); });
  for (const b of container.querySelectorAll(".chat-chart-dl-btn")) b.addEventListener("click", (e) => { e.stopPropagation(); const t = b.closest(".chat-flowchart-card")?.querySelector(".chat-flowchart-body")?.innerText; if (t) downloadTextFile("flowchart.txt", t); });
  if (typeof bindChatProcessEvents === "function") bindChatProcessEvents(container);
  for (const tg of container.querySelectorAll(".chat-thoughts-toggle")) tg.addEventListener("click", () => { tg.classList.toggle("open"); tg.nextElementSibling?.classList.toggle("open"); });
  for (const b of container.querySelectorAll("[data-revert-idx]")) b.addEventListener("click", () => {
    const idx = Number(b.dataset.revertIdx);
    showModal({
      title: "Revert to message",
      bodyHtml: '<p style="color:var(--muted)">Are you sure you want to revert to this message? Subsequent messages will be removed.</p>',
      confirmText: "Revert",
      onConfirm: () => revertToMessage(chatState.activeId, idx),
    });
  });
  for (const tg of container.querySelectorAll("[data-toggle-sources]")) tg.addEventListener("click", () => {
    const box = el(tg.dataset.toggleSources);
    if (box) { const isClosed = box.style.display === "none"; box.style.display = isClosed ? "flex" : "none"; tg.classList.toggle("open", isClosed); }
  });
  for (const cd of container.querySelectorAll("[data-preview-att]")) cd.addEventListener("click", () => {
    try {
      const att = JSON.parse(cd.dataset.previewAtt);
      if (typeof isSupportedPreviewFile === "function" && isSupportedPreviewFile(att)) openFilePreview(att);
      else openLightbox(att);
    } catch {}
  });
  for (const sp of container.querySelectorAll(".chat-source-pill")) {
    const h = sp.getAttribute("href") || "";
    if (!h.startsWith("http") && h !== "#") {
      sp.addEventListener("click", (e) => {
        e.preventDefault();
        if (typeof openFilePreview === "function") openFilePreview({ name: sp.textContent.trim(), content: "# " + sp.textContent.trim() + "\\n\\nSource reference: " + h });
      });
    }
  }
  if (typeof setupLinkPreviewEvents === "function") setupLinkPreviewEvents(container);
}
`;
