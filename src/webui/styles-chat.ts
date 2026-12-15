// HeroUI Pro AI Chat panel styles: borderless cards, smooth transitions, media staging, and sources accordion.
export const WEBUI_STYLES_CHAT = `
body.chat-mode #content {
  max-width: 100% !important; padding: 0 !important; height: 100vh !important;
  display: flex !important; flex-direction: column !important; overflow: hidden !important;
}
body.chat-mode #mobile-nav { display: none !important; }
body.chat-mode .sidebar-profile { display: none !important; }

.chat-container, .chat-container *,
.chat-sidebar, .chat-sidebar *,
.chat-header, .chat-header *,
.chat-subtitle, .chat-title,
.chat-bubble, .chat-msg, .chat-textarea,
.chat-sources, .chat-sources *,
.chat-source-pill, .chat-sources-toggle {
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
}

body.chat-mode #sidebar { padding-top: 18px !important; }
body.chat-mode .sidebar-header { justify-content: flex-start; gap: 8px; padding: 0 0 8px 0 !important; margin: 0 0 12px 0 !important; min-height: 28px; }
body.chat-mode .sidebar-brand-wrap { flex: 1; display: flex; align-items: center; gap: 8px; }
body.chat-mode:not(.sidebar-collapsed) .sidebar-toggle-btn { top: 18px !important; }
body.chat-mode.sidebar-collapsed .sidebar-toggle-btn { display: none !important; }
.sidebar-back-btn {
  display: none; align-items: center; justify-content: center; width: 26px; height: 26px; padding: 0 !important;
  background: transparent !important; border: none !important; color: var(--muted); cursor: pointer; border-radius: 6px;
  flex-shrink: 0; transition: color 120ms ease, background 120ms ease;
}
.sidebar-back-btn:hover { color: var(--foreground); background: var(--surface-secondary) !important; }
body.chat-mode .sidebar-back-btn { display: inline-flex !important; margin-left: -4px !important; }

.chat-container {
  display: flex; flex-direction: column; height: 100%; width: 100%; position: relative;
  overflow-x: hidden !important; overflow-y: hidden; background: var(--background);
  animation: chat-fade-in 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes chat-fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.chat-sidebar { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.chat-new-btn {
  display: flex !important; align-items: center !important; gap: 8px !important; width: 100% !important;
  padding: 8px 10px !important; border-radius: var(--field-radius) !important;
  background: transparent !important; border: none !important;
  color: var(--foreground) !important; font-size: 13px !important; font-weight: 500 !important;
  cursor: pointer !important; justify-content: flex-start !important; text-align: left !important; margin-bottom: 12px;
  box-sizing: border-box !important; transition: all 120ms ease;
}
.chat-new-btn:hover { background: rgba(255, 255, 255, 0.06) !important; color: #ffffff !important; }

.chat-recents-header { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); padding: 8px 10px 4px; }
.chat-recents-list { display: flex; flex-direction: column; gap: 2px; }
.chat-item {
  display: flex; align-items: center; justify-content: space-between; padding: 7px 10px;
  border-radius: var(--r-md); color: var(--muted); font-size: 13px; font-weight: 500;
  cursor: pointer; transition: all 120ms ease; border: none; background: transparent; text-align: left; width: 100%;
  position: relative; overflow: hidden;
}
.chat-item:hover, .chat-item.active { background: var(--surface-secondary); color: var(--foreground); }
.chat-item.active { font-weight: 600; }
.chat-item-title {
  display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;
  position: relative; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.chat-item-icon { width: 14px; height: 14px; flex-shrink: 0; color: var(--muted); transition: color 120ms ease; }
.chat-item:hover .chat-item-icon, .chat-item.active .chat-item-icon { color: var(--foreground); }
.chat-item:hover .chat-item-title {
  mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
}
.chat-actions { display: none; align-items: center; gap: 4px; flex-shrink: 0; z-index: 2; }
.chat-item:hover .chat-actions { display: flex; }
.chat-act-icon { background: transparent; border: none; color: var(--muted); cursor: pointer; padding: 2px; border-radius: 4px; display: inline-flex; }
.chat-act-icon:hover { color: var(--foreground); background: var(--surface-tertiary); }
.chat-act-icon.chat-action-delete { color: #ef4444 !important; }
.chat-act-icon.chat-action-delete:hover { color: #f87171 !important; background: rgba(239, 68, 68, 0.15) !important; }
.chat-expand-btn {
  background: transparent; border: none; color: var(--muted); font-size: 12px; font-weight: 500;
  padding: 6px 10px; cursor: pointer; text-align: left; border-radius: var(--r-md); transition: color 120ms ease;
}
.chat-expand-btn:hover { color: var(--foreground); }

.chat-header {
  height: 64px; min-height: 64px; display: flex; align-items: center; justify-content: space-between;
  padding: 10px 24px 0; background: var(--background) !important; z-index: 10; border: none; flex-shrink: 0; position: relative;
}
.chat-header::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -16px; height: 16px;
  background: linear-gradient(to bottom, var(--background), transparent); pointer-events: none;
}
.chat-header-left { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1 1 auto; }
.chat-header-collapse-btn {
  display: none !important; align-items: center; justify-content: center; width: 28px; height: 28px;
  background: transparent; border: none; color: var(--muted); cursor: pointer; border-radius: 6px; padding: 0; transition: all 120ms ease;
}
.chat-header-collapse-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
body.sidebar-collapsed .chat-header-collapse-btn { display: inline-flex !important; }
@media (max-width: 768px) {
  .chat-header-collapse-btn { display: inline-flex !important; }
}

.chat-header-meta { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
.chat-title-row { display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }
.chat-title { font-size: 15px; font-weight: 600; color: var(--foreground); max-width: min(720px, calc(100vw - 380px)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: max-width 0.22s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-rename-btn { background: transparent; border: none; color: var(--muted); cursor: pointer; padding: 3px; border-radius: 4px; display: inline-flex; }
.chat-rename-btn:hover { color: var(--foreground); background: var(--surface-secondary); }
.chat-subtitle { font-size: 11px; color: var(--muted); }
.chat-header-right { display: flex; align-items: center; gap: 8px; }

.chat-search-pill, .chat-export-btn {
  display: inline-flex !important; align-items: center !important; gap: 6px !important; height: 32px !important;
  padding: 0 14px !important; border-radius: 9999px !important; background: var(--surface-secondary) !important;
  color: var(--foreground) !important; font-size: 13px !important; font-weight: 500 !important; border: none !important;
  cursor: pointer !important; transition: background 120ms ease, width 0.2s ease; outline: none !important; box-shadow: none !important;
}
.chat-search-pill:hover, .chat-export-btn:hover { background: var(--surface-tertiary) !important; color: #ffffff !important; }
.chat-search-input { display: none; background: transparent !important; border: none !important; outline: none !important; box-shadow: none !important; color: var(--foreground) !important; font-size: 13px !important; width: 140px; }
.chat-search-pill.open .chat-search-input { display: inline-block; }
.chat-search-pill.open .chat-search-label { display: none; }
.chat-more-btn {
  width: 32px !important; height: 32px !important; border-radius: 50% !important; padding: 0 !important;
  background: var(--surface-secondary) !important; border: none !important; display: inline-flex !important;
  align-items: center !important; justify-content: center !important; color: var(--muted) !important; cursor: pointer; transition: all 120ms ease;
}
.chat-more-btn:hover { background: var(--surface-tertiary) !important; color: var(--foreground) !important; }
#chat-more-popover .popover-item { display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 8px !important; text-align: left !important; width: 100% !important; }

.chat-scroll-area {
  flex: 1 1 auto; overflow-y: auto; overflow-x: hidden !important; width: 100%; scrollbar-width: thin; transition: margin 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-container.empty-chat .chat-scroll-area { flex: 0 0 auto !important; margin-top: auto !important; margin-bottom: 24px !important; width: 100% !important; max-width: 768px !important; margin-left: auto !important; margin-right: auto !important; padding: 0 20px !important; }
.chat-container.empty-chat .chat-composer-wrap { margin-top: 0 !important; margin-bottom: auto !important; max-width: 768px !important; }
.chat-container.empty-chat .chat-messages { padding: 0 !important; }
.chat-container.empty-chat .chat-empty-state { text-align: left !important; align-items: flex-start !important; margin: 0 !important; width: 100% !important; }
.chat-container.empty-chat .chat-empty-title { font-size: 28px !important; font-weight: 100 !important; letter-spacing: -0.02em !important; color: #cbcbcb !important; padding: 0 15px; }
.chat-messages {
  padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 18px;
  width: 100%; max-width: 768px !important; margin: 0 auto; box-sizing: border-box; overflow-x: hidden !important;
}
.chat-empty-state { margin: auto; text-align: center; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 12px; }
.chat-empty-icon { width: 44px; height: 44px; opacity: 0.5; color: var(--muted); }
.chat-empty-title { font-size: 18px; font-weight: 600; color: var(--foreground); }
.chat-msg { display: flex; flex-direction: column; gap: 4px; max-width: 82%; animation: chat-msg-in 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes chat-msg-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.chat-msg.user { align-self: flex-end; align-items: flex-end; }
.chat-msg.assistant { align-self: flex-start; align-items: flex-start; width: 100% !important; max-width: 100% !important; }

.chat-attachments-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }
.chat-attachment-card {
  position: relative; display: flex; align-items: center; gap: 8px; padding: 4px 8px 4px 4px !important; border-radius: var(--r-md);
  background: var(--surface-secondary); cursor: pointer; max-width: 220px; overflow: hidden; transition: background 120ms ease;
}
.chat-attachment-card:hover { background: var(--surface-tertiary); }
.chat-attachment-thumb { width: 48px; height: 48px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: #000; }
.chat-attachment-info { display: flex; flex-direction: column; min-width: 0; font-size: 12px; }
.chat-attachment-name { font-weight: 500; color: var(--foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-attachment-size { color: var(--muted); font-size: 11px; }

.chat-bubble { padding: 12px 18px; border-radius: 1.25rem; font-size: 14px; line-height: 1.6; word-break: break-word; border: none; }
.chat-msg.user .chat-bubble { background: var(--surface-secondary); color: var(--foreground); border-bottom-right-radius: 4px; }
.chat-msg.assistant .chat-bubble { background: transparent; color: var(--foreground); padding-left: 0; width: 100%; box-sizing: border-box; }

.chat-msg-footer { display: flex; align-items: center; gap: 2px; margin-top: 2px; }
.chat-msg-actions { display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 2px; }
.chat-btn-action {
  background: transparent !important; border: none !important; color: var(--muted) !important; cursor: pointer; display: inline-flex;
  align-items: center; gap: 4px; font-size: 12px; padding: 3px 4px !important; border-radius: 4px; transition: color 120ms ease;
}
.chat-btn-action:hover { color: var(--foreground) !important; background: var(--surface-secondary) !important; }

.chat-sources { display: flex; flex-direction: column; gap: 6px; width: 100%; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
.chat-sources-toggle, .chat-sources-toggle:hover, .chat-sources-toggle:focus {
  display: inline-flex !important; align-items: center !important; gap: 6px !important; background: transparent !important;
  border: none !important; outline: none !important; box-shadow: none !important; color: var(--muted) !important;
  font-size: 12px !important; font-weight: 500 !important; cursor: pointer; padding: 2px 4px !important; width: auto !important; align-self: flex-start !important;
}
.chat-sources-toggle svg { transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-sources-toggle.open svg { transform: rotate(180deg); }
.chat-sources-toggle:hover { color: var(--foreground) !important; background: transparent !important; }
.chat-sources-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chat-source-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--r-full);
  background: var(--surface-secondary); color: var(--foreground); font-size: 12px; text-decoration: none;
  transition: background 120ms ease; border: none;
}
.chat-source-pill:hover { background: var(--surface-tertiary); color: var(--foreground); }
.chat-source-favicon { width: 14px; height: 14px; border-radius: 50%; object-fit: contain; flex-shrink: 0; }
.chat-source-icon { width: 12px; height: 12px; color: var(--muted); flex-shrink: 0; }

.chat-composer-wrap { width: 100%; max-width: 768px; margin: 0 auto; padding: 0 20px 14px; flex-shrink: 0; position: relative; }
.chat-composer-box, .chat-composer-box:hover, .chat-composer-box:focus-within {
  background: #181818 !important; border-radius: 1.5rem; padding: 8px 14px 8px; display: flex; flex-direction: column;
  gap: 6px; box-shadow: 0 12px 36px rgba(0,0,0,0.4); border: none !important; outline: none !important; position: relative; overflow: visible !important;
  transition: padding 0.25s cubic-bezier(0.16, 1, 0.3, 1), min-height 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-radius 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-container.empty-chat .chat-composer-box { padding: 16px 18px 12px !important; border-radius: 1.75rem !important; min-height: 124px !important; }

.chat-drop-overlay, .chat-drop-overlay * { pointer-events: none !important; }
.chat-drop-overlay {
  position: absolute; inset: 0; border-radius: inherit; background: rgba(24, 24, 27, 0.95); backdrop-filter: blur(8px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--foreground);
  font-size: 13px; font-weight: 500; opacity: 0; transform: scale(0.97); transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); z-index: 20;
}
.chat-composer-box.drag-over .chat-drop-overlay { opacity: 1; transform: scale(1); }

.chat-media-staging { display: flex; flex-wrap: wrap; gap: 8px; max-height: 120px; overflow-y: auto; align-items: center; margin-bottom: 4px; }
.chat-media-staging:empty { display: none !important; margin: 0 !important; padding: 0 !important; }

.chat-textarea, .chat-textarea:hover, .chat-textarea:focus, .chat-textarea:focus-visible {
  width: 100%; background: transparent !important; border: none !important; outline: none !important;
  box-shadow: none !important; resize: none; font-size: 14px; line-height: 1.5; color: var(--foreground);
  max-height: 200px; min-height: 28px; padding: 4px 2px; overflow-y: auto; white-space: pre-wrap; word-break: break-word;
  transition: min-height 0.25s cubic-bezier(0.16, 1, 0.3, 1), font-size 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-textarea:empty::before, .chat-textarea.is-empty::before, .chat-textarea:has(> br:only-child)::before { content: attr(data-placeholder); color: var(--muted); pointer-events: none; display: block; }
.chat-textarea a, .chat-textarea a:visited, .chat-textarea .chat-md-link {
  color: #3b82f6 !important; text-decoration: underline !important; font-weight: 500; cursor: pointer;
}
.chat-textarea a:hover, .chat-textarea .chat-md-link:hover { color: #60a5fa !important; }
.chat-container.empty-chat .chat-textarea { min-height: 60px !important; font-size: 15px !important; }
.chat-composer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.chat-composer-left { display: flex; align-items: center; gap: 8px; }
.chat-upload-btn {
  width: 36px !important; height: 36px !important; padding: 0 !important; border-radius: 50% !important;
  display: inline-flex !important; align-items: center !important; justify-content: center !important;
  border: none !important; cursor: pointer !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: #a1a1aa !important; transition: background 140ms ease, color 140ms ease;
}
.chat-upload-btn:hover { background: rgba(255, 255, 255, 0.1) !important; color: #ffffff !important; }
.chat-send-btn {
  width: 32px !important; height: 32px !important; padding: 0 !important; border-radius: 50% !important;
  display: inline-flex !important; align-items: center !important; justify-content: center !important;
  border: none !important; cursor: pointer !important; outline: none !important; box-shadow: none !important;
  background: #ffffff !important; color: #000000 !important;
}
.chat-send-btn:hover:not(:disabled) { background: #e4e4e7 !important; transform: scale(1.04); }
.chat-send-btn:disabled { opacity: 0.35 !important; cursor: not-allowed !important; transform: none; }
.chat-send-btn svg { stroke: #000000 !important; }
.chat-send-btn.chat-stop-btn { background: #ef4444 !important; color: #ffffff !important; opacity: 1 !important; cursor: pointer !important; }
.chat-send-btn.chat-stop-btn:hover { background: #dc2626 !important; }
.chat-send-btn.chat-stop-btn svg { fill: #ffffff !important; stroke: none !important; }

.chat-model-popover {
  position: absolute; bottom: calc(100% + 8px); left: 0; z-index: 100; min-width: 260px; max-height: 320px;
  background: rgba(18, 18, 18, 0.95); backdrop-filter: blur(28px); border-radius: var(--radius);
  box-shadow: 0 16px 40px rgba(0,0,0,0.8); display: flex; flex-direction: column; overflow: hidden;
  opacity: 0; pointer-events: none; transform: translateY(6px); transition: all 0.2s cubic-bezier(0.16,1,0.3,1);
}
.chat-model-popover.open { opacity: 1; pointer-events: auto; transform: translateY(0); }
.chat-model-search-wrap { padding: 8px; border-bottom: 1px solid var(--separator); }
.chat-model-search, .chat-model-search:focus, .chat-model-search:focus-visible {
  width: 100%; padding: 6px 10px; font-size: 12px; background: var(--surface-secondary);
  border: none !important; outline: none !important; box-shadow: none !important; border-radius: var(--field-radius); color: var(--foreground);
}
.chat-model-list { overflow-y: auto; max-height: 240px; padding: 4px; display: flex; flex-direction: column; gap: 2px; }

.chat-lightbox {
  position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.85); backdrop-filter: blur(12px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px;
  opacity: 0; transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.chat-lightbox.open { opacity: 1; }
.chat-lightbox-content { max-width: 90vw; max-height: 80vh; border-radius: 12px; object-fit: contain; transform: scale(0.95); transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
.chat-lightbox.open .chat-lightbox-content { transform: scale(1); }
.chat-lightbox-actions { position: absolute; top: 20px; right: 24px; display: flex; align-items: center; gap: 8px; z-index: 210; }
.chat-lightbox-icon-btn {
  width: 36px; height: 36px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); border: none;
  color: #ffffff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 120ms ease;
}
.chat-lightbox-icon-btn:hover { background: rgba(255, 255, 255, 0.2); transform: scale(1.05); }

.chat-bubble h2, .chat-bubble h3, .chat-bubble h4 { color: var(--foreground); font-weight: 600; margin: 10px 0 4px; }
.chat-bubble h2 { font-size: 16px; } .chat-bubble h3 { font-size: 14px; } .chat-bubble h4 { font-size: 13px; }
.chat-blockquote { border-left: 3px solid var(--accent); padding-left: 10px; margin: 6px 0; color: var(--muted); }
.chat-li, .chat-li-num { margin: 2px 0 2px 16px; }
.chat-inline-code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px; font-size: 12px; color: var(--foreground); }
.chat-para-break { height: 8px; }

@media (max-width: 640px) {
  #chat-search-pill span, #chat-export-combobox span { display: none !important; }
  .chat-search-pill:not(.open), .chat-export-btn {
    width: 32px !important; height: 32px !important; min-width: 32px !important; border-radius: 50% !important;
    padding: 0 !important; justify-content: center !important;
  }
  .chat-header { padding: 10px 12px 0 !important; }
  .chat-header-left { gap: 8px !important; }
  .chat-title-row { gap: 2px !important; }
  .chat-rename-btn { padding: 2px !important; flex-shrink: 0; }
  .chat-title { max-width: calc(100vw - 72px) !important; }
  .chat-header:has(.chat-header-right) .chat-title { max-width: calc(100vw - 165px) !important; }
  .chat-header:has(.chat-search-pill.open) .chat-title,
  .chat-header.search-open .chat-title {
    max-width: 50px !important;
    mask-image: linear-gradient(to right, black calc(100% - 14px), transparent 100%);
    -webkit-mask-image: linear-gradient(to right, black calc(100% - 14px), transparent 100%);
  }
}
`;
