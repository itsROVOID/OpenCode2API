// HeroUI components stylesheet: buttons, cards, inputs, selects, textareas, stats and pill badges.
export const WEBUI_STYLES_COMPONENTS = `
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
  flex-wrap: wrap;
}

.page-head h1 {
  font-size: var(--fs-2xl);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--foreground);
}

.page-head p {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  margin-top: 4px;
}

.card {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: none;
}

.catalog-section, .catalog-card {
  margin-bottom: 24px;
}

.catalog-section h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  margin-bottom: 16px;
  color: var(--foreground);
}

.card:has(.table-container) {
  padding: 0;
  overflow: hidden;
}

.card:has(.table-container) > h2 {
  padding: 20px 24px 16px;
  margin-bottom: 0;
}

.card h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  margin-bottom: 18px;
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.grid-stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

@media (min-width: 900px) {
  .grid-stats-row {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 600px) {
  .grid {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }
}

.stat {
  background: var(--surface);
  border: none;
  border-radius: var(--radius);
  padding: 20px 22px;
  box-shadow: none;
  transition: background 150ms ease;
}

.stat:hover { background: color-mix(in srgb, var(--surface) 95%, white); }

.stat .label {
  color: var(--muted);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  margin-bottom: 8px;
}

.stat .value {
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--foreground);
  line-height: 1.15;
}

.stat .sub {
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  margin-top: 8px;
}

button, .btn {
  appearance: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  border: none;
  background: var(--surface-secondary);
  color: var(--foreground);
  border-radius: var(--field-radius);
  padding: 8px 18px;
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: transform 120ms ease, background 120ms ease, box-shadow 120ms ease;
  user-select: none;
  white-space: nowrap;
  outline: none;
}

button:hover, .btn:hover {
  background: var(--surface-tertiary);
  color: var(--foreground);
}

button:active:not(:disabled), .btn:active:not(:disabled) {
  transform: scale(0.97);
}

button:focus-visible, .btn:focus-visible, input:not(.search-input):focus-visible,
select:focus-visible, textarea:focus-visible {
  outline: 1px solid var(--focus);
  outline-offset: 1px;
}

button.primary, .btn.primary {
  background: var(--accent);
  color: var(--accent-foreground);
  font-weight: 600;
}

button.primary:hover, .btn.primary:hover {
  background: var(--accent-hover);
}

button.ghost, .btn.ghost {
  background: var(--surface-secondary);
  color: var(--foreground);
}

button.ghost:hover, .btn.ghost:hover {
  background: var(--surface-tertiary);
}

button.danger, .btn.danger {
  background: var(--danger);
  color: var(--danger-foreground);
  font-weight: 600;
}

button.danger:hover, .btn.danger:hover {
  background: var(--danger-hover);
}

button:disabled, .btn:disabled {
  opacity: var(--disabled-opacity);
  cursor: not-allowed;
  transform: none !important;
}

button.sm, .btn.sm {
  padding: 5px 12px;
  font-size: 12px;
  border-radius: 8px;
}

input, select, textarea {
  width: 100%;
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--field-radius);
  color: var(--foreground);
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  outline: none;
  transition: background 150ms ease, box-shadow 150ms ease;
}

select {
  cursor: pointer;
  appearance: none;
  background-color: rgba(22, 22, 22, 0.78);
  backdrop-filter: blur(28px) saturate(190%);
  -webkit-backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.55)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  padding-right: 34px;
}

select option {
  background: #181818;
  color: var(--foreground);
  padding: 8px 12px;
}

input:not(.search-input):hover:not(:disabled), textarea:hover:not(:disabled) { background: var(--surface-tertiary); }
select:hover:not(:disabled) { background-color: var(--surface-tertiary); }

input:not(.search-input):focus, select:focus, textarea:focus {
  background: var(--surface-tertiary);
  box-shadow: 0 0 0 1px var(--focus);
}

textarea { min-height: 140px; resize: vertical; line-height: 1.5; }
input::placeholder, textarea::placeholder { color: var(--muted); font-size: 13px; font-weight: 500; opacity: 1; }

.field { margin-bottom: var(--sp-4); }
.field label {
  display: block; font-size: 11px; text-transform: uppercase;
  letter-spacing: 0.07em; font-weight: 600; color: var(--muted); margin-bottom: 8px;
}
.field .hint { color: var(--muted); font-size: 12px; margin-top: 4px; font-weight: 500; }

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-3);
  margin-top: var(--sp-5);
}

.row { display: flex; gap: var(--sp-3); flex-wrap: wrap; align-items: center; }
.row > * { flex: 1 1 200px; }
.row > .shrink { flex: 0 0 auto; }

.badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: var(--r-full); font-size: 12px; font-weight: 500;
  border: none; background: var(--surface-secondary); color: var(--foreground);
  white-space: nowrap; line-height: 1.4;
}

.badge::before {
  content: ""; display: inline-block; width: 6px; height: 6px;
  border-radius: 50%; background: currentColor;
}

.badge.ok { color: var(--success); background: color-mix(in srgb, var(--success) 16%, transparent); }
.badge.warn { color: var(--warning); background: color-mix(in srgb, var(--warning) 16%, transparent); }
.badge.bad { color: var(--danger); background: color-mix(in srgb, var(--danger) 16%, transparent); }
`;
