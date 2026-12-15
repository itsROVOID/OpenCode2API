// Landing page hero and call-to-action styles matching Visible Grid style.
export const WEBSITE_STYLES_LANDING = `
#landing-view {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  min-height: 100vh;
}

.hero-box-frame {
  position: relative;
  z-index: 60;
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  box-sizing: border-box;
  min-height: calc(100vh - 182px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-section {
  position: relative;
  width: 100%;
  padding: 56px 24px 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 14px;
  box-sizing: border-box;
}

.hero-headline {
  font-size: clamp(38px, 8.5vw, 88px);
  font-weight: 900;
  letter-spacing: -0.04em;
  line-height: 0.98;
  color: var(--grid-text-main);
  text-transform: uppercase;
  max-width: 960px;
  margin: 0 0 6px;
  text-shadow: 0 0 30px rgba(255, 255, 255, 0.05);
}

.hero-subtitle {
  font-family: ui-monospace, monospace;
  font-size: clamp(12px, 1.8vw, 15px);
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
  max-width: 800px;
}

[data-theme="light"] .hero-subtitle {
  color: var(--grid-text-main);
}

.hero-desc {
  font-size: 14px;
  color: var(--grid-text-muted);
  max-width: 620px;
  line-height: 1.6;
  margin: 4px auto 10px;
}

.hero-cta-group {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 4px;
}

.hero-download-dropdown-wrap {
  position: relative;
  display: inline-flex;
}

.hero-download-split-btn {
  display: inline-flex;
  align-items: stretch;
  height: 40px;
  border-radius: 0px !important;
  background: var(--grid-text-main);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
}

.hero-download-main-btn {
  height: 100%;
  padding: 0 16px;
  font-size: 13px;
  font-weight: 700;
  color: var(--grid-bg);
  background: var(--grid-text-main);
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 0px !important;
  transition: opacity 0.15s ease;
}

.hero-download-main-btn:hover {
  opacity: 0.9;
}

.hero-download-toggle-btn {
  height: 100%;
  padding: 0 10px;
  background: var(--grid-text-main);
  border: none;
  border-left: 1px solid color-mix(in srgb, var(--grid-bg) 25%, transparent);
  color: var(--grid-bg);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0px !important;
  transition: opacity 0.15s ease;
}

.hero-download-toggle-btn:hover {
  opacity: 0.85;
}

.hero-platform-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  min-width: 210px;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  z-index: 100;
  display: flex;
  flex-direction: column;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(-6px) scale(0.98);
  transform-origin: top left;
  transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1), transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.18s ease;
}

.hero-platform-menu.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}

.platform-menu-item {
  padding: 10px 14px;
  font-size: 12px;
  font-weight: 600;
  color: var(--grid-text-muted);
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--grid-line);
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.platform-menu-item:last-child {
  border-bottom: none;
}

.platform-menu-item:hover {
  background: var(--grid-surface-hover);
  color: var(--grid-text-main);
}

.hero-deploy-btn {
  height: 40px;
  padding: 0 18px;
  font-size: 13px;
  font-weight: 700;
  border-radius: 0px !important;
  border: 1px solid var(--grid-line);
  background: transparent;
  color: var(--grid-text-main);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.hero-deploy-btn:hover {
  background: var(--grid-surface-hover);
  border-color: var(--grid-text-muted);
}

.quickstart-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.quickstart-label {
  font-size: 12px;
  color: var(--grid-text-muted);
  font-family: ui-monospace, monospace;
  text-transform: lowercase;
  letter-spacing: 0.05em;
}

.quickstart-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 7px 12px;
  box-sizing: border-box;
}

.quickstart-code {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: var(--grid-text-main);
}

.quickstart-copy-btn {
  background: transparent;
  border: none;
  color: var(--grid-text-muted);
  cursor: pointer;
  padding: 2px 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0px !important;
  transition: color 0.15s ease;
}

.quickstart-copy-btn:hover {
  color: var(--grid-text-main);
}

@media (max-width: 768px) {
  .hero-section { padding: 36px 16px 24px; }
}
`;
