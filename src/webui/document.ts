import { THEME_TOKENS } from "./theme.js";
import { WEBUI_STYLES } from "./styles.js";
import {
  WEBUI_CORE,
  WEBUI_ROUTER,
  WEBUI_COMBOBOX,
  WEBUI_SEGMENTED,
  WEBUI_THEME,
  WEBUI_MONITOR_PAGES,
  WEBUI_KEYS_PAGE,
  WEBUI_MODELS_PAGE,
  WEBUI_LOGS_PAGE,
  WEBUI_UPDATE,
  WEBUI_CONFIG_PAGE,
  WEBUI_SKELETON,
  WEBUI_SETTINGS_PAGES,
  WEBUI_CHAT_STATE,
  WEBUI_CHAT_MARKDOWN,
  WEBUI_CHAT_VIEW,
  WEBUI_CHAT_SEARCH,
  WEBUI_CHAT_INPUT,
  WEBUI_CHAT_COMPOSER,
  WEBUI_CHAT_PROCESS,
  WEBUI_CHAT_PREVIEW,
} from "./script.js";

// The WebUI application script, inlined into a single self-contained document.
export const WEBUI_SCRIPT = `${WEBUI_CORE}${WEBUI_ROUTER}${WEBUI_COMBOBOX}${WEBUI_SEGMENTED}${WEBUI_THEME}${WEBUI_MONITOR_PAGES}${WEBUI_KEYS_PAGE}${WEBUI_MODELS_PAGE}${WEBUI_LOGS_PAGE}${WEBUI_UPDATE}${WEBUI_CONFIG_PAGE}${WEBUI_SKELETON}${WEBUI_SETTINGS_PAGES}${WEBUI_CHAT_STATE}${WEBUI_CHAT_MARKDOWN}${WEBUI_CHAT_VIEW}${WEBUI_CHAT_SEARCH}${WEBUI_CHAT_INPUT}${WEBUI_CHAT_COMPOSER}${WEBUI_CHAT_PROCESS}${WEBUI_CHAT_PREVIEW}`;

// The WebUI markup with mobile navigation, collapsible drawer backdrop, and modal dialogs.
const WEBUI_BODY = `
<div id="login" class="hidden">
  <div class="card">
    <h1>OpenCode2API Control Panel</h1>
    <p>Sign in to access and manage the OpenCode2API control panel gateway.</p>
    <form id="login-form">
      <div class="field">
        <label for="login-user">Username</label>
        <input id="login-user" autocomplete="username">
      </div>
      <div class="field">
        <label for="login-pass">Password</label>
        <div class="password-wrap">
          <input id="login-pass" type="password" autocomplete="current-password">
          <button type="button" class="password-toggle" title="Toggle password">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          </button>
        </div>
      </div>
      <button class="primary" type="submit" style="width:100%">Sign in</button>
      <div style="margin-top:12px;text-align:center">
        <button id="login-mode-toggle" type="button" style="background:none;border:none;color:var(--accent);font-size:12px;cursor:pointer;padding:4px 8px;text-decoration:underline">First-time setup? Create admin account</button>
      </div>
    </form>
    <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);font-size:12px;color:var(--muted);line-height:1.5">
      <p style="margin:0 0 10px 0;font-size:12px;line-height:1.5">OpenCode2API is a high-performance universal API router compatible with OpenAI, Responses, and Anthropic Claude specifications for OpenCode Zen and Go models.</p>
      <div style="display:flex;gap:12px;align-items:center">
        <a href="https://opencode2api.rovoid.tech/docs" target="_blank" rel="noopener noreferrer" style="color:var(--muted);text-decoration:none">Documentation</a>
      </div>
    </div>
  </div>
</div>

<div id="sidebar-backdrop"></div>

<div id="app" class="hidden">
  <header id="mobile-nav">
    <button id="menu-toggle" aria-label="Toggle navigation" aria-expanded="false">
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
        <path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path>
      </svg>
    </button>
    <div class="mobile-brand">OpenCode2API</div>
    <div style="width:36px"></div>
  </header>
  <div id="layout">
    <aside id="sidebar">
      <div>
        <div class="sidebar-header">
          <div class="sidebar-brand-wrap">
            <button id="sidebar-back-btn" class="sidebar-back-btn chat-back-btn" aria-label="Back to dashboard" title="Back to dashboard">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div id="brand">OpenCode2API</div>
          </div>
          <button id="sidebar-toggle" class="sidebar-toggle-btn" aria-label="Collapse sidebar" title="Collapse sidebar">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path fill="currentColor" fill-rule="evenodd" d="M6 3.5h6A1.5 1.5 0 0 1 13.5 5v6a1.5 1.5 0 0 1-1.5 1.5H6zm-1.5 0H4A1.5 1.5 0 0 0 2.5 5v6A1.5 1.5 0 0 0 4 12.5h.5zM1 5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" clip-rule="evenodd"></path>
            </svg>
          </button>
        </div>
        <div class="sidebar-profile">
          <div class="profile-orb">
            <div class="orb-inner"></div>
          </div>
          <div class="profile-meta">
            <span class="profile-name" id="sidebar-username">admin</span>
            <span class="profile-badge">Admin</span>
          </div>
        </div>
        <nav id="nav"></nav>
      </div>
      <div class="sidebar-footer">
        <div class="sidebar-footer-actions">
          <button id="sidebar-logout" class="nav-item logout-btn">
            <svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            <span>Log out</span>
          </button>
          <button id="sidebar-update-btn" class="sidebar-update-btn hidden" type="button" aria-label="Update available" title="Update available">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="16 12 12 8 8 12"></polyline><line x1="12" y1="16" x2="12" y2="8"></line></svg>
          </button>
          <div class="theme-combobox-wrapper">
            <button id="theme-toggle-btn" class="theme-toggle-btn" type="button" aria-label="Switch theme" aria-haspopup="listbox" aria-expanded="false" title="Switch theme (System / Dark / Light)">
              <svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            </button>
            <div id="theme-combobox-menu" class="theme-combobox-menu" role="listbox" aria-label="Select theme" hidden>
              <button class="theme-option" type="button" role="option" data-theme-value="system" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg></span>
                <span class="theme-opt-label">System</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
              <button class="theme-option" type="button" role="option" data-theme-value="dark" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg></span>
                <span class="theme-opt-label">Dark</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
              <button class="theme-option" type="button" role="option" data-theme-value="light" aria-selected="false">
                <span class="theme-opt-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg></span>
                <span class="theme-opt-label">Light</span>
                <span class="theme-opt-check" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
    <div id="main-area">
      <main id="content"></main>
    </div>
  </div>
</div>

<div id="modal-container" class="hidden">
  <div class="modal-box">
    <h2 id="modal-title">Control Panel Action</h2>
    <div id="modal-body"></div>
    <div class="modal-actions">
      <button id="modal-cancel" class="ghost">Cancel</button>
      <button id="modal-confirm" class="primary">Confirm</button>
    </div>
  </div>
</div>

<div id="toast"></div>
`;

// buildWebUIHTML renders the complete WebUI document.
export function buildWebUIHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#09090b">
<meta name="referrer" content="no-referrer">
<meta name="description" content="OpenCode2API - Universal OpenAI, Responses and Anthropic compatible API router for OpenCode Zen and Go models.">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z' fill='%23FFFFFF' fill-rule='evenodd'/%3E%3C/svg%3E">
<link rel="alternate icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="./">
<!-- Open Graph / Facebook -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="OpenCode2API">
<meta property="og:title" content="OpenCode2API Control Panel — Universal OpenCode AI Gateway">
<meta property="og:description" content="Universal API router and control WebUI for OpenCode Zen and Go models.">
<meta property="og:image" content="og-image.png">
<meta property="og:image:secure_url" content="og-image.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenCode2API Control Panel — Universal OpenCode AI Gateway">
<meta property="og:locale" content="en_US">
<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="OpenCode2API Control Panel — Universal OpenCode AI Gateway">
<meta name="twitter:description" content="Universal API router and control WebUI for OpenCode Zen and Go models.">
<meta name="twitter:image" content="og-image.png">
<meta name="twitter:image:alt" content="OpenCode2API Control Panel — Universal OpenCode AI Gateway">
<title>OpenCode2API Control Panel — Universal OpenCode AI Gateway</title>
<script>
(function(){
  try {
    var p = localStorage.getItem("opencode_theme_preference") || "system";
    var m = p === "dark" || p === "light" ? p : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", m);
    document.documentElement.setAttribute("data-theme-preference", p);
  } catch (e) {}
})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${THEME_TOKENS}
${WEBUI_STYLES}
</style>
</head>
<body>
${WEBUI_BODY}
<script>
${WEBUI_SCRIPT}
</script>
</body>
</html>
`;
}

// The WebUI document, built once at module load.
export const WEBUI_HTML = buildWebUIHTML();
