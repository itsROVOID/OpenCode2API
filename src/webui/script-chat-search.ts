// In-chat search highlighting, match navigator, jump ticks, and lightbox zoom.
export const WEBUI_CHAT_SEARCH = `
let chatSearchState = { query: "", matches: [], activeIdx: -1 };
let chatLightboxZoom = 1;

function clearChatHighlights() {
  document.querySelectorAll(".chat-search-match").forEach((m) => {
    const parent = m.parentNode;
    if (parent) {
      parent.replaceChild(document.createTextNode(m.textContent || ""), m);
      parent.normalize();
    }
  });
  el("chat-search-bar")?.remove();
  chatSearchState = { query: "", matches: [], activeIdx: -1 };
}

function highlightChatMatches(query) {
  clearChatHighlights();
  const q = (query || "").trim();
  if (!q) return;

  const msgs = document.querySelectorAll(".chat-bubble, .chat-user-text");
  const regex = new RegExp("(" + escapeRegex(q) + ")", "gi");
  const matches = [];

  msgs.forEach((msg) => {
    const walker = document.createTreeWalker(msg, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) textNodes.push(node);
    }
    textNodes.forEach((tn) => {
      if (!regex.test(tn.nodeValue || "")) return;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let m;
      const text = tn.nodeValue || "";
      while ((m = regex.exec(text)) !== null) {
        if (m.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
        }
        const mark = document.createElement("mark");
        mark.className = "chat-search-match";
        mark.textContent = m[0];
        frag.appendChild(mark);
        matches.push(mark);
        lastIdx = regex.lastIndex;
      }
      if (lastIdx < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
      tn.parentNode?.replaceChild(frag, tn);
    });
  });

  chatSearchState.query = q;
  chatSearchState.matches = matches;
  chatSearchState.activeIdx = matches.length > 0 ? 0 : -1;

  if (matches.length > 0) {
    renderFloatingSearchBar(matches.length, 0);
    goToSearchMatch(0);
  } else {
    renderFloatingSearchBar(0, -1);
  }
}

function renderFloatingSearchBar(total, activeIdx) {
  let bar = el("chat-search-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "chat-search-bar";
    bar.className = "chat-search-floating-bar";
    el("chat-container")?.appendChild(bar);
  }
  const displayIdx = total > 0 ? (activeIdx + 1) : 0;
  bar.innerHTML = '<span>' + displayIdx + ' of ' + total + '</span>' +
    '<button class="chat-search-nav-btn" id="chat-search-prev" title="Previous match" ' + (total < 2 ? 'disabled' : '') + '>' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg></button>' +
    '<button class="chat-search-nav-btn" id="chat-search-next" title="Next match" ' + (total < 2 ? 'disabled' : '') + '>' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
    '<button class="chat-search-nav-btn" id="chat-search-close" title="Close">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>';

  bar.querySelector("#chat-search-prev")?.addEventListener("click", () => {
    if (chatSearchState.matches.length < 1) return;
    const next = (chatSearchState.activeIdx - 1 + chatSearchState.matches.length) % chatSearchState.matches.length;
    goToSearchMatch(next);
  });
  bar.querySelector("#chat-search-next")?.addEventListener("click", () => {
    if (chatSearchState.matches.length < 1) return;
    const next = (chatSearchState.activeIdx + 1) % chatSearchState.matches.length;
    goToSearchMatch(next);
  });
  bar.querySelector("#chat-search-close")?.addEventListener("click", () => {
    clearChatHighlights();
    const searchInp = el("chat-search-input");
    if (searchInp) searchInp.value = "";
  });
}

function goToSearchMatch(idx) {
  chatSearchState.matches.forEach((m) => m.classList.remove("chat-search-match-active"));
  if (idx < 0 || idx >= chatSearchState.matches.length) return;
  chatSearchState.activeIdx = idx;
  const target = chatSearchState.matches[idx];
  target.classList.add("chat-search-match-active");
  target.scrollIntoView({ behavior: "smooth", block: "center" });

  const label = el("chat-search-bar")?.querySelector("span");
  if (label) label.textContent = (idx + 1) + " of " + chatSearchState.matches.length;
}

function escapeRegex(str) {
  return str.replace(/[-\\/\\\\^$*+?.()|[\\]{}]/g, "\\\\$&");
}

function renderMessageJumpTicks() {
  document.querySelector(".chat-jump-track")?.remove();
  const chat = getActiveChat();
  if (!chat || !chat.messages || chat.messages.length < 2) return;

  const scrollWrap = el("chat-scroll-area");
  if (!scrollWrap) return;

  const userMsgs = chat.messages
    .map((m, idx) => ({ ...m, globalIdx: idx }))
    .filter((m) => m.role === "user");

  if (userMsgs.length <= 1) return;

  const track = document.createElement("div");
  track.className = "chat-jump-track";

  userMsgs.forEach((m, i) => {
    const tick = document.createElement("div");
    tick.className = "chat-jump-tick" + (i === 0 ? " active" : "");
    tick.dataset.msgIdx = String(m.globalIdx);

    const tooltip = document.createElement("div");
    tooltip.className = "chat-jump-tooltip";
    const textPreview = (m.content || "").replace(/<[^>]+>/g, "").trim().slice(0, 60) || "Message";
    const timeStr = formatMessageTime(m.timestamp);
    tooltip.innerHTML = '<div class="chat-jump-tooltip-title">' + escapeHtml(textPreview) + '</div><span class="chat-jump-tooltip-time">' + escapeHtml(timeStr) + '</span>';
    tick.appendChild(tooltip);

    tick.addEventListener("click", () => {
      const targetMsg = document.querySelectorAll(".chat-msg")[m.globalIdx];
      if (targetMsg) {
        targetMsg.scrollIntoView({ behavior: "smooth", block: "start" });
        track.querySelectorAll(".chat-jump-tick").forEach((t) => t.classList.remove("active"));
        tick.classList.add("active");
      }
    });

    track.appendChild(tick);
  });

  scrollWrap.parentElement?.appendChild(track);
  setupChatScrollMonitor(scrollWrap, track, userMsgs);
}

function setupChatScrollMonitor(scrollWrap, track, userMsgs) {
  let scrollDownBtn = el("chat-scroll-down-btn");
  if (!scrollDownBtn) {
    scrollDownBtn = document.createElement("button");
    scrollDownBtn.id = "chat-scroll-down-btn";
    scrollDownBtn.className = "chat-scroll-down-btn";
    scrollDownBtn.type = "button";
    scrollDownBtn.title = "Scroll to bottom";
    scrollDownBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>';
    scrollDownBtn.addEventListener("click", () => {
      scrollWrap.scrollTo({ top: scrollWrap.scrollHeight, behavior: "smooth" });
      scrollDownBtn.classList.remove("visible");
    });
    const composerWrap = document.querySelector(".chat-composer-wrap") || el("chat-container");
    composerWrap?.appendChild(scrollDownBtn);
  }

  let lastScrollTop = scrollWrap.scrollTop;
  scrollWrap.onscroll = () => {
    const st = scrollWrap.scrollTop;
    const rem = scrollWrap.scrollHeight - st - scrollWrap.clientHeight;
    if (st > lastScrollTop && rem > 60) {
      scrollDownBtn.classList.add("visible");
    } else if (rem <= 40) {
      scrollDownBtn.classList.remove("visible");
    }
    lastScrollTop = Math.max(0, st);

    if (track && userMsgs && userMsgs.length > 1) {
      let bestTick = null;
      let minDiff = Infinity;
      const viewCenter = st + scrollWrap.clientHeight * 0.35;
      const msgEls = document.querySelectorAll(".chat-msg");
      userMsgs.forEach((um) => {
        const elMsg = msgEls[um.globalIdx];
        if (elMsg) {
          const diff = Math.abs(elMsg.offsetTop - viewCenter);
          if (diff < minDiff) { minDiff = diff; bestTick = um.globalIdx; }
        }
      });
      if (bestTick !== null) {
        track.querySelectorAll(".chat-jump-tick").forEach((t) => {
          t.classList.toggle("active", t.dataset.msgIdx === String(bestTick));
        });
      }
    }
  };
}

function setupLightboxZoom(imgEl, container) {
  chatLightboxZoom = 1;
  const zoomBar = document.createElement("div");
  zoomBar.className = "chat-lightbox-zoom-bar";
  zoomBar.innerHTML = '<button class="chat-lightbox-zoom-btn" id="zoom-out" title="Zoom out">−</button>' +
    '<button class="chat-lightbox-zoom-btn" id="zoom-reset" title="Reset zoom">100%</button>' +
    '<button class="chat-lightbox-zoom-btn" id="zoom-in" title="Zoom in">+</button>';

  const applyZoom = (z) => {
    chatLightboxZoom = Math.max(0.5, Math.min(3, z));
    imgEl.style.transform = "scale(" + chatLightboxZoom + ")";
    const resetBtn = zoomBar.querySelector("#zoom-reset");
    if (resetBtn) resetBtn.textContent = Math.round(chatLightboxZoom * 100) + "%";
  };

  zoomBar.querySelector("#zoom-out")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(chatLightboxZoom - 0.25); });
  zoomBar.querySelector("#zoom-reset")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(1); });
  zoomBar.querySelector("#zoom-in")?.addEventListener("click", (e) => { e.stopPropagation(); applyZoom(chatLightboxZoom + 0.25); });

  container.appendChild(zoomBar);
}

function getFaviconUrl(url, title) {
  let domain = "";
  if (url && url.startsWith("http")) {
    try { domain = new URL(url).hostname.replace(/^www\\./, ""); } catch {}
  }
  if (!domain && title && /^[a-z0-9.-]+\\.[a-z]{2,}/i.test(title)) {
    domain = title.split("/")[0].trim();
  }
  return domain ? "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(domain) + "&sz=32" : "";
}

function renderSourcesAccordion(sources, msgIdx) {
  const globeSvg = '<svg class="chat-source-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
  const fileSvg = '<svg class="chat-source-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  return '<div class="chat-sources">' +
    '<button class="chat-sources-toggle" data-toggle-sources="sources-box-' + msgIdx + '">' +
    '<span>' + sources.length + ' sources</span>' +
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>' +
    '</button>' +
    '<div class="chat-sources-pills" id="sources-box-' + msgIdx + '" style="display:none">' +
    sources.map((s) => {
      const fav = getFaviconUrl(s.url, s.title);
      const isFile = !s.url || !s.url.startsWith("http");
      const icon = fav
        ? '<img class="chat-source-favicon" src="' + escapeHtml(fav) + '" alt="" onerror="this.remove()">'
        : (isFile ? fileSvg : globeSvg);
      return '<a class="chat-source-pill" href="' + escapeHtml(s.url || '#') + '" target="_blank" rel="noopener">' +
        icon + '<span>' + escapeHtml(s.title) + '</span></a>';
    }).join("") +
    '</div></div>';
}
`;
