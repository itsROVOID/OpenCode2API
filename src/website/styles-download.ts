// Styles for Download page matching Visible Grid style: sharp borders, greyscale aesthetic.
export const WEBSITE_STYLES_DOWNLOAD = `
#download-view {
  width: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.download-header-box {
  position: relative;
  z-index: 10;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 56px 24px;
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
}

.page-grid-headline {
  font-size: clamp(28px, 5vw, 56px);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--grid-text-main);
  margin: 0;
}

.page-grid-subtitle {
  font-size: 15px;
  color: var(--grid-text-muted);
  max-width: 640px;
  margin: 0 auto;
  line-height: 1.6;
}

.release-badge-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px;
  border-radius: 0px !important;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--grid-text-muted);
}

.release-tag-highlight { font-weight: 800; color: var(--grid-text-main); }

.platforms-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  background: var(--grid-bg);
}

.platform-card {
  background: var(--grid-bg);
  border: none;
  border-right: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 32px 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  transition: background 0.2s ease;
  position: relative;
}

.platform-card:last-child { border-right: none; }
.platform-card:hover { background: var(--grid-surface-hover); }
.platform-card.detected { box-shadow: inset 0 0 0 1px var(--grid-text-main); }

.detected-pill {
  position: absolute;
  top: 14px;
  right: 14px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  font-family: ui-monospace, monospace;
  letter-spacing: 0.05em;
  padding: 2px 6px;
  border-radius: 0px !important;
  background: var(--grid-text-main);
  color: var(--grid-bg);
}

.platform-head { display: flex; align-items: center; gap: 14px; }

.platform-icon {
  width: 40px;
  height: 40px;
  border-radius: 0px !important;
  background: transparent;
  border: 1px solid var(--grid-line);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--grid-text-muted);
  flex-shrink: 0;
}

.platform-title { font-size: 18px; font-weight: 700; color: var(--grid-text-main); }
.platform-desc { font-size: 12px; color: var(--grid-text-muted); margin-top: 2px; }
.platform-actions { display: flex; flex-direction: column; gap: 8px; margin-top: auto; }

.asset-download-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 0px !important;
  background: var(--grid-bg);
  border: 1px solid var(--grid-line);
  font-size: 13px;
  font-weight: 600;
  color: var(--grid-text-main);
  cursor: pointer;
  transition: all 0.15s ease;
  text-decoration: none;
}

.asset-download-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }
.asset-download-btn.primary-arch { background: var(--grid-text-main); color: var(--grid-bg); border-color: var(--grid-text-main); font-weight: 700; }
.asset-download-btn.primary-arch:hover { opacity: 0.9; }
.arch-meta { font-size: 11px; font-family: ui-monospace, monospace; opacity: 0.8; }

.other-methods-card {
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 40px 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.methods-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 32px;
}

.method-item { display: flex; flex-direction: column; gap: 10px; }
.method-title { font-size: 16px; font-weight: 700; color: var(--grid-text-main); display: flex; align-items: center; gap: 8px; }
.method-desc { font-size: 13px; color: var(--grid-text-muted); line-height: 1.6; }

.worker-bundle-actions { display: flex; align-items: stretch; gap: 8px; margin-top: auto; }
.worker-dl-btn {
  flex: 1 1 auto;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border-radius: 0px !important;
  border: 1px solid var(--grid-line);
  background: var(--grid-surface);
  color: var(--grid-text-main);
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-decoration: none;
  cursor: pointer;
  box-sizing: border-box;
  transition: all 0.15s ease;
}
.worker-dl-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }
.worker-copy-icon-btn {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border-radius: 0px !important;
  border: 1px solid var(--grid-line);
  background: var(--grid-surface);
  color: var(--grid-text-main);
  cursor: pointer;
  box-sizing: border-box;
  transition: all 0.15s ease;
}
.worker-copy-icon-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }
.worker-copy-icon-btn svg { width: 18px; height: 18px; color: var(--grid-text-main); stroke: var(--grid-text-main); display: block; }

.command-snippet-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 0px !important;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: var(--grid-text-main);
  overflow-x: auto;
}

.command-snippet-bar code {
  white-space: nowrap;
  overflow-x: auto;
}

.command-snippet-bar button {
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  color: var(--grid-text-main);
  border-radius: 0px !important;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: all 0.15s ease;
}
.command-snippet-bar button:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }

@media (max-width: 900px) {
  .platforms-grid { grid-template-columns: 1fr; }
  .platform-card { border-right: none; border-bottom: 1px solid var(--grid-line); }
  .platform-card:last-child { border-bottom: none; }
  .methods-row { grid-template-columns: 1fr; }
}
`;
