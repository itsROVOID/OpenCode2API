// Styles for message jump navigator, in-chat search highlights, timeline groups, and lightbox zoom controls.
export const WEBUI_STYLES_CHAT_NAV = `
/* Message Jump Track & Ticks on Middle-Left */
.chat-scroll-area-wrap { position: relative; flex: 1; min-height: 0; display: flex; }
.chat-jump-track {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 15; pointer-events: none;
}
@media (max-width: 768px) { .chat-jump-track { left: 4px; } }
.chat-jump-tick {
  width: 6px; height: 6px; border-radius: 50%; background: #52525b; opacity: 0.5;
  cursor: pointer; pointer-events: auto; transition: all 180ms ease; position: relative;
}
.chat-jump-tick:hover, .chat-jump-tick.active {
  opacity: 1; background: #ffffff; transform: scale(1.3);
}
.chat-jump-tooltip {
  position: absolute; left: 18px; top: 50%; transform: translateY(-50%);
  background: var(--surface); border: 1px solid var(--separator); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  padding: 6px 10px; border-radius: 6px; font-size: 11px; color: var(--foreground);
  min-width: 110px; max-width: 220px; pointer-events: none; opacity: 0; transition: opacity 120ms ease; z-index: 20;
}
.chat-jump-tooltip-title {
  min-width: 90px; max-width: 200px; white-space: nowrap; overflow: hidden;
  mask-image: linear-gradient(to right, black calc(100% - 24px), transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black calc(100% - 24px), transparent 100%);
}
.chat-jump-tooltip-time { display: block; font-size: 10px; color: var(--muted); margin-top: 2px; }
.chat-jump-tick:hover .chat-jump-tooltip { opacity: 1; }
@media (max-width: 1024px) {
  .chat-jump-tooltip { display: none !important; opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
}

/* Floating Scroll Down Button */
.chat-scroll-down-btn {
  position: absolute; top: -46px; left: 50%; transform: translateX(-50%) translateY(6px);
  width: 36px; height: 36px; min-width: 36px; min-height: 36px; border-radius: 50%;
  background: rgba(24, 24, 27, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.14); color: #ffffff;
  display: inline-flex; align-items: center; justify-content: center; padding: 0; box-sizing: border-box;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45); cursor: pointer; opacity: 0; pointer-events: none;
  transition: opacity 180ms ease, transform 180ms ease, background 120ms ease; z-index: 25;
}
.chat-scroll-down-btn.visible { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.chat-scroll-down-btn:hover { background: rgba(39, 39, 42, 0.95); }
.chat-scroll-down-btn svg { width: 16px; height: 16px; stroke: #ffffff !important; color: #ffffff !important; }

/* In-Chat Search Highlighting & Floating Result Box */
.chat-search-match { background: rgba(234, 179, 8, 0.35); color: inherit; border-radius: 3px; padding: 1px 2px; }
.chat-search-match-active { background: #f59e0b !important; color: #000000 !important; font-weight: 600; outline: 2px solid #fbbf24; }
.chat-search-floating-bar {
  position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: inline-flex;
  align-items: center; gap: 8px; padding: 6px 14px; background: var(--surface); border: 1px solid var(--separator);
  border-radius: 20px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45); z-index: 30; font-size: 13px; animation: chatFadeDown 160ms ease-out;
}
@keyframes chatFadeDown { from { opacity: 0; transform: translate(-50%, -8px); } to { opacity: 1; transform: translate(-50%, 0); } }
.chat-search-floating-bar span { color: var(--muted); font-variant-numeric: tabular-nums; }
.chat-search-nav-btn {
  background: transparent; border: none; color: var(--foreground); cursor: pointer;
  padding: 4px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
}
.chat-search-nav-btn:hover { background: var(--surface-secondary); }

/* Sidebar Timeline Headers & Collapsible Sections */
.chat-timeline-header { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); padding: 10px 12px 4px 12px; }
.chat-timeline-list { display: flex; flex-direction: column; gap: 2px; }
.chat-timeline-expand {
  font-size: 12px; color: var(--muted); background: transparent; border: none; cursor: pointer;
  padding: 6px 12px; text-align: left; border-radius: 6px; transition: color 120ms ease;
}
.chat-timeline-expand:hover { color: var(--foreground); }

/* Staged Media Item 50/50 Split & Hover Dimming */
.chat-staged-media-item {
  position: relative; display: inline-flex; align-items: center; gap: 8px; height: 32px;
  padding: 4px 8px 4px 4px !important; background: var(--surface-secondary); border: 1px solid var(--separator);
  border-radius: 8px; font-size: 12px; cursor: pointer; overflow: hidden; max-width: 180px;
  user-select: none; box-sizing: border-box;
}
.chat-media-stage-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap !important; max-width: 120px; }
.chat-staged-content { display: inline-flex; align-items: center; gap: 6px; min-width: 0; transition: opacity 140ms ease, filter 140ms ease; }
.chat-staged-media-item:hover .chat-staged-content { opacity: 0.55; filter: brightness(0.6); }
.chat-staged-split-overlay { position: absolute; inset: 0; display: flex; opacity: 1; pointer-events: none; }
.chat-staged-overlay-preview, .chat-staged-overlay-delete {
  height: 100%; display: inline-flex; align-items: center;
  font-size: 11px; font-weight: 600; opacity: 0; pointer-events: auto;
  transition: opacity 140ms ease, background 140ms ease;
}
.chat-staged-overlay-preview {
  width: 58%; justify-content: flex-start; padding-left: 10px; color: #ffffff;
  background: #3f3f46;
  mask-image: linear-gradient(to right, black 25%, transparent 100%);
  -webkit-mask-image: linear-gradient(to right, black 25%, transparent 100%);
}
.chat-staged-overlay-preview:hover {
  opacity: 1; background: #52525b;
}
.chat-staged-overlay-delete {
  width: 58%; margin-left: auto; justify-content: flex-end; padding-right: 10px; color: #ffffff;
  background: #dc2626;
  mask-image: linear-gradient(to left, black 25%, transparent 100%);
  -webkit-mask-image: linear-gradient(to left, black 25%, transparent 100%);
}
.chat-staged-overlay-delete:hover {
  opacity: 1; background: #ef4444;
}

/* Clear All Staged Files Button */
.chat-clear-all-btn {
  height: 32px; padding: 0 12px; border-radius: 8px; background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; font-size: 12px; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  transition: all 120ms ease; box-sizing: border-box;
}
.chat-clear-all-btn:hover { background: #ef4444; color: #ffffff; }

/* Lightbox Image Zoom Controls */
.chat-lightbox-img-wrap { position: relative; max-width: 92vw; max-height: 86vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.chat-lightbox-img { max-width: 92vw; max-height: 86vh; object-fit: contain; transition: transform 120ms ease-out; user-select: none; }
.chat-lightbox-zoom-bar {
  position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); display: inline-flex;
  align-items: center; gap: 6px; background: rgba(24, 24, 27, 0.85); border: none !important;
  backdrop-filter: blur(12px); padding: 6px 14px; border-radius: 24px; z-index: 40;
}
.chat-lightbox-zoom-btn {
  background: transparent; border: none; color: #ffffff; padding: 4px 8px; font-size: 12px;
  font-weight: 500; cursor: pointer; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
}
.chat-lightbox-zoom-btn:hover { background: rgba(255, 255, 255, 0.15); }
`;
