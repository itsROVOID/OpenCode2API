// Light Theme (Greyscale) and Sidebar Footer Theme Switcher Styles
export const WEBUI_STYLES_THEME_LIGHT = `
/* Sidebar Footer Actions Layout */
.sidebar-footer-actions {
  display: flex; align-items: center; gap: var(--sp-2); position: relative; width: 100%;
}
.sidebar-footer-actions .logout-btn { flex: 1 1 auto; min-width: 0; }

/* Theme Toggle Button: No BG & No Border */
.theme-combobox-wrapper { position: relative; flex: 0 0 auto; }
.theme-toggle-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; border-radius: var(--r-full);
  border: none !important; background: transparent !important;
  color: var(--muted); cursor: pointer; padding: 0;
  transition: all 120ms ease; user-select: none;
}
.theme-toggle-btn:hover { background: var(--surface-secondary) !important; color: var(--foreground) !important; }
.theme-toggle-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.theme-toggle-btn svg {
  width: 17px; height: 17px; stroke: currentColor; stroke-width: 2;
  fill: none; stroke-linecap: round; stroke-linejoin: round; display: block;
}

/* Upward ComboBox Menu */
.theme-combobox-menu {
  position: absolute; bottom: calc(100% + 8px); right: 0; min-width: 148px;
  background: var(--overlay); border: 1px solid var(--border); border-radius: var(--r-md);
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.25), 0 8px 10px -6px rgba(0,0,0,0.15);
  padding: 4px; z-index: 100; display: flex; flex-direction: column; gap: 2px;
}
.theme-combobox-menu[hidden] { display: none !important; }
.theme-option {
  display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px;
  border-radius: var(--r-sm); border: none; background: transparent; color: var(--foreground);
  font-size: 13px; font-weight: 500; cursor: pointer; text-align: left; transition: background 120ms ease;
}
.theme-option:hover, .theme-option:focus-visible { background: var(--surface-secondary); outline: none; }
.theme-option.selected { font-weight: 600; background: color-mix(in srgb, var(--accent) 12%, transparent); }
.theme-opt-icon { font-size: 14px; display: inline-flex; align-items: center; justify-content: center; width: 18px; color: currentColor; }
.theme-opt-icon svg { stroke: currentColor; display: block; }
.theme-opt-label { flex: 1 1 auto; }
.theme-opt-check { font-size: 13px; font-weight: 700; color: var(--foreground); opacity: 0; display: inline-flex; align-items: center; }
.theme-opt-check svg { stroke: currentColor; display: block; }
.theme-option.selected .theme-opt-check { opacity: 1; }

/* [data-theme="light"] Greyscale Overrides Across All Views */
[data-theme="light"] { color-scheme: light; }
[data-theme="light"] #mobile-nav { background: rgba(255, 255, 255, 0.92); border-bottom: 1px solid var(--separator); }
[data-theme="light"] #menu-toggle { color: var(--foreground) !important; }

/* Sidebar Navigation & Red Logout on Hover */
[data-theme="light"] .sidebar-profile:hover { background: var(--surface-secondary); }
[data-theme="light"] .nav-item:not(.logout-btn):hover,
[data-theme="light"] .nav-item:not(.logout-btn).active { background: var(--surface-secondary); color: var(--foreground); }
[data-theme="light"] .logout-btn:hover { background: color-mix(in srgb, #ef4444 14%, transparent) !important; color: #ef4444 !important; }
[data-theme="light"] .logout-btn:hover .nav-icon { stroke: #ef4444 !important; }

/* Hover Text Visibility Fix (No white text on light buttons) */
[data-theme="light"] .chat-new-btn:hover,
[data-theme="light"] .chat-search-pill:hover,
[data-theme="light"] .chat-export-btn:hover,
[data-theme="light"] .chat-action-btn:hover,
[data-theme="light"] .chat-code-copy-btn:hover,
[data-theme="light"] .chat-preview-copy-btn:hover,
[data-theme="light"] .chat-upload-btn:hover,
[data-theme="light"] .chat-more-btn:hover {
  color: var(--foreground) !important; background: var(--surface-secondary) !important;
}
[data-theme="light"] .chat-search-pill:hover svg,
[data-theme="light"] .chat-export-btn:hover svg,
[data-theme="light"] .chat-upload-btn:hover svg { stroke: var(--foreground) !important; }

/* New Chat Greeting & Suggested Questions Titles Darker */
[data-theme="light"] .chat-empty-title,
[data-theme="light"] .chat-container.empty-chat .chat-empty-title { color: var(--foreground) !important; font-weight: 500 !important; }
[data-theme="light"] .chat-rec-header,
[data-theme="light"] .chat-rec-header span,
[data-theme="light"] .chat-rec-cat { color: var(--foreground) !important; font-weight: 600 !important; }
[data-theme="light"] .chat-rec-prompt { color: var(--muted) !important; }
[data-theme="light"] .chat-rec-item { border-top: 1px solid var(--border) !important; }
[data-theme="light"] .chat-rec-item:hover .chat-rec-prompt { color: var(--foreground) !important; }

/* Remove Catalog Border on Models Page & Style Grid/Cards */
[data-theme="light"] .catalog-card,
[data-theme="light"] .catalog-section,
[data-theme="light"] .card:has(.grid) { border: none !important; box-shadow: none !important; background: transparent !important; }
[data-theme="light"] .model-card-item {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}
[data-theme="light"] .model-card-item:hover { background: #ffffff !important; border-color: var(--foreground) !important; }

/* Cards, Sections, Modals & Login Panel */
[data-theme="light"] .card,
[data-theme="light"] .login-card,
[data-theme="light"] .modal-dialog,
[data-theme="light"] .chart-card {
  background: var(--surface) !important; border: 1px solid var(--border) !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04) !important;
}

/* List Containers & Separated Row Item Backgrounds */
[data-theme="light"] .table-card { background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .table-container { border-color: var(--border) !important; }
[data-theme="light"] th { color: var(--muted) !important; background: transparent !important; }
[data-theme="light"] tbody tr td { background: var(--surface) !important; color: var(--foreground) !important; }
[data-theme="light"] tbody tr:hover td { background: #ffffff !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
[data-theme="light"] .cell-primary { color: var(--foreground) !important; }
[data-theme="light"] .cell-muted { color: var(--muted) !important; }
[data-theme="light"] .copy-btn:hover { color: var(--foreground) !important; }

/* Toggle Switches */
[data-theme="light"] .switch-track.active { background: var(--foreground) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .switch-track.active .switch-thumb { background: var(--background) !important; }
[data-theme="light"] .switch-track:not(.active) { background: var(--border) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .switch-track:not(.active) .switch-thumb { background: #ffffff !important; }

/* Form Controls, Inputs & Comboboxes */
[data-theme="light"] input[type="text"],
[data-theme="light"] input[type="password"],
[data-theme="light"] input[type="search"],
[data-theme="light"] select,
[data-theme="light"] textarea {
  background: var(--field-background) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] input:focus, [data-theme="light"] select:focus, [data-theme="light"] textarea:focus {
  border-color: var(--foreground) !important; box-shadow: 0 0 0 2px color-mix(in srgb, var(--foreground) 15%, transparent) !important;
}
[data-theme="light"] .combobox-trigger {
  background: var(--field-background) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] .combobox-trigger:hover { background: var(--surface-secondary) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .popover-menu,
[data-theme="light"] .combobox-menu,
[data-theme="light"] .combobox-dropdown,
[data-theme="light"] .filter-popover,
[data-theme="light"] .columns-popover,
[data-theme="light"] .chat-md-context-menu {
  background: var(--overlay) !important; border: 1px solid var(--border) !important;
  box-shadow: 0 12px 36px rgba(0,0,0,0.12) !important; color: var(--foreground) !important;
}
[data-theme="light"] .popover-item,
[data-theme="light"] .chat-md-menu-item { color: var(--foreground) !important; }
[data-theme="light"] .popover-item:hover,
[data-theme="light"] .chat-md-menu-item:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-md-menu-sep { background: var(--border) !important; }

/* Segmented Controls & Buttons */
[data-theme="light"] .segmented-control { background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .segmented-thumb { background: #ffffff !important; box-shadow: 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06) !important; }
[data-theme="light"] .segmented-btn { color: var(--muted) !important; }
[data-theme="light"] .segmented-btn:hover { color: var(--foreground) !important; }
[data-theme="light"] .segmented-btn.active { color: var(--foreground) !important; font-weight: 600 !important; }
[data-theme="light"] button.primary, [data-theme="light"] .btn.primary {
  background: var(--foreground) !important; color: var(--background) !important; border: none !important;
}
[data-theme="light"] button.primary:hover, [data-theme="light"] .btn.primary:hover {
  background: color-mix(in srgb, var(--foreground) 85%, transparent) !important;
}
[data-theme="light"] .pill-btn { background: var(--surface) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important; }
[data-theme="light"] .pill-btn:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .action-btn { border: 1px solid var(--border); }

/* AI Chat Composer, Inputs, Bubbles & Chips */
[data-theme="light"] .chat-composer-box,
[data-theme="light"] .chat-composer-box:hover,
[data-theme="light"] .chat-composer-box:focus-within {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
}
[data-theme="light"] .chat-textarea,
[data-theme="light"] .chat-textarea:hover,
[data-theme="light"] .chat-textarea:focus,
[data-theme="light"] .chat-textarea:focus-visible { color: var(--foreground) !important; }
[data-theme="light"] .chat-textarea::before { color: var(--muted) !important; }
[data-theme="light"] .chat-drop-overlay { background: rgba(255, 255, 255, 0.95) !important; color: var(--foreground) !important; }
[data-theme="light"] .chat-model-pill {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-send-btn { background: var(--foreground) !important; color: var(--background) !important; }
[data-theme="light"] .chat-send-btn svg { stroke: var(--background) !important; }
[data-theme="light"] .chat-action-btn { color: var(--muted) !important; }
[data-theme="light"] .chat-attachment-card,
[data-theme="light"] .chat-file-card { background: var(--surface) !important; border: 1px solid var(--border) !important; }
[data-theme="light"] .chat-attachment-card:hover,
[data-theme="light"] .chat-file-card:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-attachment-thumb,
[data-theme="light"] .chat-file-card-icon {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-bubble.user {
  background: var(--surface-secondary) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-rec-chip { background: var(--surface) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important; }
[data-theme="light"] .chat-rec-chip:hover { background: var(--surface-secondary) !important; border-color: var(--foreground) !important; }
[data-theme="light"] .chat-thought-block { background: var(--surface-secondary) !important; border-left-color: var(--border) !important; }
[data-theme="light"] .chat-thought-block summary { color: var(--muted) !important; }
[data-theme="light"] .chat-search-pill {
  background: var(--surface) !important; border-color: var(--border) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.08) !important;
}
[data-theme="light"] .chat-scroll-down-btn {
  background: var(--surface) !important; color: var(--foreground) !important; border: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-scroll-down-btn:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-jump-track { background: var(--surface-secondary) !important; border-color: var(--border) !important; }
[data-theme="light"] .chat-jump-dot { background: var(--muted) !important; }
[data-theme="light"] .chat-jump-dot.active { background: var(--foreground) !important; }
[data-theme="light"] .chat-jump-tooltip {
  background: var(--overlay) !important; color: var(--foreground) !important;
  border: 1px solid var(--border) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
}

/* Markdown Tables with BG, Shaded Header & Borders */
[data-theme="light"] .chat-table-wrap {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 1px 3px rgba(0,0,0,0.05) !important;
}
[data-theme="light"] .chat-md-table { background: var(--surface) !important; }
[data-theme="light"] .chat-md-table th {
  background: var(--surface-secondary) !important; color: var(--foreground) !important;
  font-weight: 600 !important; border-bottom: 1px solid var(--border) !important;
  border-top: none !important; border-left: none !important; border-right: none !important;
}
[data-theme="light"] .chat-md-table td {
  border-bottom: 1px solid var(--border) !important; border-top: none !important;
  border-left: none !important; border-right: none !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-md-table tr:hover td { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-inline-code,
[data-theme="light"] p code, [data-theme="light"] li code, [data-theme="light"] td code {
  background: var(--surface-secondary) !important; border: 1px solid var(--border) !important; color: var(--foreground) !important;
}

/* Code Blocks, Flowcharts, Headings & Preview Panel */
[data-theme="light"] .chat-preview-doc h1,
[data-theme="light"] .chat-preview-doc h2,
[data-theme="light"] .chat-preview-doc h3 { color: var(--foreground) !important; border-bottom-color: var(--border) !important; }
[data-theme="light"] .chat-preview-doc p { color: var(--foreground) !important; }
[data-theme="light"] .chat-preview-dl-toggle { border-left: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-action-group { background: var(--surface) !important; border-color: var(--border) !important; }
[data-theme="light"] .chat-preview-action-group:hover { background: var(--surface-secondary) !important; }
[data-theme="light"] .chat-code-block {
  background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: 0 2px 8px rgba(0,0,0,0.04) !important;
}
[data-theme="light"] .chat-code-header {
  background: var(--surface-secondary) !important; border-bottom: 1px solid var(--border) !important; color: var(--muted) !important;
}
[data-theme="light"] .chat-code-block pre, [data-theme="light"] .chat-code-block code {
  background: transparent !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-code-pre { background: var(--surface) !important; }
[data-theme="light"] .chat-preview-panel { background: var(--surface) !important; border-left: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-header { background: var(--surface) !important; border-bottom: 1px solid var(--border) !important; }
[data-theme="light"] .chat-preview-ide-gutter {
  background: var(--surface-secondary) !important; color: var(--muted) !important; border-right: 1px solid var(--border) !important;
}
[data-theme="light"] .chat-preview-dl-menu {
  background: var(--overlay) !important; border: 1px solid var(--border) !important; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.12) !important;
}
[data-theme="light"] .chat-flowchart-card {
  background: var(--surface) !important; border-color: var(--border) !important; box-shadow: 0 2px 8px rgba(0,0,0,0.04) !important;
}
[data-theme="light"] .chat-flow-node {
  background: var(--surface-secondary) !important; border-color: var(--border) !important; color: var(--foreground) !important;
}
[data-theme="light"] .chat-checklist-card { background: var(--surface) !important; border-color: var(--border) !important; }
[data-theme="light"] .tok-kw { color: #e11d48; font-weight: 600; }
[data-theme="light"] .tok-str { color: #059669; }
[data-theme="light"] .tok-comm { color: #71717a; font-style: italic; }
[data-theme="light"] .tok-fn { color: #2563eb; }
[data-theme="light"] .tok-num { color: #d97706; }
[data-theme="light"] .tok-type { color: #7c3aed; }

/* Charts: SVG Lines, Tooltips & Bar Fills */
[data-theme="light"] .monitor-chart-grid line { stroke: var(--border); }
[data-theme="light"] .monitor-chart-axis text { fill: var(--muted); }
[data-theme="light"] .monitor-chart-tooltip {
  background: var(--overlay); color: var(--foreground); border: 1px solid var(--border); box-shadow: 0 6px 18px rgba(0,0,0,0.1);
}
[data-theme="light"] .chart-bar { fill: var(--foreground); }
[data-theme="light"] .chart-bar-bg { fill: var(--surface-secondary); }
`;
