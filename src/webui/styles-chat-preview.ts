// HeroUI Pro Chat File Preview Panel styles: split-pane layout, mobile overlay, IDE raw gutter, and smooth transitions.
export const WEBUI_STYLES_CHAT_PREVIEW = `
.chat-workspace {
  display: flex; width: 100%; height: 100%; position: relative; overflow: hidden;
}
.chat-workspace #chat-container {
  flex: 1 1 100%; min-width: 0;
  transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), flex 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
}

.chat-preview-panel {
  display: flex; flex-direction: column; background: var(--background);
  border-left: 1px solid var(--separator); height: 100%; position: relative;
  box-sizing: border-box; overflow: hidden; z-index: 20;
}

.chat-preview-panel, .chat-preview-panel *,
.chat-preview-panel:focus, .chat-preview-panel:focus-visible,
.chat-preview-icon-btn:focus, .chat-preview-icon-btn:focus-visible,
.chat-preview-copy-btn:focus, .chat-preview-copy-btn:focus-visible,
.chat-preview-dl-toggle:focus, .chat-preview-dl-toggle:focus-visible {
  outline: none !important; box-shadow: none !important;
}

@media (min-width: 1025px) {
  .chat-preview-panel {
    width: 0; min-width: 0; max-width: 0; opacity: 0; pointer-events: none;
    transform: translateX(20px); border-left-color: transparent;
    transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                flex 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.22s ease, border-left-color 0.2s ease;
  }
  .chat-preview-panel.open {
    width: 50%; min-width: 420px; max-width: 860px; opacity: 1; pointer-events: auto;
    transform: translateX(0); border-left-color: var(--separator);
  }
  .chat-workspace.has-preview #chat-container {
    flex: 1 1 50%; width: 50%; max-width: 50%;
  }
}

@media (max-width: 1024px) {
  .chat-preview-panel {
    position: fixed; inset: 0; width: 100vw !important; max-width: 100vw !important;
    height: 100vh !important; z-index: 150; background: rgba(18, 18, 18, 0.98);
    backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border-left: none;
    transform: translateY(100%); opacity: 0; pointer-events: none;
    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
  }
  .chat-preview-panel.open { transform: translateY(0); opacity: 1; pointer-events: auto; }
}

#sidebar {
  transition: margin-left 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
}
body.chat-preview-fullscreen #sidebar {
  margin-left: calc(-1 * var(--sidebar-w)) !important; pointer-events: none !important;
}
body.chat-preview-fullscreen #chat-container {
  width: 0 !important; max-width: 0 !important; min-width: 0 !important;
  flex: 0 0 0% !important; opacity: 0 !important; overflow: hidden !important; pointer-events: none !important;
}
body.chat-preview-fullscreen .chat-preview-panel {
  position: relative !important; width: 100% !important; max-width: 100% !important;
  flex: 1 1 100% !important; border-left: none !important; transform: none !important;
  opacity: 1 !important; pointer-events: auto !important;
}

.chat-preview-header {
  height: 56px; min-height: 56px; padding: 0 16px; display: flex; align-items: center;
  justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--separator);
  background: var(--background); flex-shrink: 0;
}
.chat-preview-header-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
.chat-preview-header-left .segmented-control { min-height: 32px; padding: 2px; border-radius: 8px; }
.chat-preview-header-left .segmented-btn { padding: 4px 10px; border-radius: 6px; font-size: 12px; line-height: 1; }
.chat-preview-header-left .segmented-thumb { top: 2px; bottom: 2px; border-radius: 6px; }

.chat-preview-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden; }
.chat-preview-title {
  font-size: 13px; font-weight: 600; color: var(--foreground);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.chat-preview-format-badge {
  display: inline-flex; align-items: center; justify-content: center; padding: 2px 7px;
  border-radius: 6px; background: var(--surface-secondary); border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--muted); font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
  text-transform: uppercase; flex-shrink: 0;
}

.chat-preview-header-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.chat-preview-action-group {
  display: inline-flex; align-items: center; background: var(--surface-secondary);
  border-radius: 9999px; padding: 2px; position: relative; transition: background 120ms ease;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.chat-preview-action-group:hover { background: var(--surface-tertiary); }
.chat-preview-copy-btn {
  background: transparent !important; border: none !important; color: var(--foreground) !important;
  font-size: 12px !important; font-weight: 500 !important; padding: 5px 10px !important;
  border-radius: 9999px 0 0 9999px !important; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
}
.chat-preview-copy-btn:hover { color: #ffffff !important; }
.chat-preview-dl-toggle {
  background: transparent !important; border: none !important; color: var(--muted) !important;
  padding: 5px 8px !important; border-radius: 0 9999px 9999px 0 !important; cursor: pointer; display: inline-flex;
  align-items: center; justify-content: center; border-left: 1px solid rgba(255, 255, 255, 0.16) !important;
}
.chat-preview-dl-toggle:hover { color: var(--foreground) !important; }
.chat-preview-dl-header {
  padding: 6px 12px 6px; font-size: 10px; font-weight: 700; color: var(--muted);
  text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid var(--separator);
  margin-bottom: 4px; user-select: none;
}

.chat-preview-icon-btn {
  width: 32px !important; height: 32px !important; border-radius: 50% !important; background: transparent !important;
  border: none !important; color: var(--muted) !important; display: inline-flex !important;
  align-items: center !important; justify-content: center !important; cursor: pointer; padding: 0 !important;
  transition: all 120ms ease;
}
.chat-preview-icon-btn:hover { background: var(--surface-secondary) !important; color: var(--foreground) !important; }

.chat-preview-body {
  flex: 1 1 auto; overflow: auto; position: relative;
  box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
}
.chat-preview-body::-webkit-scrollbar, .chat-preview-code-wrap::-webkit-scrollbar {
  width: 7px; height: 7px;
}
.chat-preview-body::-webkit-scrollbar-track, .chat-preview-code-wrap::-webkit-scrollbar-track {
  background: transparent;
}
.chat-preview-body::-webkit-scrollbar-thumb, .chat-preview-code-wrap::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.18); border-radius: 4px;
}
.chat-preview-body::-webkit-scrollbar-thumb:hover, .chat-preview-code-wrap::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}

.chat-preview-doc {
  max-width: 820px; margin: 0 auto; color: var(--foreground); line-height: 1.65;
  padding: 16px 28px 40px; min-width: 0; box-sizing: border-box;
}
.chat-preview-doc > :first-child { margin-top: 0 !important; }
.chat-preview-doc pre, .chat-preview-doc table { overflow-x: auto; max-width: 100%; }
.chat-preview-doc h1 {
  font-size: 22px; font-weight: 700; letter-spacing: -0.02em; color: #ffffff;
  margin: 0 0 16px 0; padding-bottom: 12px; border-bottom: 1px solid var(--separator);
}
.chat-preview-doc h2 { font-size: 17px; font-weight: 600; margin: 20px 0 8px; color: #ffffff; }
.chat-preview-doc h3 { font-size: 14px; font-weight: 600; margin: 16px 0 6px; }
.chat-preview-doc p { margin-bottom: 12px; color: #e4e4e7; font-size: 13.5px; }

.chat-preview-ide {
  display: flex; min-height: 100%; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px; line-height: 1.6; padding: 10px 0;
}
.chat-preview-gutter {
  flex: 0 0 36px; width: 36px; padding: 0 8px 0 4px; text-align: right; color: #52525b;
  border-right: 1px solid rgba(255, 255, 255, 0.08); user-select: none; font-size: 11.5px;
}
.chat-preview-code-wrap { flex: 1 1 auto; padding: 0 16px 0 14px; overflow-x: auto; white-space: pre; }

.chat-preview-iframe {
  width: 100%; height: 100%; min-height: 520px; border: none; border-radius: 8px; background: #ffffff;
}

.chat-file-card {
  display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 10px;
  background: var(--surface-secondary); border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer; transition: all 120ms ease; margin: 6px 0; user-select: none; max-width: 320px;
}
.chat-file-card:hover {
  background: var(--surface-tertiary); border-color: rgba(255, 255, 255, 0.16); transform: translateY(-1px);
}
.chat-file-card-icon {
  width: 30px; height: 30px; border-radius: 6px; background: rgba(255, 255, 255, 0.06);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.chat-file-card-meta { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.chat-file-card-name {
  font-size: 13px; font-weight: 600; color: var(--foreground); overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap;
}
.chat-file-card-desc { font-size: 11px; color: var(--muted); }
`;
