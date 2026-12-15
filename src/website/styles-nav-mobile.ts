// Mobile responsive navigation drawer, hamburger morph icon, and mobile theme switcher styles.
export const WEBSITE_STYLES_NAV_MOBILE = `
.mobile-menu-toggle {
  display: none;
  width: 52px;
  height: 100%;
  border: none;
  background: transparent;
  color: var(--grid-text-main);
  cursor: pointer;
  padding: 0;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease;
}

.mobile-menu-toggle:hover {
  background: var(--grid-surface-hover);
}

.docs-sidebar-toggle {
  display: none !important;
  width: 52px;
  height: 100%;
  border: none;
  border-right: 1px solid var(--grid-line);
  background: transparent;
  color: var(--grid-text-main);
  cursor: pointer;
  padding: 0;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease;
}

.docs-sidebar-toggle:hover {
  background: var(--grid-surface-hover);
}

.hamburger-box {
  width: 18px;
  height: 12px;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.hamburger-line {
  display: block;
  width: 100%;
  height: 1.5px;
  background: var(--grid-text-main);
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease;
  transform-origin: center;
}

.mobile-menu-toggle.is-open .hamburger-line.line-1,
.docs-sidebar-toggle.is-open .hamburger-line.line-1 {
  transform: translateY(5.25px) rotate(45deg);
}

.mobile-menu-toggle.is-open .hamburger-line.line-2,
.docs-sidebar-toggle.is-open .hamburger-line.line-2 {
  opacity: 0;
  transform: scaleX(0);
}

.mobile-menu-toggle.is-open .hamburger-line.line-3,
.docs-sidebar-toggle.is-open .hamburger-line.line-3 {
  transform: translateY(-5.25px) rotate(-45deg);
}

.mobile-menu-drawer {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--grid-bg);
  border-bottom: 1px solid var(--grid-line);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
  z-index: 150;
  display: flex;
  flex-direction: column;
  padding: 16px 20px 24px;
  gap: 20px;
  transform: translateY(-10px);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease, visibility 0.22s ease;
}

.mobile-menu-drawer.is-open {
  transform: translateY(0);
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
}

.mobile-menu-links {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mobile-menu-link {
  font-family: ui-monospace, monospace;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
  padding: 10px 12px;
  border-radius: 0px !important;
  background: transparent;
  transition: background 0.15s ease, color 0.15s ease;
}

.mobile-menu-link:hover,
.mobile-menu-link.active {
  background: var(--grid-surface-hover);
  color: var(--grid-text-main);
}

.mobile-menu-footer {
  border-top: 1px solid var(--grid-line);
  padding-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mobile-theme-label {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
}

.mobile-theme-switches {
  display: flex;
  align-items: center;
  gap: 6px;
}

.mobile-theme-btn {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  padding: 6px 10px;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  color: var(--grid-text-muted);
  cursor: pointer;
  border-radius: 0px !important;
  transition: all 0.15s ease;
}

.mobile-theme-btn:hover,
.mobile-theme-btn.active {
  background: var(--grid-text-main);
  color: var(--grid-bg);
  border-color: var(--grid-text-main);
}

@media (max-width: 820px) {
  #site-header {
    grid-template-columns: 1fr auto;
  }
  .site-nav {
    display: none;
  }
  .theme-combobox-wrapper {
    display: none;
  }
  .mobile-menu-toggle {
    display: flex;
  }
  body.is-docs-route .docs-sidebar-toggle {
    display: flex !important;
  }
}

@media (max-width: 600px) {
  .github-repo-card {
    width: 52px;
    padding: 0;
    justify-content: center;
  }
  .github-repo-card .gh-text,
  .github-repo-card .github-star-badge {
    display: none;
  }
}
`;
