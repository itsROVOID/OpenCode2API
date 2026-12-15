// Global stylized combobox helper matching HeroUI popover menus.
export const WEBUI_COMBOBOX = `
function renderCombobox(id, options, selectedVal, width) {
  const sel = options.find((o) => String(o.value) === String(selectedVal)) || options[0] || { value: "", label: "" };
  const wStyle = width ? ' style="width:' + width + '"' : '';
  return '<div class="popover-wrap combobox-wrap" id="' + id + '-wrap"' + wStyle + '>' +
    '<button class="combobox-trigger" id="' + id + '" type="button" data-val="' + escapeHtml(sel.value) + '"' + wStyle + '>' +
    '<span>' + escapeHtml(sel.label) + '</span>' +
    '<svg class="combobox-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"></path></svg>' +
    '</button>' +
    '<div class="popover-menu combobox-menu" id="' + id + '-menu">' +
    options.map((opt) => '<button class="popover-item' + (String(opt.value) === String(sel.value) ? ' selected' : '') + '" data-val="' + escapeHtml(opt.value) + '">' + escapeHtml(opt.label) + (String(opt.value) === String(sel.value) ? ' ✓' : '') + '</button>').join("") +
    '</div></div>';
}

function bindCombobox(id, onChange) {
  const wrap = el(id + "-wrap");
  const btn = el(id);
  const menu = el(id + "-menu");
  if (!wrap || !btn || !menu) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains("open");
    for (const m of document.querySelectorAll(".combobox-menu.open")) {
      if (m !== menu) {
        m.classList.remove("open");
        const p = m.closest(".combobox-wrap");
        if (p) p.classList.remove("open");
      }
    }
    menu.classList.toggle("open", !isOpen);
    wrap.classList.toggle("open", !isOpen);
  });
  menu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-val]");
    if (!item) return;
    const val = item.dataset.val;
    btn.dataset.val = val;
    btn.querySelector("span").textContent = item.textContent.replace(" ✓", "");
    for (const it of menu.querySelectorAll(".popover-item")) {
      const isSel = it.dataset.val === val;
      it.classList.toggle("selected", isSel);
      it.textContent = it.textContent.replace(" ✓", "") + (isSel ? " ✓" : "");
    }
    menu.classList.remove("open");
    wrap.classList.remove("open");
    if (onChange) onChange(val);
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      menu.classList.remove("open");
      wrap.classList.remove("open");
    }
  });
}

function getComboboxVal(id) {
  const btn = el(id);
  return btn ? btn.dataset.val : "";
}

function setComboboxVal(id, val) {
  const btn = el(id);
  const menu = el(id + "-menu");
  if (!btn || !menu) return;
  btn.dataset.val = String(val);
  for (const it of menu.querySelectorAll(".popover-item")) {
    const isSel = String(it.dataset.val) === String(val);
    it.classList.toggle("selected", isSel);
    it.textContent = it.textContent.replace(" ✓", "") + (isSel ? " ✓" : "");
    if (isSel) {
      const sp = btn.querySelector("span");
      if (sp) sp.textContent = it.textContent.replace(" ✓", "");
    }
  }
}
`;
