// Base stylesheet: reset, typography, layout container, mobile topbar, drawer and media queries.
export const WEBUI_STYLES_BASE = `
* { box-sizing: border-box; margin: 0; padding: 0; }
::selection { background: #ffffff !important; color: #121212 !important; }
::-moz-selection { background: #ffffff !important; color: #121212 !important; }

html, body {
  height: 100%;
  background: var(--background);
  color: var(--foreground);
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  font-size: var(--fs-md);
  font-weight: 400;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--muted) 40%, transparent) transparent;
}

* {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--muted) 40%, transparent) transparent;
}
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--muted) 35%, transparent); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: var(--muted); }

a { color: var(--foreground); text-decoration: none; }
a:hover { color: var(--accent); }

code, pre, .mono {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  font-size: var(--fs-sm);
}

#layout {
  display: flex;
  min-height: 100%;
  width: 100%;
}

#sidebar {
  width: var(--sidebar-w);
  flex: 0 0 var(--sidebar-w);
  background: var(--background);
  border: none;
  border-right: 1px solid var(--separator);
  padding: var(--sp-6) var(--sp-3);
  position: sticky;
  top: 0;
  height: 100vh;
  max-height: 100vh;
  align-self: flex-start;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}

#main-area {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}

.sidebar-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 var(--sp-2) var(--sp-3); margin-bottom: 6px; min-height: 28px;
}
#brand {
  display: flex; align-items: center; font-size: var(--fs-lg);
  font-weight: 600; letter-spacing: -0.015em; color: var(--foreground);
}
.sidebar-toggle-btn {
  position: fixed; top: 24px; left: calc(var(--sidebar-w) - 44px); z-index: 50;
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: var(--r-sm); background: transparent;
  border: none; color: var(--muted); cursor: pointer;
  transition: left 0.25s cubic-bezier(0.16, 1, 0.3, 1), top 0.25s cubic-bezier(0.16, 1, 0.3, 1), background 120ms ease, color 120ms ease;
  padding: 0; flex-shrink: 0;
}
.sidebar-toggle-btn:hover { background: var(--surface-secondary); color: var(--foreground); }
body.sidebar-collapsed .sidebar-toggle-btn { left: 24px; top: 24px; }

.sidebar-profile {
  display: flex; align-items: center; gap: 10px; padding: 6px 10px;
  margin: 0 4px var(--sp-4); border-radius: var(--r-md); cursor: pointer;
  background: transparent; transition: background 120ms ease; user-select: none;
}
.sidebar-profile:hover { background: var(--surface-secondary); }
.profile-orb {
  position: relative; width: 34px; height: 34px; border-radius: 50%;
  overflow: hidden; flex-shrink: 0; box-shadow: 0 0 14px rgba(168, 85, 247, 0.4);
}
.orb-inner {
  position: absolute; inset: -50%; width: 200%; height: 200%;
  background: conic-gradient(from 0deg, #6366f1, #a855f7, #ec4899, #06b6d4, #6366f1);
  animation: orb-spin 6s linear infinite; filter: blur(4px);
}
@keyframes orb-spin {
  0% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(180deg) scale(1.08); }
  100% { transform: rotate(360deg) scale(1); }
}
.profile-meta { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
.profile-name { font-size: 13px; font-weight: 600; color: var(--foreground); line-height: 1.2; }
.profile-badge {
  align-self: flex-start; font-size: 10px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); line-height: 1;
}
.sidebar-footer { padding-top: var(--sp-4); }
.nav-group { margin-bottom: var(--sp-4); }
.nav-group h3 {
  font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;
  color: var(--muted); padding: 0 var(--sp-3) var(--sp-2);
}
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 8px 14px; margin-bottom: 4px;
  border-radius: var(--r-full); color: var(--muted); font-size: 13px; font-weight: 500;
  border: none; background: transparent; transition: all 120ms ease; user-select: none;
  cursor: pointer; text-decoration: none;
}
.nav-item .nav-icon {
  width: 16px; height: 16px; stroke: currentColor; opacity: 0.75; flex-shrink: 0;
  transition: opacity 120ms ease;
}
.nav-item:hover { background: var(--surface-secondary); color: var(--foreground); }
.nav-item:hover .nav-icon { opacity: 1; }
.nav-external-icon { margin-left: auto; opacity: 0.6; color: var(--muted); transition: all 120ms ease; }
.nav-item:hover .nav-external-icon { opacity: 1; color: var(--foreground); }
.nav-item.active { background: var(--surface-secondary); color: var(--foreground); font-weight: 600; }
.nav-item.active .nav-icon { opacity: 1; stroke-width: 2.2; }
.logout-btn {
  width: 100%; justify-content: flex-start; text-align: left; padding: 10px 14px; margin-bottom: 0;
}
.logout-btn:hover { background: color-mix(in srgb, #ef4444 14%, transparent); color: #ef4444; }

.password-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}
.password-wrap input { padding-right: 38px; }
.password-toggle {
  position: absolute; right: 8px; background: transparent; border: none;
  padding: 4px; cursor: pointer; color: var(--muted); border-radius: 4px;
  display: inline-flex; align-items: center; justify-content: center;
}
.password-toggle:hover { color: var(--foreground); }
.password-toggle svg { width: 16px; height: 16px; }

#content {
  flex: 1 1 auto;
  width: 100%;
  max-width: var(--content-max, 1280px);
  margin: 0 auto;
  padding: 32px 36px 48px;
  min-width: 0;
  transition: max-width 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

body.sidebar-collapsed #content {
  max-width: calc(var(--content-max, 1280px) + var(--sidebar-w, 240px));
}

#mobile-nav { display: none; }
#sidebar-backdrop { display: none; }

@media (max-width: 768px) {
  body.drawer-open { overflow: hidden; }
  .sidebar-toggle-btn { display: none !important; }

  #mobile-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    padding: 0 var(--sp-4);
    position: sticky;
    top: 0;
    z-index: 45;
    background: rgba(18, 18, 18, 0.88);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--separator);
  }

  .mobile-brand {
    font-size: var(--fs-md);
    font-weight: 600;
    color: var(--foreground);
  }

  #menu-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: var(--r-md);
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    color: #ffffff !important;
    cursor: pointer;
    transition: transform 120ms ease, opacity 120ms ease;
  }
  #menu-toggle svg { fill: currentColor !important; }
  #menu-toggle:active { transform: scale(0.95); }

  #sidebar-backdrop {
    display: block; position: fixed; inset: 0; background: var(--backdrop);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    z-index: 50; opacity: 0; pointer-events: none;
    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }

  body.drawer-open #sidebar-backdrop { opacity: 1; pointer-events: auto; }

  #sidebar {
    position: fixed; top: 0; left: 0; bottom: 0; z-index: 55;
    width: min(280px, 82vw); transform: translateX(-100%);
    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 0 32px rgba(0, 0, 0, 0.7);
    border-right: 1px solid var(--separator); overflow-y: auto; padding-bottom: var(--sp-6);
  }

  body.drawer-open #sidebar { transform: translateX(0); }
  #content { padding: var(--sp-4) var(--sp-4) var(--sp-10); }
}

@media (min-width: 769px) {
  #mobile-nav { display: none !important; }
  #sidebar-backdrop { display: none !important; }
  #sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    max-height: 100vh;
    align-self: flex-start;
    transform: none !important;
    margin-left: 0;
    transition: margin-left 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                border-color 0.25s ease;
  }
  body.sidebar-collapsed #sidebar {
    margin-left: calc(-1 * var(--sidebar-w));
    border-right-color: transparent;
  }
}
`;
