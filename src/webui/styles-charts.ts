// Overview performance bar chart & multi-line model usage chart styles.
export const WEBUI_STYLES_CHARTS = `
.overview-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
@media (max-width: 900px) {
  .overview-charts-grid { grid-template-columns: 1fr; }
}

.chart-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  min-height: 320px;
}

.chart-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}
.chart-card-header h2 {
  font-size: var(--fs-lg);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--foreground);
  margin: 0;
}
.chart-header-actions { display: flex; align-items: center; gap: 12px; }

.chart-legend {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}
.chart-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: opacity 0.15s ease, background 0.15s ease;
}
.chart-legend-item:hover { background: rgba(255, 255, 255, 0.06); }
.chart-legend-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
.dot-white { background: #ffffff; }
.dot-gray { background: rgba(255, 255, 255, 0.45); }

.perf-stats {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.perf-stat-item { display: flex; flex-direction: column; }
.perf-stat-val {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.perf-stat-label { font-size: 11px; font-weight: 500; color: var(--muted); margin-top: 2px; }

.traffic-stat { margin-bottom: 18px; }
.traffic-val {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.025em;
  line-height: 1.15;
}
.traffic-label { font-size: 11px; font-weight: 500; color: var(--muted); margin-top: 2px; }

.chart-container-box { position: relative; width: 100%; }
.chart-content-area { position: relative; width: 100%; display: flex; }
.chart-y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
  padding-right: 12px;
  width: 36px;
  user-select: none;
  text-align: right;
  line-height: 1;
  height: 130px;
  flex-shrink: 0;
}
.chart-grid-area { position: relative; flex: 1 1 auto; min-width: 0; }
.chart-grid-line {
  position: absolute;
  left: 0;
  right: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  pointer-events: none;
}

.chart-columns {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  height: 154px;
  width: 100%;
}
.chart-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  flex: 1 1 0;
  cursor: pointer;
  position: relative;
  min-width: 0;
}
.chart-col-bar-slot {
  height: 130px;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  position: relative;
}
.chart-bar-pill {
  width: 14px;
  max-width: 75%;
  background: #ffffff;
  border-radius: 9999px;
  transition: height 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s ease, filter 0.15s ease;
  min-height: 4px;
}
.chart-columns:hover .chart-bar-pill { opacity: 0.22; }
.chart-col:hover .chart-bar-pill {
  opacity: 1 !important;
  filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.7));
  background: #ffffff;
}
.chart-col-label {
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--muted);
  user-select: none;
  transition: opacity 0.15s ease, color 0.15s ease;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.chart-columns:hover .chart-col-label { opacity: 0.35; }
.chart-col:hover .chart-col-label { opacity: 1 !important; color: #ffffff; font-weight: 600; }
.chart-col-tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  background: rgba(18, 18, 18, 0.78);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  border: none !important;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease, transform 0.15s ease;
  z-index: 20;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
}
.chart-col:hover .chart-col-tooltip { opacity: 1; transform: translateX(-50%) translateY(0); }

.chart-line-area { position: relative; height: 130px; width: 100%; }
.chart-svg-wrap { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.chart-svg-path { transition: opacity 0.2s ease, stroke-width 0.2s ease; cursor: pointer; }
.chart-svg-wrap.dim-2 .line-2 { opacity: 0.15; }
.chart-svg-wrap.dim-1 .line-1 { opacity: 0.15; }
.chart-svg-wrap.dim-2 .line-1 { opacity: 1; stroke-width: 3.5px; filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.8)); }
.chart-svg-wrap.dim-1 .line-2 { opacity: 1; stroke-width: 3px; stroke: #ffffff; filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.8)); }

.chart-guide-line { stroke: rgba(255, 255, 255, 0.3); stroke-width: 1px; stroke-dasharray: 3 3; pointer-events: none; }
.chart-marker-dot { fill: #ffffff; stroke: #181818; stroke-width: 2px; pointer-events: none; filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.7)); }
.chart-marker-dot.dot-2 { fill: rgba(255, 255, 255, 0.65); }
.chart-line-tooltip {
  position: absolute;
  top: 10px;
  background: rgba(18, 18, 18, 0.78);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  border: none !important;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #ffffff;
  pointer-events: none;
  z-index: 20;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
  transform: translateX(-50%);
  line-height: 1.5;
  white-space: nowrap;
}
.chart-x-axis {
  position: relative;
  width: 100%;
  height: 24px;
  font-size: 11px;
  color: var(--muted);
  user-select: none;
  margin-top: 6px;
}
.chart-x-label {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  white-space: nowrap;
}

.overview-upstream-card { background: var(--surface) !important; }
`;
