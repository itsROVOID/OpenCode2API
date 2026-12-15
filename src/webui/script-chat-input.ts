// Chat Rich-Text & Markdown Input: DOM serialization, inline formatting triggers, and context menu.
export const WEBUI_CHAT_INPUT = `
function getMarkdownFromEditable(node) {
  if (!node) return "";
  let res = "";
  function walk(n) {
    if (n.nodeType === 3) res += n.nodeValue;
    else if (n.nodeType === 1) {
      const tag = n.tagName.toLowerCase();
      if (tag === "br") { res += "\\n"; return; }
      const wrap = (tag === "strong" || tag === "b") ? "**" : (tag === "em" || tag === "i") ? "*" : tag === "u" ? "__" : (tag === "s" || tag === "strike") ? "~~" : (tag === "code" || n.classList.contains("chat-inline-code")) ? "\`" : "";
      if (wrap) { res += wrap; n.childNodes.forEach(walk); res += wrap; return; }
      if (tag === "a") { res += "["; n.childNodes.forEach(walk); res += "](" + (n.getAttribute("href") || "") + ")"; return; }
      if (tag === "div" || tag === "p") { if (res.length && !res.endsWith("\\n")) res += "\\n"; }
      n.childNodes.forEach(walk);
    }
  }
  node.childNodes.forEach(walk);
  return res.replace(/\\u200B/g, "");
}

function updateChatInputEmptyState(ta) {
  if (!ta) return;
  const raw = (ta.innerText || ta.textContent || "").replace(/[\\u200B\\r\\n\\t ]/g, "");
  const hasMedia = Boolean(ta.querySelector("img, video, audio"));
  ta.classList.toggle("is-empty", !raw && !hasMedia);
}

function setMarkdownToEditable(node, md) {
  if (!node) return;
  if (!md) { node.innerHTML = ""; updateChatInputEmptyState(node); return; }
  node.innerHTML = escapeHtml(md)
    .replace(/\`([^\`\\n]+)\`/g, '<code class="chat-inline-code">$1</code>')
    .replace(/\\*\\*([^\\*\\n]+)\\*\\*/g, '<strong>$1</strong>')
    .replace(/(?<!\\*)\\*([^\\*\\n]+)\\*(?!\\*)/g, '<em>$1</em>')
    .replace(/__([^\\_\\n]+)__/g, '<u>$1</u>')
    .replace(/~~([^~\\n]+)~~/g, '<s>$1</s>')
    .replace(/\\n/g, '<br>');
  updateChatInputEmptyState(node);
}

function handleInlineMarkdownFormatting(ta) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !sel.isCollapsed) return;
  const range = sel.getRangeAt(0), textNode = range.startContainer;
  if (textNode.nodeType !== 3) return;
  const text = textNode.nodeValue || "", pos = range.startOffset, before = text.slice(0, pos);
  const patterns = [
    { re: /\`([^\`\\n]+)\`$/, tag: "code", cls: "chat-inline-code" },
    { re: /\\*\\*([^\\*\\n]+)\\*\\*$/, tag: "strong" },
    { re: /(?<!\\*)\\*([^\\*\\n]+)\\*$/, tag: "em" },
    { re: /__([^\\_\\n]+)__$/, tag: "u" },
    { re: /~~([^~\\n]+)~~$/, tag: "s" },
  ];
  for (const { re, tag, cls } of patterns) {
    const m = before.match(re);
    if (m) {
      const start = pos - m[0].length, elem = document.createElement(tag);
      if (cls) elem.className = cls;
      if (isLink) { elem.className = "chat-md-link"; elem.href = m[2]; elem.target = "_blank"; elem.rel = "noopener"; }
      elem.textContent = m[1];
      textNode.nodeValue = text.slice(0, start);
      const rest = document.createTextNode("\\u200B" + text.slice(pos));
      textNode.parentNode.insertBefore(elem, textNode.nextSibling);
      elem.parentNode.insertBefore(rest, elem.nextSibling);
      const r = document.createRange(); r.setStart(rest, 1); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      return;
    }
  }
}

function updateLiveMarkdown(val) {}

function setupMarkdownContextMenu(ta) {
  let menu = el("chat-md-context-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.id = "chat-md-context-menu";
    menu.className = "chat-md-context-menu";
    const formats = [
      ["Bold", "**", "**", "**"], ["Italic", "*", "*", "*"], ["Underline", "__", "__", "__"],
      ["Strikethrough", "~~", "~~", "~~"], ["Inline Code", "\\\`", "\\\`", "\\\`"], ["Code Block", "\\\`\\\`\\\`\\n", "\\n\\\`\\\`\\\`", "\\\`\\\`\\\`"],
      ["Blockquote", "> ", "", ">"], ["Heading", "# ", "", "#"], ["Task List", "- [ ] ", "", "[ ]"], ["Hyperlink", "[", "](https://)", "[]()"],
      ["Clear Formatting", "clear", "", "Tx"]
    ];
    menu.innerHTML = formats.map(([label, pre, post, sc]) =>
      '<button class="chat-md-menu-item" type="button" data-fmt-pre="' + escapeHtml(pre) + '" data-fmt-post="' + escapeHtml(post) + '">' +
      '<span>' + label + '</span><kbd>' + sc + '</kbd></button>'
    ).join("");
    document.body.appendChild(menu);
    for (const b of menu.querySelectorAll(".chat-md-menu-item")) {
      b.addEventListener("click", () => { applyMarkdownFormat(ta, b.dataset.fmtPre, b.dataset.fmtPost); menu.classList.remove("show"); });
    }
    document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.classList.remove("show"); });
  }
  ta.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    menu.style.left = Math.min(e.clientX, window.innerWidth - 185) + "px";
    menu.style.top = Math.min(e.clientY, window.innerHeight - 420) + "px";
    menu.classList.add("show");
  });
}

function applyMarkdownFormat(ta, pre, post) {
  if (!ta) return;
  const sel = window.getSelection();
  if (pre === "clear") {
    document.execCommand("removeFormat");
    document.execCommand("unlink");
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      if (!range.collapsed) {
        const text = range.toString();
        if (text) {
          const tn = document.createTextNode(text);
          range.deleteContents();
          range.insertNode(tn);
          const r = document.createRange();
          r.selectNodeContents(tn);
          sel.removeAllRanges();
          sel.addRange(r);
        }
      } else {
        const node = range.startContainer;
        const parent = node.nodeType === 3 ? node.parentNode : node;
        if (parent && parent !== ta && (parent.tagName === "A" || parent.tagName === "CODE" || parent.tagName === "STRONG" || parent.tagName === "EM" || parent.tagName === "U" || parent.tagName === "S")) {
          const tn = document.createTextNode(parent.textContent || "");
          parent.parentNode.replaceChild(tn, parent);
        }
      }
    }
  } else if (pre === "**") document.execCommand("bold");
  else if (pre === "*") document.execCommand("italic");
  else if (pre === "__") document.execCommand("underline");
  else if (pre === "~~") document.execCommand("strikeThrough");
  else if (pre === "\\\`") {
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0), code = document.createElement("code");
      code.className = "chat-inline-code";
      code.textContent = sel.toString() || "code";
      range.deleteContents(); range.insertNode(code);
    }
  } else if (pre === "[") {
    let savedRange = null;
    if (sel && sel.rangeCount) savedRange = sel.getRangeAt(0).cloneRange();
    const selText = savedRange ? savedRange.toString() : "";
    showModal({
      title: "Insert Hyperlink",
      bodyHtml: '<div class="field"><label>Link Text</label><input id="modal-link-text" value="' + escapeHtml(selText) + '"></div>' +
        '<div class="field"><label>URL</label><input id="modal-link-url" value="https://" placeholder="https://example.com"></div>',
      confirmText: "Insert",
      onConfirm: () => {
        const urlInp = el("modal-link-url"), textInp = el("modal-link-text");
        const linkUrl = urlInp ? urlInp.value.trim() : "";
        const linkText = (textInp ? textInp.value.trim() : "") || linkUrl;
        if (!linkUrl || linkUrl === "https://" || linkUrl === "http://") return false;
        ta.focus();
        if (savedRange) { sel.removeAllRanges(); sel.addRange(savedRange); }
        if (selText && linkText === selText) {
          document.execCommand("createLink", false, linkUrl);
          ta.querySelectorAll("a[href='" + linkUrl + "']").forEach((a) => { a.className = "chat-md-link"; a.target = "_blank"; a.rel = "noopener"; });
        } else {
          const a = document.createElement("a");
          a.className = "chat-md-link";
          a.href = linkUrl; a.textContent = linkText; a.target = "_blank"; a.rel = "noopener";
          if (savedRange) {
            savedRange.deleteContents(); savedRange.insertNode(a);
            const r = document.createRange(); r.setStartAfter(a); r.collapse(true);
            sel.removeAllRanges(); sel.addRange(r);
          } else { ta.appendChild(a); }
        }
        autoResizeTextarea(ta);
      }
    });
    if (selText) {
      setTimeout(() => {
        const urlInp = el("modal-link-url");
        if (urlInp) { urlInp.focus(); urlInp.setSelectionRange(urlInp.value.length, urlInp.value.length); }
      }, 40);
    }
    return;
  } else {
    document.execCommand("insertText", false, (pre || "") + (sel ? sel.toString() : "") + (post || ""));
  }
  autoResizeTextarea(ta); ta.focus();
}

function initChatInput(ta) {
  if (!ta || ta._setupDone) return;
  ta._setupDone = true;
  Object.defineProperty(ta, "value", {
    get() { return getMarkdownFromEditable(ta); },
    set(v) { setMarkdownToEditable(ta, v); }
  });
  updateChatInputEmptyState(ta);
  ta.addEventListener("input", () => { handleInlineMarkdownFormatting(ta); autoResizeTextarea(ta); updateChatInputEmptyState(ta); });
  ta.addEventListener("focus", () => updateChatInputEmptyState(ta));
  ta.addEventListener("blur", () => { updateChatInputEmptyState(ta); if (ta.classList.contains("is-empty")) ta.innerHTML = ""; });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage(); } });
  ta.addEventListener("paste", (e) => {
    const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items || [];
    for (const item of items) { if (item.kind === "file") { const f = item.getAsFile(); if (f) handleFilesUpload([f]); } }
    setTimeout(() => updateChatInputEmptyState(ta), 0);
  });
  setupMarkdownContextMenu(ta);
}
`;