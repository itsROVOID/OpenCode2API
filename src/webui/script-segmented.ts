// SegmentedGroup UI component: smooth animated sliding thumb, active states, and event binding.
export const WEBUI_SEGMENTED = `
function renderSegmented(id, options, defaultVal, fullWidth = false) {
  const cur = String(defaultVal ?? (options[0] ? options[0].value : ""));
  const btns = options.map((opt) => {
    const val = String(opt.value);
    const isActive = val === cur;
    const labelHtml = opt.html || escapeHtml(opt.label || opt.value);
    return '<button type="button" class="segmented-btn' + (isActive ? ' active' : '') +
      '" data-seg-val="' + escapeHtml(val) + '">' + labelHtml + '</button>';
  }).join("");

  return '<div class="segmented-control' + (fullWidth ? ' full-width' : '') +
    '" id="seg-' + id + '" data-segmented-id="' + id + '">' +
    '<div class="segmented-thumb" id="seg-thumb-' + id + '"></div>' +
    btns +
    '<input type="hidden" id="' + id + '" value="' + escapeHtml(cur) + '">' +
    '</div>';
}

function updateSegmentedThumb(id) {
  const container = el("seg-" + id);
  if (!container) return;
  const thumb = el("seg-thumb-" + id);
  if (!thumb) return;
  const activeBtn = container.querySelector(".segmented-btn.active");
  if (!activeBtn || !activeBtn.offsetWidth) {
    thumb.style.opacity = "0";
    return;
  }
  thumb.style.opacity = "1";
  thumb.style.width = activeBtn.offsetWidth + "px";
  thumb.style.transform = "translateX(" + activeBtn.offsetLeft + "px)";
}

function bindSegmented(id, onChange) {
  const container = el("seg-" + id);
  if (!container) return;
  const hiddenInput = el(id);

  const btns = container.querySelectorAll(".segmented-btn");
  for (const btn of btns) {
    btn.addEventListener("click", () => {
      const val = btn.dataset.segVal;
      for (const b of btns) b.classList.remove("active");
      btn.classList.add("active");
      if (hiddenInput) {
        hiddenInput.value = val;
        hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
        hiddenInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      updateSegmentedThumb(id);
      if (typeof onChange === "function") onChange(val);
    });
  }

  requestAnimationFrame(() => updateSegmentedThumb(id));
  setTimeout(() => updateSegmentedThumb(id), 50);
  setTimeout(() => updateSegmentedThumb(id), 150);

  if (typeof ResizeObserver !== "undefined") {
    try {
      new ResizeObserver(() => updateSegmentedThumb(id)).observe(container);
    } catch {}
  }
}

function setSegmentedVal(id, val) {
  const container = el("seg-" + id);
  if (!container) return;
  const hiddenInput = el(id);
  const targetVal = String(val);
  const btns = container.querySelectorAll(".segmented-btn");
  let matched = false;
  for (const btn of btns) {
    const isTarget = btn.dataset.segVal === targetVal;
    btn.classList.toggle("active", isTarget);
    if (isTarget) matched = true;
  }
  if (matched && hiddenInput) {
    hiddenInput.value = targetVal;
    hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
    hiddenInput.dispatchEvent(new Event("input", { bubbles: true }));
  }
  updateSegmentedThumb(id);
}

function getSegmentedVal(id) {
  const hiddenInput = el(id);
  if (hiddenInput) return hiddenInput.value;
  const container = el("seg-" + id);
  if (!container) return "";
  const active = container.querySelector(".segmented-btn.active");
  return active ? active.dataset.segVal : "";
}

window.addEventListener("resize", () => {
  for (const seg of document.querySelectorAll(".segmented-control")) {
    const id = seg.dataset.segmentedId;
    if (id) updateSegmentedThumb(id);
  }
});
`;
