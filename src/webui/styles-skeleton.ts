// Skeleton Loading animations and structural wireframe styles for the WebUI.
export const WEBUI_STYLES_SKELETON = `
@keyframes skeleton-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton-shimmer,
.skeleton-box,
.skeleton-line,
.skeleton-circle,
.skeleton-avatar,
.skeleton-btn,
.skeleton-pill {
  position: relative;
  overflow: hidden;
  background: linear-gradient(
    90deg,
    var(--surface-secondary, rgba(255, 255, 255, 0.06)) 25%,
    var(--surface-tertiary, rgba(255, 255, 255, 0.12)) 37%,
    var(--surface-secondary, rgba(255, 255, 255, 0.06)) 63%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.4s ease-in-out infinite;
  border-radius: var(--r-sm, 6px);
  pointer-events: none;
}

[data-theme="light"] .skeleton-shimmer,
[data-theme="light"] .skeleton-box,
[data-theme="light"] .skeleton-line,
[data-theme="light"] .skeleton-circle,
[data-theme="light"] .skeleton-avatar,
[data-theme="light"] .skeleton-btn,
[data-theme="light"] .skeleton-pill {
  background: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.05) 25%,
    rgba(0, 0, 0, 0.10) 37%,
    rgba(0, 0, 0, 0.05) 63%
  );
  background-size: 200% 100%;
}

.skeleton-line {
  height: 14px;
  margin-bottom: 8px;
}
.skeleton-line:last-child { margin-bottom: 0; }
.skeleton-line.w-20 { width: 20%; }
.skeleton-line.w-35 { width: 35%; }
.skeleton-line.w-50 { width: 50%; }
.skeleton-line.w-65 { width: 65%; }
.skeleton-line.w-80 { width: 80%; }
.skeleton-line.w-100 { width: 100%; }
.skeleton-line.h-title { height: 26px; border-radius: var(--r-md, 8px); }
.skeleton-line.h-sub { height: 16px; }

.skeleton-avatar,
.skeleton-circle {
  border-radius: 50%;
  flex-shrink: 0;
}
.skeleton-avatar { width: 40px; height: 40px; }

.skeleton-btn {
  height: 36px;
  width: 96px;
  border-radius: var(--r-md, 8px);
}
.skeleton-btn.sm { height: 30px; width: 72px; }

.skeleton-pill {
  height: 28px;
  width: 76px;
  border-radius: var(--r-full, 9999px);
}

.skeleton-card {
  background: var(--surface, rgba(255, 255, 255, 0.03));
  border: none;
  border-radius: var(--radius, 14px);
  padding: var(--sp-5, 20px);
  margin-bottom: var(--sp-4, 16px);
}

.skeleton-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-6, 24px);
  gap: var(--sp-4, 16px);
}
.skeleton-header-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.skeleton-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: var(--sp-4, 16px);
  margin-bottom: var(--sp-6, 24px);
}
.skeleton-stat-card {
  background: var(--surface, rgba(255, 255, 255, 0.03));
  border: none;
  border-radius: var(--radius, 14px);
  padding: var(--sp-5, 20px);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.skeleton-toolbar {
  display: flex;
  align-items: center;
  gap: var(--sp-3, 12px);
  margin-bottom: var(--sp-4, 16px);
  flex-wrap: wrap;
}
.skeleton-search-bar {
  flex: 1;
  min-width: 200px;
  height: 40px;
  border-radius: var(--r-md, 10px);
}

.skeleton-table {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.skeleton-table-header {
  height: 38px;
  border-radius: var(--r-sm, 6px);
  background: var(--surface-secondary, rgba(255, 255, 255, 0.04));
}
.skeleton-table-row {
  height: 46px;
  border-radius: var(--r-sm, 6px);
  display: flex;
  align-items: center;
  padding: 0 16px;
  gap: 16px;
}

.skeleton-chart-card {
  min-height: 240px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.skeleton-chart-bars {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 150px;
  padding-top: 16px;
}
.skeleton-chart-bar {
  flex: 1;
  border-radius: 4px 4px 0 0;
}

.skeleton-chat {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px 0;
  max-width: 820px;
  margin: 0 auto;
}
.skeleton-chat-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.skeleton-chat-row.user {
  flex-direction: row-reverse;
}
.skeleton-chat-bubble {
  padding: 16px 20px;
  border-radius: 14px;
  background: var(--surface, rgba(255, 255, 255, 0.04));
  border: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 220px;
  max-width: 70%;
}
.skeleton-chat-row.user .skeleton-chat-bubble {
  background: var(--surface-secondary, rgba(255, 255, 255, 0.06));
}

.skeleton-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: var(--sp-4, 16px);
}
.skeleton-input {
  height: 42px;
  border-radius: var(--field-radius, 10px);
}
`;
