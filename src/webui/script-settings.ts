// The settings and tools pages of the control WebUI: Playground (AI Chat), Rotation, Config, Account, Logs.
export const WEBUI_SETTINGS_PAGES = `
async function loadPlayground() {
  if (typeof loadChatPlayground === "function") {
    return loadChatPlayground();
  }
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Playground</h1>' +
    '<p>Send a test request through the proxy</p></div></div>' +
    '<div class="card"><h2>Request</h2>' +
    '<div class="row">' +
    '<div class="field"><label>Protocol</label>' +
    renderCombobox("pg-protocol", [
      { value: "chat", label: "chat" },
      { value: "responses", label: "responses" },
      { value: "anthropic", label: "anthropic" },
    ], "chat", "100%") +
    '</div>' +
    '<div class="field"><label>Model</label><input id="pg-model" placeholder="model id"></div>' +
    '</div>' +
    '<div class="field"><label>Body</label><textarea id="pg-body">' +
    '{"model":"","messages":[{"role":"user","content":"Hello"}]}' +
    '</textarea><div class="hint">The model field is filled in from the box above.</div></div>' +
    '<button class="primary" id="pg-send">Send request</button>' +
    '</div>' +
    '<div class="card"><h2>Response</h2><pre id="pg-result" class="mono">' +
    'No request sent yet.</pre></div>'
  );
  bindCombobox("pg-protocol");
  el("pg-send").addEventListener("click", sendPlayground);
}

async function sendPlayground() {
  const protocol = getComboboxVal("pg-protocol") || "chat";
  const model = el("pg-model").value.trim();
  let body;
  try {
    body = JSON.parse(el("pg-body").value);
  } catch {
    toast("The body must be valid JSON", true);
    return;
  }
  body.model = model;
  el("pg-result").textContent = "Sending...";
  try {
    const result = await api("/api/debug/inference", {
      method: "POST",
      body: JSON.stringify({ protocol, request: body }),
    });
    el("pg-result").textContent = JSON.stringify(result, null, 2);
  } catch (error) {
    el("pg-result").textContent = error.message;
    toast(error.message, true);
  }
}

async function loadAccount() {
  const eye = '<button type="button" class="password-toggle" title="Toggle password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>';
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Account</h1>' +
    '<p>Change the WebUI credentials</p></div></div>' +
    '<div class="card"><h2>Credentials</h2>' +
    '<div class="field"><label>Current password</label><div class="password-wrap"><input id="acc-current" type="password">' + eye + '</div></div>' +
    '<div class="field"><label>New username</label><input id="acc-username" placeholder="leave empty to keep"></div>' +
    '<div class="field"><label>New password</label><div class="password-wrap"><input id="acc-password" type="password" placeholder="leave empty to keep">' + eye + '</div></div>' +
    '<div class="form-actions"><button class="primary" id="acc-save">Update</button></div></div>'
  );
  el("acc-save").addEventListener("click", saveAccount);
}

async function saveAccount() {
  const body = {
    current_password: el("acc-current").value,
    username: el("acc-username").value.trim(),
    new_password: el("acc-password").value,
  };
  try {
    const result = await api("/api/account", { method: "PUT", body: JSON.stringify(body) });
    if (result && result.csrf_token) {
      state.csrf = result.csrf_token;
    }
    if (result && result.username && el("sidebar-username")) {
      el("sidebar-username").textContent = result.username;
    }
    el("acc-current").value = "";
    el("acc-username").value = "";
    el("acc-password").value = "";
    toast("Account updated successfully");
  } catch (error) {
    toast(error.message, true);
  }
}

const LOADERS = {
  dashboard: loadOverview,
  overview: loadOverview,
  models: loadModels,
  keys: loadKeys,
  quota: loadQuota,
  playground: loadPlayground,
  config: loadConfig,
  account: loadAccount,
  logs: loadLogs,
};

let renderToken = 0;

async function render() {
  const ctx = getRouterContext();
  if (ctx.base) state.base = ctx.base;
  const page = LOADERS[ctx.page] ? ctx.page : "dashboard";
  const subPart = ctx.subId ? ("/" + encodeURIComponent(ctx.subId)) : "";
  const prefix = ctx.base || state.base || "";
  const expectedPath = prefix + "/" + page + subPart;

  if (location.hash || location.pathname !== expectedPath) {
    history.replaceState({ page, subId: ctx.subId }, "", expectedPath);
  }

  const currentToken = ++renderToken;
  state.page = page;
  renderNav();
  if (state.page !== "logs" && logSource) {
    logSource.close();
    logSource = null;
  }
  markActive();

  if (typeof showSkeletonLoading === "function") {
    showSkeletonLoading(state.page);
  }

  try {
    await LOADERS[state.page]();
  } catch (error) {
    if (currentToken === renderToken) {
      el("content").innerHTML = '<div class="empty">' + escapeHtml(error.message) + '</div>';
    }
  }
}

async function login(event) {
  event.preventDefault();
  const username = (el("login-user") ? el("login-user").value : "").trim();
  const password = el("login-pass") ? el("login-pass").value : "";
  if (state.isSignup && !password) {
    toast("Please enter a password to secure your account", true);
    return;
  }
  const endpoint = state.isSignup ? "/api/auth/setup" : "/api/auth/login";
  try {
    const result = await api(endpoint, {
      method: "POST",
      body: JSON.stringify({ username: username || "admin", password }),
    });
    state.csrf = result.csrf_token;
    state.isSignup = false;
    if (el("sidebar-username")) el("sidebar-username").textContent = result.username || username || "admin";
    showApp();
    if (typeof initUpdateChecker === "function") initUpdateChecker();
    await render();
  } catch (error) {
    toast(error.message, true);
  }
}

async function boot() {
  setupThemeSwitcher();
  setupDrawer();
  setupModal();
  setupLogout();
  setupProfileNav();
  setupPasswordToggles();
  setupRouting();
  const ctx = typeof getRouterContext === "function" ? getRouterContext() : null;
  if (ctx && ctx.base) state.base = ctx.base;
  renderNav();
  el("login-form").addEventListener("submit", login);
  const toggleBtn = el("login-mode-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      setAuthMode(!state.isSignup);
    });
  }
  try {
    const session = await api("/api/auth/session");
    state.csrf = session.csrf_token;
    if (session.username && el("sidebar-username")) el("sidebar-username").textContent = session.username;
    showApp();
    if (typeof initUpdateChecker === "function") initUpdateChecker();
    await render();
  } catch {
    if (el("app") && !el("app").classList.contains("hidden")) {
      showLogin();
    }
  }
}

boot();
`;
