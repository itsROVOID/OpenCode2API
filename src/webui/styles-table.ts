// HeroUI Workers-style table stylesheet: containers, separated dark rows, sorting and pagination.
export const WEBUI_STYLES_TABLE = `
.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.list-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.list-title h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--foreground);
  margin: 0;
}
.count-badge {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface-secondary);
  padding: 2px 8px;
  border-radius: var(--r-full);
}

.list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.toolbar-left, .toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  transition: background 120ms ease;
  user-select: none;
}
.pill-btn:hover { background: var(--surface-tertiary); }
.pill-btn.active { background: var(--surface-tertiary); color: var(--foreground); }
.pill-btn.icon-only { width: 36px; padding: 0; justify-content: center; }
.pill-icon { width: 15px; height: 15px; stroke: currentColor; flex-shrink: 0; }

.table-card {
  background: #232323;
  border-radius: var(--radius);
  padding: 0 6px 6px 6px;
  margin-bottom: 24px;
  overflow: hidden;
}

.table-container {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  border-radius: 12px;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0 2px;
  font-size: 14px;
  white-space: nowrap;
}

th {
  text-align: left;
  font-weight: 500;
  color: var(--muted);
  font-size: 13px;
  letter-spacing: -0.01em;
  padding: 8px 16px;
  background: transparent;
  user-select: none;
}
th:last-child { text-align: right; }
th.sortable { cursor: pointer; transition: color 120ms ease; }
th.sortable:hover { color: var(--foreground); }
.sort-icon { display: inline-flex; vertical-align: middle; margin-left: 6px; }
.sort-icon svg { width: 13px; height: 13px; stroke: currentColor; }

tbody tr td {
  background: #181818;
  padding: 14px 18px;
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  vertical-align: middle;
  border-radius: 0;
  transition: background 100ms ease;
}
tbody tr:hover td { background: #1d1d1d; }
tbody tr td:last-child { text-align: right; }
tbody tr:first-child td:first-child { border-top-left-radius: 12px; }
tbody tr:first-child td:last-child { border-top-right-radius: 12px; }
tbody tr:last-child td:first-child { border-bottom-left-radius: 12px; }
tbody tr:last-child td:last-child { border-bottom-right-radius: 12px; }
tbody tr:only-child td:first-child { border-radius: 12px 0 0 12px; }
tbody tr:only-child td:last-child { border-radius: 0 12px 12px 0; }

.cell-primary { font-weight: 600; color: var(--foreground); }
.cell-muted { color: var(--muted); font-weight: 400; }

.copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 3px;
  margin-left: 6px;
  border-radius: 4px;
  color: var(--muted);
  vertical-align: middle;
  transition: color 120ms ease;
}
.copy-btn:hover { color: var(--foreground); }
.copy-btn svg { width: 14px; height: 14px; }

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 4px;
  flex-wrap: wrap;
  gap: 12px;
}
.pagination-info { font-size: 13px; font-weight: 500; color: var(--muted); }
.pagination-controls { display: flex; align-items: center; gap: 6px; }
.filter-select { height: 36px; padding: 0 34px 0 14px; }
.page-btn {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--r-full);
  font-size: 12px;
  font-weight: 500;
  background: var(--surface-secondary);
  border: none;
  color: var(--foreground);
  cursor: pointer;
  min-width: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 120ms ease;
}
.page-btn.page-step { padding: 0 16px; }
.page-btn:hover:not(:disabled) { background: var(--surface-tertiary); }
.page-btn.active { background: var(--accent); color: var(--accent-foreground); font-weight: 600; }
.page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.page-ellipsis { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 36px; color: var(--muted); }

.empty-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 38px 16px;
  gap: 10px;
  text-align: center;
}
.empty-state-icon { width: 22px; height: 22px; stroke: var(--muted); opacity: 0.75; }
.empty-state-text { font-size: 13px; font-weight: 500; color: var(--muted); margin: 0; line-height: 1.4; }

.quota-progress-cell {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
}
.quota-progress-track {
  width: 90px;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  overflow: hidden;
}
.quota-progress-fill {
  height: 100%;
  border-radius: 9999px;
  background: #ffffff;
  transition: width 0.3s ease, background 0.3s ease;
}
.quota-progress-fill.critical {
  background: var(--danger, #ef4444);
}
.quota-progress-label {
  min-width: 44px;
  text-align: right;
  font-weight: 600;
}

.field-reset-btn {
  background: transparent;
  border: none;
  color: var(--muted);
  cursor: pointer;
  padding: 2px 4px;
  font-size: 13px;
  line-height: 1;
  margin-left: 6px;
  border-radius: 4px;
  transition: color 0.15s, background 0.15s;
  vertical-align: middle;
}
.field-reset-btn:hover {
  color: var(--foreground);
  background: rgba(255, 255, 255, 0.08);
}

.quota-stacked-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.quota-win-row {
  display: flex;
  align-items: center;
  min-height: 24px;
}
td:last-child .quota-win-row {
  justify-content: flex-end;
}
`;
