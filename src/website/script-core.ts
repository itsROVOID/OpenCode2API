// Core client utilities for public website: router (path-based), theme manager, toasts, and clipboard helpers.
export const WEBSITE_SCRIPT_CORE = `
const siteState = {
  route: "landing",
  docId: "overview",
  theme: "system",
  stars: 0,
  release: null,
  cfToken: "",
  cfVerified: false,
  workerCode: "",
};

const THEME_ICONS = {
  system: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
  dark: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
  light: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
};

function el(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toast(message, isError) {
  const t = el("toast");
  if (!t) return;
  t.textContent = message;
  t.style.borderColor = isError ? "var(--danger)" : "var(--border)";
  t.classList.add("visible");
  setTimeout(() => {
    t.classList.remove("visible");
  }, 2800);
}

async function copyToClipboard(text, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast((label || "Content") + " copied to clipboard!");
  } catch (err) {
    toast("Failed to copy", true);
  }
}

function applyTheme(theme) {
  siteState.theme = theme;
  try {
    localStorage.setItem("opencode_theme_preference", theme);
  } catch (e) {}

  const resolved = theme === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : theme;

  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-preference", theme);
  window.dispatchEvent(new CustomEvent("themechange", { detail: { theme, resolved } }));

  const btn = el("theme-toggle-btn");
  if (btn) btn.innerHTML = THEME_ICONS[theme] || THEME_ICONS.system;

  const menu = el("theme-combobox-menu");
  if (menu) {
    menu.querySelectorAll(".theme-option").forEach((opt) => {
      const val = opt.getAttribute("data-theme-value");
      opt.setAttribute("aria-selected", val === theme ? "true" : "false");
    });
  }

  document.querySelectorAll(".mobile-theme-btn").forEach((b) => {
    const val = b.getAttribute("data-theme-value") || b.getAttribute("data-theme");
    b.classList.toggle("active", val === theme);
  });
}

function initThemeSwitcher() {
  const btn = el("theme-toggle-btn");
  const menu = el("theme-combobox-menu");
  if (menu) menu.removeAttribute("hidden");

  const openMenu = () => {
    if (menu) menu.classList.add("is-open");
    if (btn) btn.setAttribute("aria-expanded", "true");
  };

  const closeMenu = () => {
    if (menu) menu.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  };

  if (btn && menu) {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu.classList.contains("is-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener("click", () => {
      closeMenu();
    });

    menu.querySelectorAll(".theme-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        const val = opt.getAttribute("data-theme-value");
        if (val) applyTheme(val);
        closeMenu();
      });
    });
  }

  try {
    const saved = localStorage.getItem("opencode_theme_preference") || "system";
    applyTheme(saved);
  } catch (e) {
    applyTheme("system");
  }

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (siteState.theme === "system") applyTheme("system");
  });
}
`;
