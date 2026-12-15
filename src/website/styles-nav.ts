// Header navigation and brand styling for website matching Visible Grid style.
export const WEBSITE_STYLES_NAV = `
.header-wrapper-grid {
  position: sticky;
  top: 0;
  z-index: 100;
  width: 100%;
}

#site-header {
  position: relative;
  width: 100%;
  height: 56px;
  background: color-mix(in srgb, var(--grid-bg) 85%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--grid-line);
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: stretch;
  padding: 0;
}

.header-brand-group {
  display: flex;
  align-items: stretch;
  height: 100%;
}

.site-brand-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  font-family: ui-monospace, monospace;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--grid-text-main);
  text-decoration: none;
  cursor: pointer;
  border-right: 1px solid var(--grid-line);
  transition: background 0.15s ease;
}

.site-brand-wrap:hover {
  background: var(--grid-surface-hover);
}

.site-brand-logo {
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.site-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 16px;
}

.nav-link {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 0px !important;
  transition: all 0.15s ease;
}

.nav-link:hover, .nav-link.active {
  color: var(--grid-text-main);
  background: var(--grid-surface-hover);
}

.nav-splitter-dot {
  color: var(--grid-text-muted);
  font-size: 11px;
  user-select: none;
  display: inline-flex;
  align-items: center;
  opacity: 0.5;
}

.header-actions {
  display: flex;
  align-items: stretch;
  border-left: 1px solid var(--grid-line);
}

.github-repo-card {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  height: 100%;
  border: none;
  border-right: 1px solid var(--grid-line);
  background: transparent;
  color: var(--grid-text-main);
  text-decoration: none;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  transition: background 0.15s ease;
  white-space: nowrap;
}

.github-repo-card:hover {
  background: var(--grid-surface-hover);
}

.github-repo-card svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.github-star-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  font-size: 10px;
  font-weight: 700;
  color: var(--grid-text-muted);
}

.theme-combobox-wrapper {
  position: relative;
  display: flex;
  align-items: stretch;
}

.theme-toggle-btn {
  width: 52px;
  height: 100%;
  border-radius: 0px !important;
  border: none;
  background: transparent;
  color: var(--grid-text-main);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease;
}

.theme-toggle-btn:hover {
  background: var(--grid-surface-hover);
}

.theme-combobox-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 1px;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.25);
  min-width: 130px;
  z-index: 200;
  padding: 4px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(-6px) scale(0.98);
  transform-origin: top right;
  transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1), transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.18s ease;
}

.theme-combobox-menu.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}

.theme-option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: var(--grid-text-main);
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: background 0.15s ease;
}

.theme-option:hover {
  background: var(--grid-surface-hover);
}
`;
