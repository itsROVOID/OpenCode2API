// Chat Composer: auto-expanding input, searchable model selector, upload/paste/drag-and-drop, and inference dispatch.
export const WEBUI_CHAT_COMPOSER = `
let chatSelectedModel = "GPT-5.4", chatAvailableModels = [], chatModelsData = {}, chatSelectedEffort = "Medium", chatModelEfforts = {}, chatAbortController = null, chatIsGenerating = false;

function updateChatSendBtn() {
  const btn = el("chat-send-btn"); if (!btn) return;
  const ta = el("chat-textarea");
  const hasContent = Boolean((ta && ta.value.trim().length > 0) || (chatState.mediaStaging && chatState.mediaStaging.length > 0));
  if (chatIsGenerating && !hasContent) {
    btn.disabled = false; btn.title = "Stop generating"; btn.classList.add("chat-stop-btn");
    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  } else {
    btn.classList.remove("chat-stop-btn"); btn.title = "Send message"; btn.disabled = !hasContent && !chatIsGenerating;
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
  }
}

function stopChatGeneration() {
  if (chatAbortController) { chatAbortController.abort(); chatAbortController = null; }
  chatIsGenerating = false; updateChatSendBtn();
}

function persistCurrentDraft() {
  if (typeof saveChatDraft === "function") saveChatDraft(chatState.activeId || "draft", el("chat-textarea")?.value || "", chatState.mediaStaging);
}

function handleChatSendBtnClick() {
  const ta = el("chat-textarea");
  const hasContent = Boolean((ta && ta.value.trim().length > 0) || (chatState.mediaStaging && chatState.mediaStaging.length > 0));
  if (chatIsGenerating && !hasContent) stopChatGeneration(); else sendChatMessage();
}

async function loadChatPlayground() {
  initChatStorage();
  const ctx = getRouterContext();
  chatState.activeId = (ctx.subId && chatState.chats.some((c) => c.id === ctx.subId)) ? ctx.subId : "draft";
  const draft = (typeof loadChatDraft === "function") ? loadChatDraft(chatState.activeId) : { text: "", staging: [] };
  chatState.mediaStaging = draft.staging ? [...draft.staging] : [];
  document.body.classList.add("chat-mode");
  const brand = el("brand"); if (brand) brand.textContent = "Playground";
  renderChatSidebar(); renderChatContent(); fetchChatModels();
  if (typeof syncChatPreviewForActiveChat === "function") syncChatPreviewForActiveChat(chatState.activeId);
}

function renderChatContent() {
  const content = el("content"); if (!content) return;
  const chat = getActiveChat();
  const hasMsgs = Boolean(chat && chat.messages && chat.messages.length > 0);
  content.innerHTML = '<div class="chat-workspace' + (chatPreviewState?.isOpen ? ' has-preview' : '') + '" id="chat-workspace">' +
    '<div class="chat-container' + (hasMsgs ? '' : ' empty-chat') + '" id="chat-container">' +
    '<header class="chat-header" id="chat-header"></header>' +
    '<div class="chat-scroll-area" id="chat-scroll-area"><div class="chat-messages" id="chat-messages"></div></div>' +
    '<div class="chat-composer-wrap"><div class="chat-composer-box" id="chat-composer-box">' +
    '<div class="chat-drop-overlay" id="chat-drop-overlay"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>Drop files or media here</span></div>' +
    '<div class="chat-media-staging" id="chat-media-staging" style="display:none"></div>' +
    '<div class="chat-input-wrap" id="chat-input-wrap"><div class="chat-input-backdrop" id="chat-input-backdrop" aria-hidden="true" style="display:none"></div>' +
    '<div class="chat-textarea is-empty" id="chat-textarea" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="' + (hasMsgs ? 'Ask a follow-up, paste code, or drop files...' : 'Ask anything, paste code, or drop files...') + '"></div></div>' +
    '<div class="chat-composer-bottom"><div class="chat-composer-left">' +
    '<input type="file" id="chat-file-input" multiple style="display:none">' +
    '<button class="chat-upload-btn" id="chat-upload-btn" type="button" title="Attach media or files"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></button>' +
    '<div class="popover-wrap" id="chat-model-wrap"><button class="pill-btn chat-model-combobox" id="chat-model-combobox" type="button">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' +
    '<span id="chat-model-selected">' + escapeHtml(chatSelectedModel) + '</span>' +
    '<span class="chat-model-selected-effort" id="chat-model-selected-effort"' + (chatSelectedEffort ? '' : ' style="display:none"') + '>' + escapeHtml(chatSelectedEffort || "") + '</span>' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<div class="chat-model-popover" id="chat-model-popover"><div class="chat-model-search-wrap"><input class="chat-model-search" id="chat-model-search" placeholder="Search models..."></div>' +
    '<div class="chat-model-list" id="chat-model-list"></div></div>' +
    '<div class="chat-effort-flyout" id="chat-effort-flyout" style="display:none"></div></div></div>' +
    '<button class="chat-send-btn" id="chat-send-btn" type="button" title="Send message"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg></button>' +
    '</div></div><div id="chat-rec-container"></div></div></div>' +
    (typeof renderChatPreviewPanelHtml === "function" ? renderChatPreviewPanelHtml() : "") + '</div>';
  renderChatHeader(); renderChatMessages(); setupComposerEvents();
  if (typeof initChatPreview === "function") initChatPreview();
  if (chatPreviewState?.isOpen) { renderFilePreviewHeader(); renderFilePreviewBody(); }
  const ta = el("chat-textarea");
  if (ta) {
    const d = (typeof loadChatDraft === "function") ? loadChatDraft(chatState.activeId || "draft") : null;
    if (d && d.text && !ta.value) ta.value = d.text;
    autoResizeTextarea(ta);
  }
  updateChatSendBtn();
}

async function fetchChatModels() {
  try {
    const data = await api("/api/debug/models");
    if (data?.models?.length) {
      chatModelsData = {};
      chatAvailableModels = data.models.map((m) => {
        const id = m.model || m.id;
        if (id) chatModelsData[id] = m;
        return id;
      }).filter(Boolean);
      if (!chatAvailableModels.includes(chatSelectedModel)) {
        chatSelectedModel = chatAvailableModels[0];
        const span = el("chat-model-selected"); if (span) span.textContent = chatSelectedModel;
      }
    }
  } catch {}
  if (!chatAvailableModels.length) chatAvailableModels = ["GPT-5.4", "Claude 3.7 Sonnet", "Gemini 2.5 Flash", "DeepSeek-V3", "O3-Mini"];
  chatSelectedEffort = getActiveEffortForModel(chatSelectedModel);
  updateModelComboboxDisplay();
  renderModelList();
}

function updateModelComboboxDisplay() {
  const span = el("chat-model-selected"); if (span) span.textContent = chatSelectedModel;
  const eff = el("chat-model-selected-effort");
  if (eff) { eff.textContent = chatSelectedEffort || ""; eff.style.display = chatSelectedEffort ? "inline" : "none"; }
}

function getModelEfforts(mId) {
  const m = chatModelsData[mId] || {};
  const isR = Boolean(m.metadata?.reasoning || m.reasoning || m.supports_reasoning || m.capabilities?.reasoning?.supported || (m.reasoning_efforts && m.reasoning_efforts.length));
  if (!isR) return null;
  const raw = (m.reasoning_efforts && m.reasoning_efforts.length) ? m.reasoning_efforts : ["minimal", "low", "medium", "high", "xhigh", "max"];
  return raw.map((s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
}

function getActiveEffortForModel(mId) {
  const ef = getModelEfforts(mId); if (!ef || !ef.length) return "";
  return (chatModelEfforts[mId] && ef.includes(chatModelEfforts[mId])) ? chatModelEfforts[mId] : (ef.includes("Medium") ? "Medium" : ef[0]);
}

function hideFlyout() {
  const f = el("chat-effort-flyout"); if (f) { f.style.display = "none"; f.innerHTML = ""; }
  for (const b of document.querySelectorAll(".chat-model-item.hovered")) b.classList.remove("hovered");
}

function showFlyout(mId, btn) {
  const flyout = el("chat-effort-flyout"), pop = el("chat-model-popover"), wrap = el("chat-model-wrap");
  if (!flyout || !pop || !wrap) return;
  const efforts = getModelEfforts(mId); if (!efforts) { hideFlyout(); return; }
  for (const b of document.querySelectorAll(".chat-model-item.hovered")) b.classList.remove("hovered");
  btn.classList.add("hovered");
  const curEffort = getActiveEffortForModel(mId);
  flyout.innerHTML = efforts.map((ef) => '<button class="chat-effort-subitem' + (ef === curEffort ? ' selected' : '') + '" data-sub-effort="' + escapeHtml(ef) + '"><span>' + escapeHtml(ef) + '</span>' + (ef === curEffort ? '<span class="check">✓</span>' : '') + '</button>').join("");
  const popR = pop.getBoundingClientRect(), itemR = btn.getBoundingClientRect(), wrapR = wrap.getBoundingClientRect();
  flyout.style.left = (popR.right - wrapR.left + 6) + "px"; flyout.style.top = (itemR.top - wrapR.top - 4) + "px"; flyout.style.display = "flex";
  for (const sb of flyout.querySelectorAll("[data-sub-effort]")) {
    sb.addEventListener("click", (e) => { e.stopPropagation(); selectChatModel(mId, sb.dataset.subEffort); });
  }
}

function selectChatModel(mId, effort) {
  chatSelectedModel = mId; const efforts = getModelEfforts(mId);
  chatSelectedEffort = efforts ? (chatModelEfforts[mId] = effort || getActiveEffortForModel(mId)) : "";
  updateModelComboboxDisplay();
  hideFlyout(); el("chat-model-popover")?.classList.remove("open"); renderModelList();
}

function renderModelList(filter) {
  const listEl = el("chat-model-list"); if (!listEl) return;
  const q = (filter || "").toLowerCase();
  const filtered = chatAvailableModels.filter((m) => m.toLowerCase().includes(q));
  if (!filtered.length) { listEl.innerHTML = '<div class="empty-state-text" style="padding:12px;font-size:12px">No models match</div>'; return; }
  listEl.innerHTML = filtered.map((m) => {
    const efforts = getModelEfforts(m), isSel = m === chatSelectedModel;
    if (efforts) {
      return '<button class="chat-model-item' + (isSel ? ' selected' : '') + '" data-set-model="' + escapeHtml(m) + '" data-has-effort="true">' +
        '<span class="chat-model-item-name">' + escapeHtml(m) + '</span>' +
        '<span class="chat-model-item-effort">' + escapeHtml(getActiveEffortForModel(m)) + '</span>' +
        '<svg class="chat-model-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button>';
    }
    return '<button class="chat-model-item' + (isSel ? ' selected' : '') + '" data-set-model="' + escapeHtml(m) + '">' +
      '<span class="chat-model-item-name">' + escapeHtml(m) + '</span>' + (isSel ? '<span style="color:#ffffff;font-size:13px;margin-left:auto">✓</span>' : '') + '</button>';
  }).join("");

  for (const btn of listEl.querySelectorAll(".chat-model-item")) {
    const m = btn.dataset.setModel;
    btn.addEventListener("click", () => selectChatModel(m));
    btn.addEventListener("mouseenter", () => btn.dataset.hasEffort ? showFlyout(m, btn) : hideFlyout());
  }
}

function autoResizeTextarea(ta) {
  if (!ta) return;
  ta.style.height = "auto";
  const baseH = el("chat-container")?.classList.contains("empty-chat") ? 60 : 28;
  const h = Math.max(baseH, Math.min(ta.scrollHeight, 200)) + "px";
  ta.style.height = h;
  const wrap = el("chat-input-wrap"); if (wrap) wrap.style.minHeight = h;
}

function setupComposerEvents() {
  const ta = el("chat-textarea");
  const composerBox = el("chat-composer-box");
  if (ta && typeof initChatInput === "function") initChatInput(ta);
  el("chat-send-btn")?.addEventListener("click", () => handleChatSendBtnClick());
  ta?.addEventListener("input", () => { persistCurrentDraft(); updateChatSendBtn(); });
  el("chat-upload-btn")?.addEventListener("click", () => el("chat-file-input")?.click());
  el("chat-file-input")?.addEventListener("change", (e) => { if (e.target.files) handleFilesUpload(Array.from(e.target.files)); e.target.value = ""; });
  if (composerBox) {
    let dc = 0;
    composerBox.addEventListener("dragenter", (e) => { e.preventDefault(); dc++; composerBox.classList.add("drag-over"); });
    composerBox.addEventListener("dragover", (e) => e.preventDefault());
    composerBox.addEventListener("dragleave", () => { dc--; if (dc <= 0) { dc = 0; composerBox.classList.remove("drag-over"); } });
    composerBox.addEventListener("drop", (e) => {
      e.preventDefault(); dc = 0; composerBox.classList.remove("drag-over");
      if (e.dataTransfer?.files) handleFilesUpload(Array.from(e.dataTransfer.files));
    });
  }
  const modelBtn = el("chat-model-combobox");
  const modelPop = el("chat-model-popover");
  const modelSearch = el("chat-model-search");
  const flyout = el("chat-effort-flyout");
  modelBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = modelPop?.classList.contains("open");
    modelPop?.classList.toggle("open", !isOpen);
    if (!isOpen) { renderModelList(); modelSearch?.focus(); } else { hideFlyout(); }
  });
  modelSearch?.addEventListener("input", (e) => { hideFlyout(); renderModelList(e.target.value); });
  flyout?.addEventListener("mouseleave", () => hideFlyout());
  document.addEventListener("click", (e) => {
    if (modelPop && !modelPop.contains(e.target) && !flyout?.contains(e.target) && e.target !== modelBtn) {
      modelPop.classList.remove("open"); hideFlyout();
    }
  });
  const sa = el("chat-scroll-area");
  if (sa) sa.addEventListener("scroll", () => { chatState.isScrolledToBottom = (sa.scrollHeight - sa.scrollTop - sa.clientHeight) <= 60; }, { passive: true });
}

function handleFilesUpload(files) {
  const rem = 100 - chatState.mediaStaging.length;
  if (rem <= 0) { toast("Maximum of 100 files reached", true); return; }
  const toAdd = files.slice(0, rem);
  if (files.length > rem) toast("Limited to 100 files max", true);
  for (const file of toAdd) {
    const key = file.name + '__' + file.size + '__' + file.type + '__' + (file.lastModified || 0);
    if (chatState.mediaStaging.some((m) => m._key === key)) continue;
    const reader = new FileReader();
    reader.onload = (e) => {
      const sizeStr = file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : (file.size / 1024).toFixed(1) + " KB";
      chatState.mediaStaging.push({ _key: key, name: file.name, type: file.type || "application/octet-stream", url: e.target.result, size: sizeStr });
      renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn();
    };
    reader.readAsDataURL(file);
  }
}

function renderMediaStaging() {
  const stagingEl = el("chat-media-staging");
  if (!stagingEl) return;
  const count = chatState.mediaStaging.length;
  if (!count) { stagingEl.innerHTML = ""; stagingEl.style.display = "none"; return; }
  stagingEl.style.display = "flex";
  const clearBtn = count > 10 ? '<button class="chat-clear-all-btn" id="chat-staging-clear" type="button">Clear all (' + count + ')</button>' : '';
  stagingEl.innerHTML = clearBtn + chatState.mediaStaging.map((att, idx) => {
    const isImg = att.type?.startsWith("image/");
    const thumb = isImg
      ? '<img class="chat-media-stage-thumb" src="' + escapeHtml(att.url) + '">'
      : '<div class="chat-media-stage-thumb" style="display:flex;align-items:center;justify-content:center">' + getFileSvgIcon(att.name) + '</div>';
    return '<div class="chat-staged-media-item">' +
      '<div class="chat-staged-content">' + thumb + '<span class="chat-media-stage-name">' + escapeHtml(att.name) + '</span></div>' +
      '<div class="chat-staged-split-overlay"><div class="chat-staged-overlay-preview" data-preview-stage="' + idx + '">Preview</div><div class="chat-staged-overlay-delete" data-del-stage="' + idx + '">Delete</div></div></div>';
  }).join("");

  el("chat-staging-clear")?.addEventListener("click", () => { chatState.mediaStaging = []; renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn(); });
  for (const b of stagingEl.querySelectorAll("[data-del-stage]")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); chatState.mediaStaging.splice(Number(b.dataset.delStage), 1); renderMediaStaging(); persistCurrentDraft(); updateChatSendBtn(); });
  }
  for (const b of stagingEl.querySelectorAll("[data-preview-stage]")) {
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const att = chatState.mediaStaging[Number(b.dataset.previewStage)];
      if (att) (typeof isSupportedPreviewFile === "function" && isSupportedPreviewFile(att)) ? openFilePreview(att) : openLightbox(att);
    });
  }
}

async function sendChatMessage() {
  const ta = el("chat-textarea");
  const text = ta ? ta.value.trim() : "";
  if (!text && !chatState.mediaStaging.length) return;
  if (chatIsGenerating) stopChatGeneration();
  let chat = getActiveChat();
  if (!chat || chat.isDraft || !chat.id) {
    const id = (typeof generateChatId === "function") ? generateChatId() : ("chat_" + Date.now());
    chat = { id, title: text.slice(0, 32) || "New Chat", createdAt: Date.now(), updatedAt: Date.now(), pinned: false, messages: [] };
    chatState.chats.unshift(chat); chatState.activeId = id;
    history.replaceState({ page: "playground", subId: id }, "", (typeof pagePath === "function") ? pagePath("playground", id) : ("/playground/" + encodeURIComponent(id)));
  }
  chat.messages.push({ id: "m_" + Date.now(), role: "user", content: text, timestamp: Date.now(), attachments: [...chatState.mediaStaging] });
  if (chat.title === "New Chat" && text) chat.title = text.slice(0, 32);
  chat.updatedAt = Date.now(); saveChats(); renderChatSidebar(); renderChatHeader();
  chatState.isScrolledToBottom = true; renderChatMessages();
  if (ta) { ta.value = ""; ta.dataset.placeholder = "Ask a follow-up, paste code, or drop files..."; autoResizeTextarea(ta); updateLiveMarkdown(""); }
  if (typeof clearChatDraft === "function") { clearChatDraft(chat.id); clearChatDraft("draft"); }
  chatState.mediaStaging = []; renderMediaStaging();
  chatIsGenerating = true; chatAbortController = new AbortController(); updateChatSendBtn();
  try {
    if (typeof runChatStreamingInference === "function") await runChatStreamingInference(chat);
  } finally {
    chatIsGenerating = false; chatAbortController = null; updateChatSendBtn();
  }
}
`;
