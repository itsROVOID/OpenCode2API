// The shared state, drawer controller, modal dialogs, navigation and helpers.
export const WEBUI_CORE = `
const state = { csrf: "", page: "dashboard", base: "", config: null, monitor: null };

const el = (id) => document.getElementById(id);

function apiUrl(path) {
  let base = (typeof state !== "undefined" && state && state.base) ? state.base : "";
  if (!base && typeof getRouterContext === "function") {
    base = getRouterContext().base;
    if (base && typeof state !== "undefined" && state) state.base = base;
  }
  if (base && path.startsWith("/api/")) return base + path;
  return path;
}

function toast(message, isError) {
  const node = el("toast");
  if (!node) return;
  node.textContent = message;
  node.className = "show" + (isError ? " error" : "");
  clearTimeout(node._timer);
  node._timer = setTimeout(() => { node.className = ""; }, 4000);
}

async function api(path, options) {
  const settings = Object.assign({ credentials: "same-origin" }, options || {});
  settings.headers = Object.assign(
    { "Content-Type": "application/json" },
    settings.headers || {},
  );
  if (state.csrf && settings.method && settings.method !== "GET") {
    settings.headers["X-CSRF-Token"] = state.csrf;
  }
  const response = await fetch(apiUrl(path), settings);
  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = text; }
  }
  if (response.status === 401) {
    showLogin(payload);
    const message = payload && payload.error && payload.error.message
      ? payload.error.message
      : "session expired";
    throw new Error(message);
  }
  if (!response.ok) {
    const message = payload && payload.error && payload.error.message
      ? payload.error.message
      : "request failed with HTTP " + response.status;
    throw new Error(message);
  }
  return payload;
}

function showLogin(info) {
  toggleDrawer(false);
  el("app").classList.add("hidden");
  const loginBox = el("login");
  loginBox.classList.remove("hidden");
  const isSignup = typeof info === "boolean"
    ? info
    : Boolean(info && (info.needs_setup || info.setup_required));
  setAuthMode(isSignup);
}

function setAuthMode(isSignup) {
  state.isSignup = Boolean(isSignup);
  const loginBox = el("login");
  if (!loginBox) return;
  const title = loginBox.querySelector("h1");
  const subtitle = loginBox.querySelector("p");
  const btn = el("login-form") ? el("login-form").querySelector("button[type='submit']") : null;
  const toggleBtn = el("login-mode-toggle");
  if (state.isSignup) {
    if (title) title.textContent = "Create Admin Account";
    if (subtitle) subtitle.textContent = "Set an admin username and password to secure your Control Panel.";
    if (btn) btn.textContent = "Sign up & Enter Dashboard";
    if (toggleBtn) toggleBtn.textContent = "Already configured? Sign in";
    const userField = el("login-user");
    if (userField && !userField.value) userField.value = "admin";
  } else {
    if (title) title.textContent = "OpenCode2API Control Panel";
    if (subtitle) subtitle.textContent = "Sign in to access and manage the OpenCode2API control panel gateway.";
    if (btn) btn.textContent = "Sign in";
    if (toggleBtn) toggleBtn.textContent = "First-time setup? Create admin account";
  }
}

function showApp() {
  el("login").classList.add("hidden");
  el("app").classList.remove("hidden");
}

function toggleDrawer(open) {
  const isOpen = typeof open === "boolean"
    ? open
    : !document.body.classList.contains("drawer-open");
  document.body.classList.toggle("drawer-open", isOpen);
  const toggleBtn = el("menu-toggle");
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  }
}

function setupDrawer() {
  const toggleBtn = el("menu-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => toggleDrawer());
  }
  const toggleSidebarCollapsed = () => {
    if (window.innerWidth <= 768) {
      toggleDrawer();
    } else {
      const isCollapsed = document.body.classList.toggle("sidebar-collapsed");
      if (sidebarBtn) {
        sidebarBtn.setAttribute("title", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
        sidebarBtn.setAttribute("aria-label", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
      }
      try {
        localStorage.setItem("opencode_sidebar_collapsed", isCollapsed ? "1" : "0");
      } catch {}
    }
  };
  const sidebarBtn = el("sidebar-toggle");
  if (sidebarBtn) sidebarBtn.addEventListener("click", toggleSidebarCollapsed);
  const backBtn = el("sidebar-back-btn");
  if (backBtn) backBtn.addEventListener("click", () => navigateTo("dashboard"));
  try {
    if (localStorage.getItem("opencode_sidebar_collapsed") === "1" && window.innerWidth > 768) {
      document.body.classList.add("sidebar-collapsed");
      if (sidebarBtn) {
        sidebarBtn.setAttribute("title", "Expand sidebar");
        sidebarBtn.setAttribute("aria-label", "Expand sidebar");
      }
    }
  } catch {}
  const backdrop = el("sidebar-backdrop");
  if (backdrop) {
    backdrop.addEventListener("click", () => toggleDrawer(false));
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      toggleDrawer(false);
      closeModal();
    }
  });
}

function setupLogout() {
  const btn = el("sidebar-logout");
  if (btn) {
    btn.addEventListener("click", async () => {
      try { await api("/api/auth/logout", { method: "POST" }); } catch {}
      state.csrf = "";
      showLogin();
    });
  }
}

function setupProfileNav() {
  const profile = document.querySelector(".sidebar-profile");
  if (profile) {
    profile.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("account");
    });
  }
}

function setupPasswordToggles() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".password-toggle");
    if (!btn) return;
    const wrap = btn.closest(".password-wrap");
    if (!wrap) return;
    const input = wrap.querySelector("input");
    if (!input) return;
    const isPass = input.type === "password";
    input.type = isPass ? "text" : "password";
    btn.innerHTML = isPass
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  });
}

let activeModalConfirm = null;

function showModal(opts) {
  el("modal-title").textContent = opts.title || "";
  el("modal-body").innerHTML = opts.bodyHtml || "";
  el("modal-cancel").textContent = opts.cancelText || "Cancel";
  el("modal-confirm").textContent = opts.confirmText || "Confirm";
  activeModalConfirm = opts.onConfirm || null;
  const container = el("modal-container");
  if (container) {
    container.classList.remove("hidden", "modal-closing");
  }
  const firstInput = el("modal-body").querySelector("input, select, textarea");
  if (firstInput) firstInput.focus();
  for (const inp of el("modal-body").querySelectorAll("input, textarea")) {
    inp.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const action = activeModalConfirm;
        if (action && (await action()) === false) return;
        closeModal();
      }
    });
  }
}

function closeModal() {
  const container = el("modal-container");
  if (container) {
    container.classList.add("modal-closing");
    setTimeout(() => {
      container.classList.add("hidden");
      container.classList.remove("modal-closing");
      const body = el("modal-body");
      if (body) body.innerHTML = "";
    }, 180);
  }
  activeModalConfirm = null;
}

function setupModal() {
  const cancelBtn = el("modal-cancel");
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  const confirmBtn = el("modal-confirm");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", async () => {
      const action = activeModalConfirm;
      if (action && (await action()) === false) return;
      closeModal();
    });
  }
  const container = el("modal-container");
  if (container) {
    container.addEventListener("click", (e) => {
      if (e.target === container) closeModal();
    });
  }
}

function fmt(n) {
  if (n === undefined || n === null) return "0";
  return Number(n).toLocaleString("en-US");
}

function pct(value) {
  return (Math.round(value * 1000) / 10).toFixed(1) + "%";
}

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stat(label, value, sub) {
  return '<div class="stat"><div class="label">' + escapeHtml(label) +
    '</div><div class="value">' + escapeHtml(value) +
    '</div><div class="sub">' + escapeHtml(sub) + '</div></div>';
}

async function copyToClipboard(text, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      document.body.removeChild(t);
    }
    toast("Copied " + (label || text) + " to clipboard");
  } catch {
    toast("Failed to copy", true);
  }
}

function renderEmptyState(text, iconSvg) {
  const icon = iconSvg || '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
  return '<div class="empty-state-box">' + icon + '<p class="empty-state-text">' + escapeHtml(text) + '</p></div>';
}
`;
