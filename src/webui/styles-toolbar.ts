// Toolbar stylesheet: search box expanding/collapsing, bulk test button, and popover menus.
export const WEBUI_STYLES_TOOLBAR = `
.search-box {
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
  width: 36px;
  border-radius: 50%;
  background: var(--surface-secondary);
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  transition: width 0.28s cubic-bezier(0.16, 1, 0.3, 1), border-radius 0.28s ease, background 0.15s ease;
  overflow: hidden;
  cursor: pointer;
}
.search-box.expanded, .search-box:focus-within {
  width: 220px;
  border-radius: var(--field-radius);
  background: #181818;
  cursor: default;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
.search-input {
  width: 100%;
  height: 100%;
  padding: 8px 12px 8px 34px;
  font-size: 13px;
  font-weight: 500;
  background: transparent !important;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  color: var(--foreground);
  opacity: 0;
  transition: opacity 0.2s ease;
  pointer-events: none;
}
.search-box.expanded .search-input, .search-box:focus-within .search-input {
  opacity: 1;
  pointer-events: auto;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
.search-input::placeholder {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  opacity: 1;
}
.search-icon {
  position: absolute;
  left: 10px;
  pointer-events: none;
  width: 15px;
  height: 15px;
  color: var(--muted);
  flex-shrink: 0;
}

.bulk-test-btn {
  position: relative;
  height: 36px;
  padding: 0 16px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  overflow: hidden;
  white-space: nowrap;
}
.bulk-test-btn:hover:not(:disabled) { background: var(--surface-tertiary); }
.bulk-test-btn.testing {
  min-width: 140px;
  background: #181818;
  cursor: wait;
}
.bulk-test-track {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 4px;
  height: 3px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
  overflow: hidden;
}
.bulk-test-progress-fill {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.15s ease;
}
.bulk-test-label {
  font-size: 12px;
  font-weight: 600;
  padding-bottom: 2px;
}

.popover-wrap { position: relative; }
.popover-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 80;
  background: rgba(18, 18, 18, 0.82);
  border-radius: var(--radius);
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 8px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.75);
  min-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  backdrop-filter: blur(32px) saturate(200%);
  -webkit-backdrop-filter: blur(32px) saturate(200%);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-8px) scale(0.96);
  pointer-events: none;
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s;
}
.popover-menu.open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}
.popover-section-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  padding: 6px 10px 2px;
}
.models-filter-masonry {
  display: grid;
  grid-template-columns: repeat(2, minmax(130px, 1fr));
  gap: 6px 14px;
}
.models-filter-col {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.popover-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--foreground);
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  transition: background 120ms ease;
}
.popover-item:hover { background: var(--surface-secondary); }
.popover-item.selected { font-weight: 600; color: var(--accent); }

.combobox-wrap { position: relative; display: inline-flex; }
.field .combobox-wrap { display: flex; width: 100%; }
.combobox-trigger {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--field-radius);
  background: #181818;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
  user-select: none;
  outline: none;
  width: 100%;
}
.combobox-trigger:hover {
  background: #222222;
  border-color: rgba(255, 255, 255, 0.22);
}
.pagination-controls .combobox-trigger,
.pagination-bar .combobox-trigger {
  border-radius: var(--r-full);
  width: auto;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}
.chart-header-actions .combobox-trigger {
  border-radius: var(--r-full);
  background: var(--surface-secondary) !important;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
  color: var(--foreground);
  font-weight: 500;
  width: auto;
}
.chart-header-actions .combobox-trigger:hover {
  background: var(--surface-tertiary) !important;
  border: none !important;
}
.combobox-arrow {
  width: 14px;
  height: 14px;
  stroke: var(--muted);
  transition: transform 0.2s ease;
  flex-shrink: 0;
}
.combobox-wrap.open .combobox-arrow { transform: rotate(180deg); }
.combobox-menu {
  position: absolute;
  top: calc(100% + 6px);
  bottom: auto;
  left: 0;
  min-width: 130px;
  width: 100%;
  max-height: 240px;
  overflow-y: auto;
}
.pagination-controls .combobox-menu,
.pagination-bar .combobox-menu {
  top: auto;
  bottom: calc(100% + 6px);
  width: auto;
  transform-origin: bottom center;
  transform: translateY(8px) scale(0.96);
}
.pagination-controls .combobox-menu.open,
.pagination-bar .combobox-menu.open {
  transform: translateY(0) scale(1);
}
.chart-header-actions .combobox-menu {
  width: auto;
  min-width: 140px;
  right: 0;
  left: auto;
}
`;
