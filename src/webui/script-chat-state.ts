// AI Chat State: persistence, session CRUD, pinning, revert, and Markdown/HTML/PDF exporters.
export const WEBUI_CHAT_STATE = `
const chatState = {
  chats: [],
  activeId: "",
  recentsExpanded: false,
  timelineExpanded: {},
  searchQuery: "",
  mediaStaging: [],
  activeLightbox: null,
};

function generateChatId() {
  return Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 6);
}

function initChatStorage() {
  try {
    const raw = localStorage.getItem("opencode_chat_threads_v1");
    if (raw) chatState.chats = JSON.parse(raw);
  } catch {}
  if (!Array.isArray(chatState.chats)) chatState.chats = [];
  chatState.chats = chatState.chats.filter((c) => c.title !== "Pro AI components showcase" && !c.messages?.some((m) => m.id?.startsWith("m_demo_")));
  const lastActive = localStorage.getItem("opencode_active_chat_id");
  chatState.activeId = (lastActive && chatState.chats.some((c) => c.id === lastActive))
    ? lastActive
    : (chatState.chats[0]?.id || "draft");
}

function saveChats() {
  try {
    localStorage.setItem("opencode_chat_threads_v1", JSON.stringify(chatState.chats));
    localStorage.setItem("opencode_active_chat_id", chatState.activeId);
  } catch {}
}

function saveChatDraft(chatId, text, staging) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    all[k] = { text: text || "", staging: Array.isArray(staging) ? staging : [] };
    localStorage.setItem("opencode_chat_drafts_v1", JSON.stringify(all));
  } catch {}
}

function loadChatDraft(chatId) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    return all[k] || { text: "", staging: [] };
  } catch { return { text: "", staging: [] }; }
}

function clearChatDraft(chatId) {
  try {
    const k = chatId || "draft";
    const all = JSON.parse(localStorage.getItem("opencode_chat_drafts_v1") || "{}");
    delete all[k];
    localStorage.setItem("opencode_chat_drafts_v1", JSON.stringify(all));
  } catch {}
}

function getActiveChat() {
  if (chatState.activeId === "draft" || !chatState.activeId) {
    return { id: "", title: "New Chat", messages: [], pinned: false, isDraft: true };
  }
  let found = chatState.chats.find((c) => c.id === chatState.activeId);
  if (!found) {
    found = chatState.chats[0];
    if (found) chatState.activeId = found.id;
    else return { id: "", title: "New Chat", messages: [], pinned: false, isDraft: true };
  }
  return found;
}

function createNewChat() {
  chatState.activeId = "draft";
  const draft = loadChatDraft("draft");
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  const target = (typeof pagePath === "function") ? pagePath("playground") : "/playground";
  if (location.pathname !== target) {
    history.pushState({ page: "playground" }, "", target);
  }
  renderChatSidebar();
  renderChatContent();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat("draft");
}

function selectChat(id) {
  chatState.activeId = id;
  const draft = loadChatDraft(id);
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  saveChats();
  const path = (typeof pagePath === "function") ? pagePath("playground", id) : ("/playground/" + encodeURIComponent(id));
  if (location.pathname !== path) {
    history.pushState({ page: "playground", subId: id }, "", path);
  }
  renderChatSidebar();
  renderChatContent();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat(id);
}

function renameChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  const currentTitle = chat.title || "Untitled";
  showModal({
    title: "Rename Chat",
    bodyHtml: '<div class="field"><label>Chat Title</label><input id="modal-chat-rename" value="' + escapeHtml(currentTitle) + '"></div>',
    confirmText: "Save",
    onConfirm: () => {
      const input = el("modal-chat-rename");
      if (input) {
        const val = input.value.trim();
        if (val) {
          chat.title = val;
          chat.updatedAt = Date.now();
          saveChats();
          renderChatSidebar();
          renderChatHeader();
        }
      }
    },
  });
}

function togglePinChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  chat.pinned = !chat.pinned;
  saveChats();
  renderChatSidebar();
  toast(chat.pinned ? "Chat pinned" : "Chat unpinned");
}

function deleteChat(id) {
  const chat = chatState.chats.find((c) => c.id === id);
  if (!chat) return;
  showModal({
    title: "Delete Chat",
    bodyHtml: '<p style="color:var(--muted)">Are you sure you want to delete &ldquo;' + escapeHtml(chat.title) + '&rdquo;? This cannot be undone.</p>',
    confirmText: "Delete",
    onConfirm: () => {
      chatState.chats = chatState.chats.filter((c) => c.id !== id); clearChatDraft(id);
      if (chatState.chats.length === 0) {
        createNewChat();
      } else {
        if (chatState.activeId === id) {
          chatState.activeId = chatState.chats[0].id;
          const p = (typeof pagePath === "function") ? pagePath("playground", chatState.activeId) : ("/playground/" + encodeURIComponent(chatState.activeId));
          history.replaceState({ page: "playground", subId: chatState.activeId }, "", p);
        }
        saveChats();
        renderChatSidebar();
        renderChatContent();
      }
      toast("Chat deleted");
    },
  });
}

function revertToMessage(chatId, messageIndex) {
  const chat = chatState.chats.find((c) => c.id === chatId);
  if (!chat || !chat.messages[messageIndex]) return;
  const targetMsg = chat.messages[messageIndex];
  const composerInput = el("chat-textarea");
  if (composerInput) {
    composerInput.value = targetMsg.content || "";
    autoResizeTextarea(composerInput);
  }
  chatState.mediaStaging = Array.isArray(targetMsg.attachments) ? JSON.parse(JSON.stringify(targetMsg.attachments)) : [];
  renderMediaStaging();
  chat.messages = chat.messages.slice(0, messageIndex);
  chat.updatedAt = Date.now();
  saveChats();
  renderChatMessages();
  if (composerInput) autoResizeTextarea(composerInput);
  toast("Reverted to previous message");
}

function extractSources(text) {
  const sources = [];
  const urlRegex = /https?:\\/\\/[^\\s)"]+/g;
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    try {
      const url = match[0].replace(/[.,;:!?]+$/, "");
      const host = new URL(url).hostname.replace(/^www\\./, "");
      if (host === "opencode.ai" || host.endsWith(".opencode.ai") || host === "localhost" || host === "127.0.0.1") continue;
      if (!sources.some((s) => s.url === url)) {
        sources.push({ title: host, url, type: "web" });
      }
    } catch {}
  }
  const fileRegex = /(?:file:\\/\\/|src\\/|[a-zA-Z0-9_-]+\\/)[a-zA-Z0-9_.-]+\\.[a-z]{2,4}/g;
  while ((match = fileRegex.exec(text)) !== null) {
    const fn = match[0].split("/").pop();
    if (!sources.some((s) => s.title === fn)) {
      sources.push({ title: fn, url: match[0], type: "file" });
    }
  }
  return sources;
}

function exportChat(format) {
  const chat = getActiveChat();
  if (!chat) return;
  const safeTitle = (chat.title || "chat").replace(/[^a-zA-Z0-9_-]/g, "_");
  if (format === "markdown") {
    let md = "# " + chat.title + "\\n\\n";
    for (const msg of chat.messages) {
      md += "### " + (msg.role === "user" ? "User" : "Assistant") + "\\n\\n" + msg.content + "\\n\\n";
      if (msg.attachments && msg.attachments.length) {
        md += "**Attachments:** " + msg.attachments.map((a) => a.name).join(", ") + "\\n\\n";
      }
    }
    downloadBlob(md, safeTitle + ".md", "text/markdown");
  } else if (format === "html") {
    let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtml(chat.title) + '</title>' +
      '<style>body{background:#121212;color:#f4f4f4;font-family:sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;}' +
      '.msg{margin-bottom:24px;padding:16px;border-radius:12px;background:#1e1e1e;}' +
      '.user{background:#282828;}.role{font-size:12px;text-transform:uppercase;color:#888;margin-bottom:8px;font-weight:bold;}' +
      'pre{background:#111;padding:12px;border-radius:8px;overflow:auto;}code{font-family:monospace;}</style></head><body>' +
      '<h1>' + escapeHtml(chat.title) + '</h1>';
    for (const msg of chat.messages) {
      html += '<div class="msg ' + escapeHtml(msg.role) + '"><div class="role">' + escapeHtml(msg.role) + '</div><div>' +
        escapeHtml(msg.content).replace(/\\n/g, "<br>") + '</div></div>';
    }
    html += '</body></html>';
    downloadBlob(html, safeTitle + ".html", "text/html");
  } else if (format === "pdf") {
    window.print();
  }
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type: type + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast("Exported " + filename);
}
`;
