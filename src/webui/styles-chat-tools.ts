// HeroUI AI Chat Real-Time Process: text shimmer, tool execution cards, command blocks, and accordions.
export const WEBUI_STYLES_CHAT_TOOLS = `
@keyframes chat-shimmer-sweep {
  0% { -webkit-mask-position: 200% 0; mask-position: 200% 0; }
  100% { -webkit-mask-position: -200% 0; mask-position: -200% 0; }
}

.chat-live-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 0;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: #f4f4f5;
  user-select: none;
  -webkit-mask-image: linear-gradient(90deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.7) 20%, #ffffff 50%, rgba(255, 255, 255, 0.7) 80%, rgba(255, 255, 255, 0.38) 100%);
  mask-image: linear-gradient(90deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.7) 20%, #ffffff 50%, rgba(255, 255, 255, 0.7) 80%, rgba(255, 255, 255, 0.38) 100%);
  -webkit-mask-size: 250% 100%;
  mask-size: 250% 100%;
  animation: chat-shimmer-sweep 2.5s infinite linear;
}

.chat-shimmer-text {
  display: inline-block;
  font-family: inherit;
  font-weight: 500;
}

.chat-live-status-icon {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  color: inherit;
}

.chat-live-status-logo {
  width: 14px;
  height: 14px;
}

.chat-live-status-timer {
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  margin-left: 2px;
  color: inherit;
}

.chat-process-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin: 4px 0 8px;
}

.chat-tool-card {
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  transition: background 120ms ease;
  width: 100%;
  box-sizing: border-box;
}

.chat-tool-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  background: transparent;
  transition: background 120ms ease, color 120ms ease;
  user-select: none;
  width: 100%;
  box-sizing: border-box;
  text-align: left;
  border: none;
  color: inherit;
}

.chat-tool-header:hover {
  background: rgba(255, 255, 255, 0.04);
}

.chat-tool-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.chat-tool-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: #a1a1aa;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chat-tool-label {
  color: #a1a1aa;
  font-weight: 500;
  white-space: nowrap;
}

.chat-tool-desc {
  color: #f4f4f5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  margin-left: 2px;
}

.chat-tool-chevron {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  color: #71717a;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  margin-left: 6px;
}

.chat-tool-card.open > .chat-tool-header .chat-tool-chevron,
.chat-tool-group.open > .chat-tool-group-header .chat-tool-chevron {
  transform: rotate(90deg);
}

.chat-tool-code {
  background: #111113;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 10px 14px;
  font-family: "JetBrains Mono", Menlo, Monaco, Consolas, "Courier New", monospace !important;
  font-size: 12px;
  line-height: 1.55;
  color: #f4f4f5;
  margin: 4px 0 6px 22px;
  overflow-x: auto;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  white-space: pre-wrap;
  word-break: break-word;
}

.chat-tool-code .tok-comm {
  color: #71717a;
  font-style: normal;
}

.chat-tool-group {
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  width: 100%;
}

.chat-tool-group-header {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #d4d4d8;
  background: transparent;
  border: none;
  width: auto;
  align-self: flex-start;
  box-sizing: border-box;
  text-align: left;
}

.chat-tool-group-header:hover {
  background: rgba(255, 255, 255, 0.04);
}

.chat-tool-sublist {
  display: none;
  flex-direction: column;
  gap: 3px;
  padding-left: 14px;
  margin-left: 10px;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  margin-top: 2px;
  margin-bottom: 4px;
}

.chat-tool-group.open > .chat-tool-sublist {
  display: flex;
}

.chat-thought-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: #a1a1aa;
  padding: 4px 8px;
}

.chat-thought-atom-icon {
  width: 14px;
  height: 14px;
  color: #71717a;
  flex-shrink: 0;
}

.chat-process-accordion {
  margin-bottom: 8px;
}

.chat-model-combobox { border-radius: 9999px !important; padding: 6px 12px !important; gap: 6px !important; }
.chat-model-selected-effort { font-size: 11.5px; font-weight: 500; color: var(--muted, #8b949e); margin-left: 1px; }
.chat-model-item {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 6px 10px; font-size: 13px; color: #e4e4e7; border-radius: 6px;
  background: transparent; border: none; cursor: pointer; text-align: left;
  box-sizing: border-box; transition: background 100ms ease; user-select: none;
}
.chat-model-item:hover, .chat-model-item.hovered { background: #27272a; color: #ffffff; }
.chat-model-item.selected { font-weight: 500; color: #ffffff; }
.chat-model-item-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chat-model-item-effort { font-size: 12px; color: #a1a1aa; margin-left: auto; margin-right: 6px; font-weight: 400; }
.chat-model-item-chevron { width: 12px; height: 12px; color: #a1a1aa; flex-shrink: 0; }
.chat-effort-flyout {
  position: absolute; left: calc(100% + 6px); z-index: 105; min-width: 120px;
  background: rgba(18, 18, 18, 0.98); backdrop-filter: blur(28px); border: 1px solid #27272a;
  border-radius: 12px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8); padding: 4px;
  display: flex; flex-direction: column; gap: 2px;
}
.chat-effort-subitem {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 6px 10px; font-size: 13px; color: #e4e4e7; border-radius: 6px;
  background: transparent; border: none; cursor: pointer; text-align: left;
  box-sizing: border-box; transition: background 100ms ease;
}
.chat-effort-subitem:hover { background: #27272a; color: #ffffff; }
.chat-effort-subitem.selected { color: #ffffff; font-weight: 600; }
.chat-effort-subitem .check { color: #ffffff; font-size: 12px; margin-left: 8px; }
`;
