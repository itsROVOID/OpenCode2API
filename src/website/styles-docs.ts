// Styles for Documentation view matching Visible Grid style.
export const WEBSITE_STYLES_DOCS = `
#docs-view {
  width: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.docs-container-grid {
  display: flex;
  width: 100%;
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  background: var(--grid-bg);
  min-height: 80vh;
}

#docs-sidebar {
  width: 270px;
  flex: 0 0 270px;
  background: var(--grid-bg);
  border-right: 1px solid var(--grid-line);
  padding: 24px 16px;
  position: sticky;
  top: 56px;
  height: calc(100vh - 56px);
  align-self: flex-start;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-sizing: border-box;
  border-radius: 0px !important;
}

.docs-search-wrap { position: relative; width: 100%; display: flex; align-items: center; }

.docs-search-input {
  width: 100%;
  padding: 8px 58px 8px 32px;
  border-radius: 0px !important;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  color: var(--grid-text-main);
  font-family: ui-monospace, monospace;
  font-size: 12px;
  font-weight: 400;
  outline: none;
  box-sizing: border-box;
}

.docs-search-input::placeholder {
  color: var(--grid-text-muted);
  font-weight: 400;
  opacity: 0.8;
}

.docs-search-input:focus { border-color: var(--grid-text-muted); }

.docs-search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
  width: 14px;
  height: 14px;
  color: var(--grid-text-muted);
  pointer-events: none;
}

.docs-search-kbd {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-family: ui-monospace, monospace;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 2px 5px;
  border-radius: 0px !important;
  background: var(--grid-bg);
  border: 1px solid var(--grid-line);
  color: var(--grid-text-muted);
  pointer-events: none;
  user-select: none;
  line-height: 1.2;
}

#docs-nav { display: flex; flex-direction: column; gap: 4px; }

.docs-nav-category {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--grid-text-muted);
  padding: 12px 8px 4px;
}

.docs-nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 0px !important;
  font-size: 13px;
  font-weight: 400;
  color: var(--grid-text-muted);
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  transition: all 0.15s ease;
}

.docs-nav-item:hover { background: var(--grid-surface-hover); color: var(--grid-text-main); }
.docs-nav-item.active { background: var(--grid-surface-hover); color: var(--grid-text-main); font-weight: 700; }

#docs-main {
  flex: 1 1 auto;
  min-width: 0;
  padding: 40px 48px;
  background: var(--grid-bg);
}

.docs-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-family: ui-monospace, monospace;
  color: var(--grid-text-muted);
  margin-bottom: 16px;
}

.docs-article { display: flex; flex-direction: column; gap: 20px; }

.docs-title {
  font-size: clamp(24px, 3.5vw, 36px);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--grid-text-main);
  border-bottom: 1px solid var(--grid-line);
  padding-bottom: 16px;
  margin: 0;
}

.docs-section { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
.docs-h2 { font-size: 20px; font-weight: 700; letter-spacing: -0.01em; color: var(--grid-text-main); margin-top: 16px; }
.docs-h3 { font-size: 16px; font-weight: 700; color: var(--grid-text-main); margin-top: 12px; }
.docs-p { font-size: 14px; color: var(--grid-text-muted); line-height: 1.7; margin: 0; }

.docs-callout {
  border-left: 3px solid var(--grid-text-main);
  background: var(--grid-surface);
  border-radius: 0px !important;
  padding: 14px 18px;
  font-size: 13px;
  color: var(--grid-text-muted);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.docs-callout.tip { border-left-color: var(--grid-text-main); }
.docs-callout.warning { border-left-color: #facc15; }
.docs-callout strong { color: var(--grid-text-main); }

blockquote {
  border-left: 3px solid var(--grid-text-main);
  background: var(--grid-surface);
  border-radius: 0px !important;
  padding: 14px 18px;
  font-size: 13px;
  color: var(--grid-text-muted);
  margin: 12px 0;
}

.docs-code-block {
  position: relative;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  overflow: hidden;
  margin: 8px 0;
}

.docs-code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  background: var(--grid-bg);
  border-bottom: 1px solid var(--grid-line);
  font-size: 11px;
  color: var(--grid-text-muted);
  font-family: ui-monospace, monospace;
}

.docs-code-copy-btn {
  background: transparent;
  border: 1px solid transparent;
  color: var(--grid-text-muted);
  cursor: pointer;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0px !important;
  transition: all 0.15s ease;
  padding: 0;
}

.docs-code-copy-btn:hover { color: var(--grid-text-main); background: var(--grid-surface-hover); border-color: var(--grid-line); }

.docs-code-pre {
  padding: 14px;
  overflow-x: auto;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: var(--grid-text-main);
  margin: 0;
}

.docs-table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 8px 0; }
.docs-table th, .docs-table td { padding: 10px 14px; border: 1px solid var(--grid-line); text-align: left; }
.docs-table th { background: var(--grid-surface); color: var(--grid-text-main); font-weight: 700; }
.docs-table td { color: var(--grid-text-main); }
.docs-table td code,
.docs-section code:not(pre code) {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: var(--grid-text-main);
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  padding: 1px 4px;
}
.docs-p strong { color: var(--grid-text-main); }

.docs-sidebar-backdrop { display: none; }

@media (max-width: 820px) {
  .docs-container-grid { display: block; }
  .docs-sidebar-backdrop {
    display: block; position: fixed; top: 56px; left: 0; right: 0; bottom: 0;
    background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
    z-index: 135; opacity: 0; visibility: hidden; pointer-events: none;
    transition: opacity 0.22s ease, visibility 0.22s ease;
  }
  .docs-sidebar-backdrop.is-open { opacity: 1; visibility: visible; pointer-events: auto; }
  #docs-sidebar {
    position: fixed; top: 56px; left: 0; bottom: 0; width: min(300px, 84vw);
    height: calc(100vh - 56px); z-index: 140; border-right: 1px solid var(--grid-line);
    border-bottom: none; box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45);
    transform: translateX(-100%); transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }
  #docs-sidebar.is-open { transform: translateX(0); }
  #docs-main { padding: 24px 16px 40px; width: 100%; max-width: 100%; }
}
`;
