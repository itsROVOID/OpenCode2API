// Styles for Cloudflare deployment view matching Visible Grid style.
export const WEBSITE_STYLES_DEPLOY = `
#deploy-view {
  width: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.deploy-header-box {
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

.deploy-card {
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 40px 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  box-sizing: border-box;
}

.deploy-card-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--grid-text-main);
}

.deploy-step { display: flex; flex-direction: column; gap: 10px; }
.step-label { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: var(--grid-text-main); }
.step-number { width: 22px; height: 22px; border-radius: 0px !important; background: var(--grid-surface); border: 1px solid var(--grid-line); font-size: 11px; font-weight: 700; font-family: ui-monospace, monospace; display: flex; align-items: center; justify-content: center; color: var(--grid-text-main); }
.deploy-input-wrap { position: relative; width: 100%; display: flex; align-items: center; }
.deploy-input { width: 100%; padding: 10px 42px 10px 14px; border-radius: 0px !important; background: var(--grid-surface); border: 1px solid var(--grid-line); color: var(--grid-text-main); font-size: 13px; font-family: ui-monospace, monospace; outline: none; box-sizing: border-box; transition: border-color 0.15s ease; }
.deploy-paste-btn { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; background: transparent; border: 1px solid transparent; color: var(--grid-text-muted); cursor: pointer; border-radius: 0px !important; transition: all 0.15s ease; padding: 0; }
.deploy-paste-btn:hover { color: var(--grid-text-main); background: var(--grid-surface-hover); border-color: var(--grid-line); }
.deploy-input:focus { border-color: var(--grid-text-muted); }
.deploy-guide-callout { background: var(--grid-surface); border: 1px solid var(--grid-line); border-radius: 0px !important; padding: 12px 14px; font-size: 12px; color: var(--grid-text-muted); line-height: 1.6; }
.deploy-guide-callout strong { color: var(--grid-text-main); }
.deploy-guide-callout a { color: var(--grid-text-main); text-decoration: underline; text-underline-offset: 2px; }
.deploy-status-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-family: ui-monospace, monospace; padding: 4px 8px; border-radius: 0px !important; border: 1px solid var(--grid-line); background: var(--grid-surface); }
#deploy-token-status:empty { display: none; }
.deploy-status-badge.ok { color: #4ade80; border-color: #4ade80; }
.deploy-status-badge.bad { color: #f87171; border-color: #f87171; }
.cf-one-click-btn,
.cf-one-click-btn:hover,
.cf-one-click-btn:focus,
.cf-one-click-btn:active {
  color: var(--grid-bg) !important;
}
#btn-auto-deploy { background: var(--grid-text-main); color: var(--grid-bg); border: 1px solid var(--grid-text-main); border-radius: 0px !important; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 12px 20px; cursor: pointer; transition: all 0.15s ease; }
#btn-auto-deploy:hover:not(:disabled) { opacity: 0.9; }
#btn-auto-deploy:disabled { opacity: 0.5; cursor: not-allowed; }

.deploy-result-box { display: flex; flex-direction: column; gap: 16px; }
.deploy-result-box.hidden { display: none !important; }
.deploy-result-card { background: var(--grid-surface); border: 1px solid #4ade80; border-radius: 0px !important; padding: 24px; display: flex; flex-direction: column; gap: 18px; box-sizing: border-box; }
.result-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
.result-status-pill { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; color: #4ade80; font-family: ui-monospace, monospace; text-transform: uppercase; }
.result-worker-tag { font-size: 11px; font-family: ui-monospace, monospace; color: var(--grid-text-muted); }
.result-row { display: flex; flex-direction: column; gap: 6px; }
.result-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--grid-text-muted); font-family: ui-monospace, monospace; }
.result-value-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--grid-bg); border: 1px solid var(--grid-line); padding: 8px 12px; box-sizing: border-box; flex-wrap: wrap; }
.result-link { font-family: ui-monospace, monospace; font-size: 13px; color: var(--grid-text-main); text-decoration: underline; text-underline-offset: 3px; word-break: break-all; }
.result-link:hover { color: #4ade80; }
.result-code { font-family: ui-monospace, monospace; font-size: 13px; color: var(--grid-text-main); word-break: break-all; }
.result-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.result-icon-btn { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; background: var(--grid-surface); border: 1px solid var(--grid-line); color: var(--grid-text-main); cursor: pointer; border-radius: 0px !important; transition: all 0.15s ease; box-sizing: border-box; }
.result-icon-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }
.result-link-btn { display: inline-flex; align-items: center; justify-content: center; height: 30px; padding: 0 12px; font-size: 12px; font-weight: 700; font-family: ui-monospace, monospace; background: var(--grid-surface); border: 1px solid var(--grid-line); color: var(--grid-text-main); text-decoration: none; cursor: pointer; border-radius: 0px !important; transition: all 0.15s ease; box-sizing: border-box; line-height: 1; }
.result-link-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }
.result-link-btn.primary { background: var(--grid-text-main); color: var(--grid-bg); border-color: var(--grid-text-main); }
.result-link-btn.primary:hover { opacity: 0.9; }
.result-info-box { background: var(--grid-bg); border: 1px solid var(--grid-line); padding: 14px 16px; font-size: 12px; line-height: 1.6; color: var(--grid-text-muted); }
.result-info-title { font-weight: 700; color: var(--grid-text-main); margin-bottom: 8px; font-size: 12px; text-transform: uppercase; font-family: ui-monospace, monospace; }
.result-info-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
.result-info-list li strong { color: var(--grid-text-main); }
.result-info-list a { color: var(--grid-text-main); text-decoration: underline; }

.fallback-box {
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 40px 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-sizing: border-box;
  max-width: 100%;
}

.fallback-head { display: flex; align-items: center; justify-content: space-between; }
.fallback-desc { font-size: 13px; color: var(--grid-text-muted); margin: 0; line-height: 1.5; }

.fallback-actions-group { display: flex; align-items: center; gap: 8px; }

.fallback-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 0px !important;
  background: var(--grid-surface);
  border: 1px solid var(--grid-line);
  color: var(--grid-text-main);
  cursor: pointer;
  transition: all 0.15s ease;
}
.fallback-icon-btn:hover { background: var(--grid-surface-hover); border-color: var(--grid-text-muted); }

.fallback-code-wrap {
  position: relative;
  background: var(--grid-bg);
  border: 1px solid var(--grid-line);
  border-radius: 0px !important;
  overflow: hidden;
  max-width: 100%;
  box-sizing: border-box;
}

.fallback-code-viewer {
  max-height: 300px;
  overflow: auto;
  padding: 16px;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: var(--grid-text-muted);
  white-space: pre;
  margin: 0;
  background: var(--grid-bg);
  box-sizing: border-box;
  max-width: 100%;
  scrollbar-width: thin;
  scrollbar-color: var(--grid-line) var(--grid-bg);
}

.fallback-code-viewer::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

.fallback-code-viewer::-webkit-scrollbar-track {
  background: var(--grid-bg);
}

.fallback-code-viewer::-webkit-scrollbar-thumb {
  background: var(--grid-line);
  border-radius: 0px !important;
}

.fallback-code-viewer::-webkit-scrollbar-thumb:hover {
  background: var(--grid-text-muted);
}

.manual-steps-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-left: 20px;
  font-size: 12px;
  color: var(--grid-text-muted);
  line-height: 1.6;
}

.manual-steps-list li strong { color: var(--grid-text-main); }
.manual-steps-list li code {
  font-family: ui-monospace, monospace;
  color: var(--grid-text-main);
  background: var(--grid-surface);
  padding: 2px 4px;
  border: 1px solid var(--grid-line);
}
`;
