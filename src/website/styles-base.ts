// Base stylesheet for OpenCode2API public website: layout, footer, common buttons and typography.
export const WEBSITE_STYLES_BASE = `
* { box-sizing: border-box; margin: 0; padding: 0; }
::selection { background: var(--grid-text-main) !important; color: var(--grid-bg) !important; }
::-moz-selection { background: var(--grid-text-main) !important; color: var(--grid-bg) !important; }

html, body {
  min-height: 100%;
  margin: 0;
  padding: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: var(--fs-md);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  scroll-behavior: smooth;
  overflow-x: clip;
}

a { color: inherit; text-decoration: none; transition: color 0.15s ease; }
a:hover { color: var(--foreground); }

code, pre, .mono {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
}

.site-main-view {
  width: 100%;
  margin: 0;
  padding: 0;
}

.hidden,
.site-main-view.hidden {
  display: none !important;
}

.site-footer {
  position: relative;
  z-index: 10;
  border-top: 1px solid var(--grid-line);
  background: var(--grid-bg);
  padding: 0;
  margin: 0;
  margin-top: auto;
}

.footer-content {
  max-width: var(--content-max);
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sp-4);
  font-size: var(--fs-xs);
  color: var(--grid-text-muted);
  padding: 20px var(--sp-6);
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.footer-credit a {
  color: var(--grid-text-main);
  text-decoration: underline;
  text-underline-offset: 3px;
  font-weight: 600;
  transition: opacity 0.15s ease;
}

.footer-credit a:hover {
  opacity: 0.8;
}

.footer-links {
  display: flex;
  align-items: center;
  gap: var(--sp-5);
}

.footer-links a:hover {
  color: var(--grid-text-main);
}

a.btn-primary,
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 22px;
  border-radius: 0px !important;
  background: var(--grid-text-main);
  color: var(--grid-bg) !important;
  font-size: var(--fs-sm);
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid var(--grid-text-main);
  cursor: pointer;
  transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}

a.btn-primary:hover,
a.btn-primary:focus,
a.btn-primary:active,
.btn-primary:hover {
  color: var(--grid-bg) !important;
  opacity: 0.9;
  transform: translateY(-1px);
}

.btn-primary:active {
  transform: translateY(1px);
}

.btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 22px;
  border-radius: 0px !important;
  background: transparent;
  color: var(--grid-text-main);
  font-size: var(--fs-sm);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid var(--grid-line);
  cursor: pointer;
  transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
}

.btn-ghost:hover {
  background: var(--grid-surface-hover);
  border-color: var(--grid-text-muted);
}

.btn-ghost:active {
  transform: translateY(1px);
}

#toast {
  position: fixed;
  bottom: 24px;
  right: 24px;
  background: var(--grid-surface);
  color: var(--grid-text-main);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 10px 16px;
  font-size: var(--fs-sm);
  font-weight: 600;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  transform: translateY(100px);
  opacity: 0;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  pointer-events: none;
  z-index: 1000;
}

#toast.visible {
  transform: translateY(0);
  opacity: 1;
}
`;
