// HeroUI views stylesheet: actions, charts, logs, modal, toast and login screen.
export const WEBUI_STYLES_VIEWS = `
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 14px;
  border-radius: var(--r-full);
  background: var(--surface-secondary);
  border: none;
  color: var(--foreground);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 120ms ease;
  line-height: 1.4;
}

.action-btn:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

.action-btn.icon-only {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  color: var(--muted);
}

.action-btn.icon-only:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

#btn-reset-defaults {
  background: transparent;
}
#btn-reset-defaults:hover,
#btn-reset-defaults:focus,
#btn-reset-defaults:active {
  background: transparent;
  color: var(--foreground);
}

.action-btn.icon-only.delete { color: #ef4444; }
.action-btn.icon-only.delete:hover { background: rgba(239, 68, 68, 0.16); color: #ef4444; }

.keys-actions-cell {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  vertical-align: middle;
}

.toggle-switch {
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.switch-track {
  width: 38px;
  height: 22px;
  background: var(--surface-tertiary);
  border-radius: 9999px;
  padding: 2px;
  transition: background 0.2s ease, border-color 0.2s ease;
  display: flex;
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.15);
}
.switch-track.active { background: #ffffff; border-color: #ffffff; }
.switch-thumb {
  width: 16px;
  height: 16px;
  background: #888888;
  border-radius: 50%;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), background 0.2s ease;
  transform: translateX(0);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}
.switch-track.active .switch-thumb { transform: translateX(16px); background: #121212; }

.models-cards-wrap { display: flex; flex-direction: column; gap: 8px; }
.models-grid-wrap { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.model-card-item {
  background: #181818;
  border-radius: var(--radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid var(--separator);
  transition: background 120ms ease;
}
.model-card-item:hover { background: #1d1d1d; }
.model-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.model-card-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }

#toast {
  position: fixed;
  right: var(--sp-6);
  bottom: var(--sp-6);
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--radius);
  padding: var(--sp-3) var(--sp-5);
  font-size: var(--fs-sm);
  font-weight: 500;
  max-width: 400px;
  display: none;
  z-index: 100;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

#toast.show {
  display: block;
  animation: toast-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

#toast.error {
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 12%, var(--surface-secondary));
}

#modal-container {
  position: fixed;
  inset: 0;
  background: var(--backdrop);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-4);
  transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
#modal-container.modal-closing { opacity: 0; pointer-events: none; }

.modal-box {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  width: 100%;
  max-width: 420px;
  padding: 28px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
  animation: modal-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
#modal-container.modal-closing .modal-box { transform: scale(0.96); opacity: 0; }

.modal-box h2 {
  font-size: var(--fs-xl);
  font-weight: 600;
  letter-spacing: -0.02em;
  margin-bottom: var(--sp-4);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-3);
  margin-top: var(--sp-5);
}

.log-line {
  display: grid;
  grid-template-columns: 88px 64px 1fr;
  gap: var(--sp-3);
  padding: 8px 0;
  border-bottom: 1px solid var(--separator);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--fs-xs);
  align-items: baseline;
}

.log-line .time { color: var(--muted); }
.log-line .level {
  text-transform: uppercase;
  font-weight: 600;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  display: inline-block;
  text-align: center;
}

.log-line .level.debug { color: var(--muted); background: var(--surface-secondary); }
.log-line .level.info { color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, transparent); }
.log-line .level.warn { color: var(--warning); background: var(--warn-bg); }
.log-line .level.error { color: var(--danger); background: var(--bad-bg); }
.log-line .message { color: var(--foreground); word-break: break-word; }

#login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-6);
}

#login .card {
  width: 100%;
  max-width: 400px;
  margin: 0;
  padding: 32px;
  border-radius: var(--radius);
  background: var(--surface);
  border: none;
}

#login h1 {
  font-size: var(--fs-2xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: var(--sp-2);
}

#login p {
  color: var(--muted);
  font-size: var(--fs-sm);
  margin-bottom: var(--sp-6);
}

.hidden { display: none !important; }

.bar {
  height: 6px;
  background: var(--surface-secondary);
  border-radius: 3px;
  overflow: hidden;
}

.bar > span {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
}

.empty {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  padding: 38px 16px;
  text-align: center;
  line-height: 1.4;
}

@keyframes toast-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes modal-in {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

@media (max-width: 768px) {
  #toast {
    left: var(--sp-4);
    right: var(--sp-4);
    bottom: var(--sp-4);
    max-width: none;
  }

  .log-line {
    grid-template-columns: 74px 54px 1fr;
    font-size: 11px;
    gap: 6px;
  }
}
`;
