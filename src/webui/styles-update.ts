// Update section and sidebar update indicator styles.
export const WEBUI_STYLES_UPDATE = `
.sidebar-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.sidebar-update-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  margin-right: -4px;
  padding: 0;
  border-radius: var(--r-full);
  background: transparent !important;
  border: none !important;
  color: var(--muted);
  cursor: pointer;
  transition: all 120ms ease;
  user-select: none;
  animation: update-icon-blink 2s infinite ease-in-out;
}

.sidebar-update-btn:hover {
  animation: none;
  opacity: 1;
  background: var(--surface-secondary) !important;
  color: var(--foreground) !important;
}

@keyframes update-icon-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.sidebar-update-btn:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.sidebar-update-btn svg {
  width: 17px;
  height: 17px;
  stroke: currentColor;
  stroke-width: 2;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  display: block;
}

.update-card {
  margin-bottom: 20px;
}

.update-card .card-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.update-version-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.update-stat-box {
  background: var(--surface-secondary);
  border-radius: var(--field-radius);
  padding: 12px 14px;
}

.update-stat-box .stat-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  color: var(--muted);
  margin-bottom: 4px;
}

.update-stat-box .stat-val {
  font-size: 15px;
  font-weight: 600;
  color: var(--foreground);
  display: flex;
  align-items: center;
  gap: 8px;
}

.label-with-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.redirect-icon-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--accent);
  font-size: 11px;
  text-transform: none;
  letter-spacing: normal;
  font-weight: 500;
  text-decoration: none;
  padding: 2px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  transition: all 120ms ease;
}

.redirect-icon-link:hover {
  background: color-mix(in srgb, var(--accent) 22%, transparent);
  color: #ffffff;
}

.update-guide-callout {
  background: color-mix(in srgb, var(--surface-secondary) 85%, transparent);
  border: 1px solid var(--separator);
  border-radius: var(--field-radius);
  padding: 12px 14px;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
  margin-bottom: 14px;
}

.update-guide-callout ol {
  margin-left: 18px;
  margin-top: 6px;
}

.update-guide-callout li {
  margin-bottom: 4px;
}

.update-status-msg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  margin-top: 6px;
}

.update-error-box {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
  border-radius: var(--field-radius);
  padding: 14px 16px;
  margin-top: 14px;
  color: var(--foreground);
}

.update-error-box .error-title {
  color: var(--danger);
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.update-fallback-block {
  margin-top: 10px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: var(--r-sm);
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.update-actions-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
}


`;
