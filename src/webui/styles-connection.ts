// Dashboard connection card: endpoint and API key rows with eye/copy actions.
export const WEBUI_STYLES_CONNECTION = `
.connection-card {
  padding: 20px 24px;
  margin-bottom: 20px;
}

.connection-card h2 {
  margin-bottom: 14px;
}

.connection-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 0;
  flex-wrap: wrap;
}

.connection-label {
  flex: 0 0 88px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 600;
  color: var(--muted);
}

.connection-value {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1 1 260px;
  min-width: 0;
  background: var(--surface-secondary);
  border-radius: var(--field-radius);
  padding: 4px 10px;
}

.connection-code {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  font-size: 12px;
  color: var(--foreground);
  scrollbar-width: thin;
}

.connection-value .copy-btn {
  margin-left: 2px;
  flex: 0 0 auto;
}
`;