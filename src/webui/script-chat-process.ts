// Chat Process: real-time tool execution, text shimmer, consecutive tool grouping, and thought process accordion.
export const WEBUI_CHAT_PROCESS = `
const SHIMMER_MESSAGES = [
  "Creating out of passion", "Synthesizing thoughts", "Connecting the dots", "Designing solution",
  "Pondering the architecture", "Analyzing context", "Formulating response", "Crafting logic",
  "Brewing ideas", "Sculpting thoughts", "Exploring possibilities", "Gathering intelligence",
  "Navigating knowledge graph", "Iterating on code", "Refining solution", "Piecing it together"
];

function getRandomShimmerMessage() {
  return SHIMMER_MESSAGES[Math.floor(Math.random() * SHIMMER_MESSAGES.length)];
}

function formatProcessDuration(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000)), hrs = Math.floor(s / 3600), mins = Math.floor((s % 3600) / 60), secs = s % 60;
  return hrs > 0 ? hrs + "h " + mins + "m " + secs + "s" : mins > 0 ? mins + "m " + secs + "s" : secs + "s";
}

function groupProcessItems(items) {
  if (!items || !items.length) return [];
  const result = []; let buffer = [];
  const flush = () => {
    if (!buffer.length) return;
    if (buffer.length === 1) { result.push(buffer[0]); }
    else {
      const allCmds = buffer.every((it) => it.type === "command"), anyRun = buffer.some((it) => it.status === "running");
      const verb = anyRun ? "Running" : "Ran", noun = allCmds ? "commands" : "tools";
      result.push({ type: "tool_group", name: verb + " " + buffer.length + " " + noun, items: [...buffer], status: anyRun ? "running" : "done" });
    }
    buffer = [];
  };
  for (const it of items) { if (it.type === "thought") { flush(); result.push(it); } else { buffer.push(it); } }
  flush(); return result;
}

function getProcessIconSvg(type) {
  if (type === "command") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><polyline points="7 13 9.5 15 7 17"/></svg>';
  if (type === "search") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  if (type === "thought") return '<svg class="chat-thought-atom-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(90 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(150 12 12)"/></svg>';
  return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
}

function renderProcessItemHtml(item) {
  if (item.type === "thought") {
    const durStr = item.durationMs ? (" " + formatProcessDuration(item.durationMs)) : (item.desc ? (" " + item.desc) : "");
    return '<div class="chat-thought-item">' + getProcessIconSvg("thought") + '<span>Thought' + escapeHtml(durStr) + '</span></div>';
  }
  if (item.type === "tool_group") {
    const chev = '<svg class="chat-tool-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
    return '<div class="chat-tool-group open"><button class="chat-tool-group-header" type="button"><span class="chat-tool-icon">' + getProcessIconSvg("command") + '</span><span class="chat-tool-label">' + escapeHtml(item.name) + '</span>' + chev + '</button><div class="chat-tool-sublist">' + item.items.map(renderProcessItemHtml).join("") + '</div></div>';
  }
  const isRunning = item.status === "running";
  const verb = item.type === "command" ? (isRunning ? "Running command" : "Ran command") : (isRunning ? ("Running " + (item.name || "tool")) : ("Ran " + (item.name || "tool")));
  const chevronSvg = item.detail ? '<svg class="chat-tool-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>' : '';
  const detailCode = item.detail ? ('<div class="chat-tool-code" style="display:none">' + escapeHtml(item.detail) + '</div>') : '';
  return '<div class="chat-tool-card' + (item.detail ? ' has-detail' : '') + '"><button class="chat-tool-header" type="button"><div class="chat-tool-header-left"><span class="chat-tool-icon">' + getProcessIconSvg(item.type) + '</span><span class="chat-tool-label">' + escapeHtml(verb) + '</span>' + (item.desc ? ('<span class="chat-tool-desc">' + escapeHtml(item.desc) + '</span>') : '') + '</div>' + chevronSvg + '</button>' + detailCode + '</div>';
}

function renderLiveProcessHtml(procState) {
  if (!procState) return "";
  let html = '<div class="chat-process-container">';
  if (procState.shimmerMessage) {
    const logoSvg = '<svg width="15" height="15" viewBox="0 0 256 256" fill="currentColor" class="chat-live-status-logo"><g transform="translate(-12.42 -12.42) scale(1.097)"><path d="M 16.713 140.619 A 112.000 112.000 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112.000 112.000 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112.000 112.000 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112.000 112.000 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="currentColor" fill-rule="evenodd"/></g></svg>';
    const timerStr = formatProcessDuration(procState.elapsedMs || 0);
    html += '<div class="chat-live-status"><span class="chat-live-status-icon">' + logoSvg + '</span><span class="chat-shimmer-text">' + escapeHtml(procState.shimmerMessage) + '</span><span class="chat-live-status-timer">' + escapeHtml(timerStr) + '</span></div>';
  }
  if (procState.items?.length) html += groupProcessItems(procState.items).map(renderProcessItemHtml).join("");
  return html + '</div>';
}

function renderProcessAccordionHtml(items) {
  if (!items || !items.length) return "";
  const innerHtml = groupProcessItems(items).map(renderProcessItemHtml).join("");
  return '<div class="chat-thoughts-wrap chat-process-accordion">' +
    '<button class="chat-thoughts-toggle" type="button"><span style="display:inline-flex;align-items:center;gap:6px">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 3 2 5.5 5 7v3h6v-3c3-1.5 5-4 5-7a8 8 0 0 0-8-8z"/><line x1="9" y1="21" x2="15" y2="21"/></svg>' +
    '<span>Thought Process</span></span>' +
    '<svg class="chat-thoughts-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
    '</button><div class="chat-thoughts-content">' + innerHtml + '</div></div>';
}

function bindChatProcessEvents(container) {
  if (!container) return;
  for (const b of container.querySelectorAll(".chat-tool-card.has-detail > .chat-tool-header")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-tool-card"), code = c?.querySelector(".chat-tool-code"), open = c?.classList.toggle("open"); if (code) code.style.display = open ? "block" : "none"; });
  }
  for (const b of container.querySelectorAll(".chat-tool-group-header")) {
    b.addEventListener("click", (e) => { e.stopPropagation(); b.closest(".chat-tool-group")?.classList.toggle("open"); });
  }
}

function parseToolCallDetails(name, rawArgs) {
  let desc = "", detail = "", args = {};
  try { args = typeof rawArgs === "string" ? JSON.parse(rawArgs) : (rawArgs || {}); } catch { detail = String(rawArgs || ""); }
  const isCmd = /bash|sh|command|exec|terminal|run/i.test(name), isSearch = /search|google|web|fetch|browser/i.test(name);
  if (isCmd) {
    const cmd = args.CommandLine || args.command || args.cmd || args.script || "";
    const summary = args.toolSummary || args.description || args.title || cmd.slice(0, 50);
    return { type: "command", name: "Command", desc: summary || cmd.slice(0, 40), detail: (summary && summary !== cmd ? ("# " + summary + "\\n") : "") + cmd };
  }
  if (isSearch) return { type: "search", name: "Search", desc: args.query || args.url || args.q || "", detail: JSON.stringify(args, null, 2) };
  desc = args.path || args.query || args.name || Object.values(args)[0] || "";
  return { type: "tool", name: name || "tool", desc: (typeof desc === "string" ? desc : JSON.stringify(desc)).slice(0, 60), detail: JSON.stringify(args, null, 2) };
}

async function runChatStreamingInference(chat) {
  const reqStart = Date.now();
  const reqMessages = chat.messages.filter((m) => !m.isLive).map((m) => {
    if (!m.attachments?.length) return { role: m.role, content: m.content };
    const parts = [{ type: "text", text: m.content || "" }];
    for (const att of m.attachments) {
      if (att.type?.startsWith("image/")) parts.push({ type: "image_url", image_url: { url: att.url } });
      else parts.push({ type: "file", filename: att.name, file_data: att.url, media_type: att.type });
    }
    return { role: m.role, content: parts };
  });

  const assistantMsg = {
    id: "m_" + Date.now(), role: "assistant", content: "", timestamp: Date.now(), isLive: true,
    liveProcessState: { shimmerMessage: getRandomShimmerMessage(), elapsedMs: 0, items: [] },
    processItems: [], sources: []
  };
  chat.messages.push(assistantMsg);
  chat.updatedAt = Date.now();
  renderChatMessages();

  const assistantIdx = chat.messages.length - 1;
  const scrollArea = el("chat-scroll-area") || el("chat-messages");
  const wasAtBottom = () => !scrollArea || (scrollArea.scrollHeight - scrollArea.scrollTop - scrollArea.clientHeight) <= 60;

  let rafId = 0, lastContent = "", lastProc = "", activeThought = null;
  const reqAnim = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
  const cancelAnim = typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : (id) => clearTimeout(id);

  function flushLiveUpdate() {
    const msgEl = el("msg-" + assistantIdx) || document.querySelector(".chat-msg.assistant:last-child");
    if (!msgEl) { renderChatMessages(); return; }
    const procWrap = msgEl.querySelector(".chat-process-wrap");
    if (procWrap && assistantMsg.liveProcessState) {
      const procHtml = typeof renderLiveProcessHtml === "function" ? renderLiveProcessHtml(assistantMsg.liveProcessState) : "";
      if (procHtml !== lastProc) {
        procWrap.innerHTML = procHtml; lastProc = procHtml;
        if (typeof bindChatProcessEvents === "function") bindChatProcessEvents(procWrap);
      }
    }
    const bodyEl = msgEl.querySelector(".chat-msg-body");
    if (bodyEl && assistantMsg.content !== lastContent) {
      bodyEl.innerHTML = renderMarkdown(assistantMsg.content);
      lastContent = assistantMsg.content;
      for (const b of bodyEl.querySelectorAll(".chat-code-copy-btn:not([data-bound])")) {
        b.setAttribute("data-bound", "1");
        b.addEventListener("click", (e) => { e.stopPropagation(); const c = b.closest(".chat-code-block")?.querySelector("code")?.innerText; if (c) copyToClipboard(c, "code"); });
      }
    }
    if (wasAtBottom()) {
      chatState.isScrolledToBottom = true;
      if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
    }
  }

  function scheduleLiveUpdate() {
    if (rafId) return;
    rafId = reqAnim(() => { rafId = 0; flushLiveUpdate(); });
  }

  const timerInterval = setInterval(() => {
    if (!chatIsGenerating || !assistantMsg.isLive) { clearInterval(timerInterval); return; }
    assistantMsg.liveProcessState.elapsedMs = Date.now() - reqStart;
    const timerEl = document.querySelector(".chat-live-status-timer");
    if (timerEl) timerEl.textContent = formatProcessDuration(assistantMsg.liveProcessState.elapsedMs);
    if (activeThought) {
      activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt);
      scheduleLiveUpdate();
    }
  }, 1000);

  try {
    const headers = { "Content-Type": "application/json" };
    if (state.csrf) headers["X-CSRF-Token"] = state.csrf;
    const reqBody = { model: chatSelectedModel, messages: reqMessages, stream: true };
    if (typeof chatSelectedEffort === "string" && chatSelectedEffort) reqBody.reasoning_effort = chatSelectedEffort.toLowerCase();
    const resp = await fetch(apiUrl("/api/debug/inference"), {
      method: "POST", signal: chatAbortController?.signal, headers,
      body: JSON.stringify({ protocol: "chat", request: reqBody })
    });

    if (!resp.ok) {
      const errText = await resp.text(); let errMsg = "HTTP " + resp.status;
      try { const j = JSON.parse(errText); if (j.error?.message) errMsg = j.error.message; } catch {}
      throw new Error(errMsg);
    }

    const cType = resp.headers.get("content-type") || "";
    if (cType.includes("application/json")) {
      const data = await resp.json();
      assistantMsg.content = data?.response?.choices?.[0]?.message?.content || (typeof data?.response === "string" ? data.response : "No response received.");
    } else if (resp.body) {
      const reader = resp.body.getReader(), decoder = new TextDecoder();
      let lineBuf = "", inThinkTag = false;
      const rawToolCalls = {};

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuf += decoder.decode(value, { stream: true });
        const lines = lineBuf.split("\\n");
        lineBuf = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;
          const dataStr = trimmed.slice(6).trim();
          if (dataStr === "[DONE]") break;
          let chunk = null;
          try { chunk = JSON.parse(dataStr); } catch { continue; }
          const delta = chunk.choices?.[0]?.delta || {};

          const rDelta = delta.reasoning_content || delta.reasoning || delta.thought || "";
          if (rDelta) {
            if (!activeThought) {
              activeThought = { type: "thought", name: "Thought", desc: "", status: "running", startedAt: Date.now() };
              assistantMsg.liveProcessState.items.push(activeThought);
            }
            activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt);
            activeThought.detail = (activeThought.detail || "") + rDelta;
          }

          if (delta.tool_calls) {
            if (activeThought) { activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought = null; }
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0;
              if (!rawToolCalls[idx]) {
                const parsed = parseToolCallDetails(tc.function?.name || "", tc.function?.arguments || "");
                rawToolCalls[idx] = { ...parsed, rawArgs: tc.function?.arguments || "", status: "running" };
                assistantMsg.liveProcessState.items.push(rawToolCalls[idx]);
              } else {
                rawToolCalls[idx].rawArgs += tc.function?.arguments || "";
                const parsed = parseToolCallDetails(tc.function?.name || rawToolCalls[idx].name, rawToolCalls[idx].rawArgs);
                rawToolCalls[idx].desc = parsed.desc; rawToolCalls[idx].detail = parsed.detail;
              }
            }
          }

          if (delta.content) {
            let txt = delta.content;
            if (txt.includes("<think>")) {
              inThinkTag = true; txt = txt.replace("<think>", "");
              if (!activeThought) { activeThought = { type: "thought", name: "Thought", desc: "", status: "running", startedAt: Date.now() }; assistantMsg.liveProcessState.items.push(activeThought); }
            }
            if (inThinkTag) {
              if (txt.includes("</think>")) {
                const parts = txt.split("</think>");
                if (activeThought) { activeThought.detail = (activeThought.detail || "") + parts[0]; activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought.desc = formatProcessDuration(activeThought.durationMs); activeThought = null; }
                inThinkTag = false; txt = parts[1] || "";
              } else if (activeThought) {
                activeThought.desc = formatProcessDuration(Date.now() - activeThought.startedAt); activeThought.detail = (activeThought.detail || "") + txt; txt = "";
              }
            }
            if (txt) {
              if (activeThought) { activeThought.status = "done"; activeThought.durationMs = Date.now() - activeThought.startedAt; activeThought = null; }
              for (const it of assistantMsg.liveProcessState.items) { if (it.status === "running") it.status = "done"; }
              assistantMsg.liveProcessState.shimmerMessage = null; assistantMsg.content += txt;
            }
          }

          scheduleLiveUpdate();
        }
      }
    }
  } catch (err) {
    if (err.name === "AbortError" || chatAbortController?.signal?.aborted) {
      if (!assistantMsg.content) assistantMsg.content = "Response generation stopped.";
    } else {
      assistantMsg.content = "Error: " + (err.message || "Inference failed");
      toast(err.message || "Inference error", true);
    }
  } finally {
    if (rafId) { cancelAnim(rafId); rafId = 0; }
    clearInterval(timerInterval);
    for (const it of assistantMsg.liveProcessState?.items || []) {
      if (it.status === "running") { it.status = "done"; if (it.type === "thought" && it.startedAt) it.durationMs = Date.now() - it.startedAt; }
    }
    assistantMsg.processItems = [...(assistantMsg.liveProcessState?.items || [])];
    assistantMsg.isLive = false; assistantMsg.liveProcessState = null; assistantMsg.durationMs = Date.now() - reqStart;
    if (!assistantMsg.content && !assistantMsg.processItems.length) assistantMsg.content = "No response received.";
    assistantMsg.sources = extractSources(assistantMsg.content);
    saveChats(); renderChatMessages();
  }
}
`;
