// HeroUI AI Chat markdown, syntax highlighting, flowcharts, checklists, and link preview styles.
export const WEBUI_STYLES_CHAT_MD = `
.chat-md-link {
  color: #3b82f6 !important;
  text-decoration: none !important;
  font-weight: 500;
  transition: color 120ms ease;
}
.chat-md-link:hover {
  color: #60a5fa !important;
  text-decoration: underline !important;
}

.chat-link-preview {
  position: fixed;
  z-index: 999;
  max-width: 280px;
  padding: 10px 12px;
  border-radius: var(--r-md);
  background: rgba(20, 20, 22, 0.96);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.7);
  pointer-events: none;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.16s ease, transform 0.16s ease;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.chat-link-preview.show { opacity: 1; transform: translateY(0); }
.chat-link-preview-header { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); }
.chat-link-preview-favicon { width: 14px; height: 14px; border-radius: 50%; object-fit: contain; }
.chat-link-preview-title { font-size: 13px; font-weight: 600; color: var(--foreground); }
.chat-link-preview-desc { font-size: 11px; color: var(--muted); line-height: 1.35; }

.chat-code-block {
  background: #111113 !important;
  border-radius: 12px !important;
  margin: 10px 0 !important;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
}
.chat-code-header {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 6px 14px !important;
  background: rgba(255, 255, 255, 0.035) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  color: var(--muted) !important;
}
.chat-code-header span { text-transform: lowercase; }
.chat-code-actions, .chat-flowchart-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.chat-action-btn, .chat-code-copy-btn {
  background: transparent !important;
  border: none !important;
  color: var(--muted) !important;
  cursor: pointer;
  padding: 3px 6px !important;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  transition: all 120ms ease;
}
.chat-action-btn:hover, .chat-code-copy-btn:hover {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08) !important;
}
.chat-code-block pre {
  margin: 0 !important;
  padding: 12px 14px !important;
  overflow-x: auto;
  font-size: 13px !important;
  line-height: 1.55;
  box-sizing: border-box;
}

.tok-kw { color: #f43f5e; font-weight: 600; }
.tok-str { color: #a3e635; }
.tok-num { color: #fb923c; }
.tok-comm { color: #71717a; font-style: italic; }
.tok-fn { color: #38bdf8; }
.tok-type { color: #c084fc; }

.chat-table-wrap {
  overflow: hidden !important;
  overflow-x: auto !important;
  margin: 12px 0 !important;
  border-radius: 12px !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  max-width: 100%;
}
.chat-md-table { width: 100%; border-collapse: collapse !important; border-spacing: 0 !important; font-size: 12px; }
.chat-md-table th, .chat-md-table td { padding: 8px 12px; border: 1px solid rgba(255, 255, 255, 0.07); text-align: left; }
.chat-md-table th { background: rgba(255, 255, 255, 0.05); font-weight: 600; color: var(--foreground); }
.chat-md-table tr:hover td { background: rgba(255, 255, 255, 0.02); }
.chat-md-table tbody tr td,
.chat-md-table tbody tr:first-child td,
.chat-md-table tbody tr:last-child td,
.chat-md-table tbody tr td:first-child,
.chat-md-table tbody tr td:last-child {
  border-radius: 0 !important;
}

/* Greyscale Flowchart Styling */
.chat-flowchart-card {
  background: rgba(255, 255, 255, 0.02) !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  border-radius: 12px !important;
  padding: 12px 16px !important;
  margin: 12px 0 !important;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
  max-width: 100%;
  overflow-x: auto;
}
.chat-flowchart-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--foreground);
  margin-bottom: 10px;
}
.chat-flowchart-title-left { display: flex; align-items: center; gap: 8px; }
.chat-flowchart-body { line-height: 2; font-size: 13px; margin: 0; }
.chat-flow-node {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #f4f4f5;
  font-weight: 600;
  font-size: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}
.chat-flow-arrow { color: #a1a1aa; font-weight: bold; padding: 0 4px; }

/* Unified Checklist Container & Greyscale Checkboxes */
.chat-checklist-card {
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 10px 14px;
  margin: 10px 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.chat-task-item { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 1.4; }
.chat-checkbox-sq {
  width: 17px;
  height: 17px;
  border-radius: 5px;
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 120ms ease;
  box-sizing: border-box;
}
.chat-checkbox-sq.checked {
  background: #e4e4e7;
  border-color: #e4e4e7;
  color: #18181b;
}

/* Thought Process Accordion & Slide Transition */
.chat-thoughts-wrap {
  margin-bottom: 10px;
  width: 100%;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
}
.chat-thoughts-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 12px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  transition: color 120ms ease;
}
.chat-thoughts-toggle:hover { color: var(--foreground); }
.chat-thoughts-toggle:focus, .chat-thoughts-toggle:focus-visible, .chat-thoughts-wrap:focus-within {
  outline: none !important; box-shadow: none !important; border-color: rgba(255, 255, 255, 0.06) !important;
}
.chat-thoughts-toggle:active { transform: none !important; }
.chat-thoughts-toggle svg { transform: none !important; }
.chat-thoughts-toggle .chat-thoughts-chevron { transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important; }
.chat-thoughts-toggle.open .chat-thoughts-chevron { transform: rotate(180deg) !important; }
.chat-thoughts-content {
  padding: 0 12px;
  max-height: 0;
  opacity: 0;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.55;
  color: #a1a1aa;
  border-top: 1px solid transparent;
  font-style: italic;
  transition: max-height 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease, padding 0.3s ease;
}
.chat-thoughts-content.open {
  max-height: 800px;
  opacity: 1;
  padding: 8px 12px 10px;
  border-top-color: rgba(255, 255, 255, 0.04);
}

.chat-msg-meta {
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 11px;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.chat-recommendations {
  width: 100%;
  max-width: 720px;
  margin: 18px auto 0;
  display: flex;
  flex-direction: column;
}
.chat-rec-header { display: flex; align-items: center; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
.chat-rec-header span { color: #cbcbcb !important; font-size: 13px; font-weight: 500; }
.chat-rec-header-actions { display: flex; align-items: center; gap: 4px; }
.chat-rec-refresh-btn, .chat-rec-dismiss-btn {
  background: transparent; border: none; color: var(--muted); cursor: pointer;
  width: 26px; height: 26px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
  padding: 0; transition: color 140ms ease, background 140ms ease, transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-rec-refresh-btn:hover, .chat-rec-dismiss-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
.chat-rec-list { display: flex; flex-direction: column; transition: opacity 150ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms cubic-bezier(0.16, 1, 0.3, 1); }
.chat-rec-list.anim-out { opacity: 0; transform: translateY(-4px); }
.chat-rec-item { display: flex; align-items: baseline; gap: 16px; padding: 10px 2px; border-top: 1px solid rgba(255, 255, 255, 0.06); cursor: pointer; transition: opacity 120ms ease; }
.chat-rec-item:hover { opacity: 0.85; }
.chat-rec-cat { font-size: 13px; font-weight: 600; color: #cbcbcb !important; white-space: nowrap; flex-shrink: 0; min-width: 160px; }
.chat-rec-prompt { font-size: 13px; color: var(--muted); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 640px) {
  .chat-rec-item { gap: 8px; padding: 8px 0; }
  .chat-rec-cat { min-width: 100px; font-size: 12px; }
  .chat-rec-prompt { font-size: 12px; }
}

/* In-place Markdown highlighting for Textarea */
.chat-input-wrap { position: relative; width: 100%; min-height: 28px; }
.chat-input-backdrop {
  position: absolute; inset: 0; pointer-events: none; white-space: pre-wrap; word-break: break-word;
  color: var(--foreground); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 14px; line-height: 1.5; padding: 4px 2px; overflow: hidden; box-sizing: border-box; opacity: 0;
}
.chat-input-wrap.has-md .chat-input-backdrop { opacity: 0; }
.md-marker { display: none !important; font-size: 0 !important; opacity: 0 !important; width: 0 !important; }

/* Custom Right-Click Markdown Menu */
.chat-md-context-menu {
  position: fixed; z-index: 1000; min-width: 170px; padding: 6px; border-radius: 10px;
  background: rgba(24, 24, 27, 0.96); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  display: none; flex-direction: column; gap: 2px;
}
.chat-md-context-menu.show { display: flex; }
.chat-md-menu-item {
  display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px;
  background: transparent; border: none; color: var(--foreground); font-size: 12px; cursor: pointer; text-align: left;
  transition: background 100ms ease;
}
.chat-md-menu-item:hover { background: rgba(255, 255, 255, 0.08); }
.chat-md-menu-item kbd { font-size: 10px; color: var(--muted); font-family: monospace; }
.chat-md-menu-sep { height: 1px; background: rgba(255, 255, 255, 0.08); margin: 3px 0; }
`;
