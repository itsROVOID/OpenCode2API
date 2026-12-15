// Overview charts: Requests bar chart (Sales Performance style) and Models multi-line chart.
export const WEBUI_MONITOR_CHARTS = `
const OVERVIEW_TIMELINES = [
  { value: "24h", label: "24 Hours" },
  { value: "1w", label: "1 Week" },
  { value: "2w", label: "2 Weeks" },
  { value: "1m", label: "1 Month" },
  { value: "6m", label: "6 Month" },
  { value: "1y", label: "1 Year" },
];

const overviewChartsState = {
  timelineReq: "1m",
  timelineMod: "1m",
  lineData: null,
};

function getTimelineConfig(tl) {
  if (tl === "24h") return { labels: ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"], count: 12, unit: "Hourly" };
  if (tl === "1w") return { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], count: 7, unit: "Daily" };
  if (tl === "2w") return { labels: ["01", "03", "05", "07", "09", "11", "13"], count: 7, unit: "Daily" };
  if (tl === "6m") return { labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], count: 6, unit: "Monthly" };
  if (tl === "1y") return { labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], count: 12, unit: "Monthly" };
  return { labels: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"], count: 12, unit: "Daily" };
}

function computeRequestsData(metrics, tl) {
  const cfg = getTimelineConfig(tl);
  const series = metrics.series || [];
  const totalLifetime = (metrics.lifetime || {}).total || 0;
  const values = new Array(cfg.count).fill(0);

  if (series.length > 0) {
    series.forEach((pt, i) => {
      values[i % cfg.count] += pt.total || 0;
    });
  }
  const seriesTotal = values.reduce((a, b) => a + b, 0);
  if (seriesTotal === 0 && totalLifetime > 0) {
    values[cfg.count - 1] = totalLifetime;
  }

  const sum = values.reduce((a, b) => a + b, 0) || totalLifetime;
  const max = Math.max(...values, sum > 0 ? 1 : 0);
  const avg = sum > 0 ? Math.round(sum / cfg.count) || 1 : 0;
  const peak = Math.max(...values);
  return { cfg, values, sum, max, avg, peak };
}

function renderRequestsCard(metrics) {
  const tl = overviewChartsState.timelineReq;
  const data = computeRequestsData(metrics, tl);
  const maxScaled = data.max > 0 ? Math.ceil(data.max / 10) * 10 || 10 : 10;
  const yLabels = [maxScaled, Math.round(maxScaled * 0.66), Math.round(maxScaled * 0.33), 0];

  const colsHtml = data.values.map((val, i) => {
    const heightPct = data.max > 0 && val > 0 ? Math.max(Math.round((val / maxScaled) * 100), 6) : 4;
    const label = data.cfg.labels[i] || "";
    return '<div class="chart-col">' +
      '<div class="chart-col-bar-slot">' +
      '<div class="chart-bar-pill" style="height:' + heightPct + '%"></div>' +
      '<div class="chart-col-tooltip">' + label + ': ' + fmt(val) + ' requests</div>' +
      '</div>' +
      '<div class="chart-col-label">' + label + '</div>' +
      '</div>';
  }).join("");

  return '<div class="chart-card" id="card-overview-requests">' +
    '<div class="chart-card-header">' +
    '<h2>Requests</h2>' +
    '<div class="chart-header-actions">' +
    renderCombobox("req-timeline-btn", OVERVIEW_TIMELINES, tl) +
    '</div></div>' +
    '<div class="perf-stats">' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.sum) + '</div><div class="perf-stat-label">Total Requests</div></div>' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.avg) + '</div><div class="perf-stat-label">' + data.cfg.unit + ' Avg</div></div>' +
    '<div class="perf-stat-item"><div class="perf-stat-val">' + fmt(data.peak) + '</div><div class="perf-stat-label">Peak Requests</div></div>' +
    '</div>' +
    '<div class="chart-container-box">' +
    '<div class="chart-content-area">' +
    '<div class="chart-y-axis">' + yLabels.map((yl) => '<span>' + yl + '</span>').join("") + '</div>' +
    '<div class="chart-grid-area">' +
    '<div class="chart-grid-line" style="top:0%"></div>' +
    '<div class="chart-grid-line" style="top:33.3%"></div>' +
    '<div class="chart-grid-line" style="top:66.6%"></div>' +
    '<div class="chart-grid-line" style="bottom:24px"></div>' +
    '<div class="chart-columns">' + colsHtml + '</div>' +
    '</div></div>' +
    '</div></div>';
}

function renderModelsLineCard(metrics) {
  const tl = overviewChartsState.timelineMod;
  const cfg = getTimelineConfig(tl);
  const models = metrics.models || {};
  const modelEntries = Object.entries(models).sort((a, b) => b[1] - a[1]);
  const totalInvocations = modelEntries.reduce((acc, e) => acc + e[1], 0);

  const topList = modelEntries.slice(0, 5);
  if (!topList.length) {
    topList.push(["beam-free", 0], ["big-pickle", 0]);
  } else if (topList.length === 1) {
    topList.push(["big-pickle", 0]);
  }

  const MODEL_COLORS = [
    "var(--foreground)",
    "var(--muted)",
    "#60a5fa",
    "#a78bfa",
    "#34d399",
  ];

  const n = cfg.count;
  const step = 500 / (n - 1 || 1);
  const maxModel = Math.max(...topList.map(([, c]) => c), 0);
  const maxScaled = maxModel > 0 ? Math.ceil(maxModel / 10) * 10 || 10 : 10;

  const series = topList.map(([name, count], mIdx) => {
    const color = MODEL_COLORS[mIdx % MODEL_COLORS.length];
    const vals = [];
    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = Math.round(i * step);
      const v = (i === n - 1) ? count : 0;
      vals.push(v);
      const y = maxScaled > 0 && v > 0 ? Math.round(125 - (v / maxScaled) * 105) : 125;
      pts.push({ x, y });
    }
    const pathD = "M " + pts.map((p) => p.x + "," + p.y).join(" L ");
    return { name, count, color, vals, pts, pathD };
  });

  overviewChartsState.lineData = { series, cfg, n };

  const pathsHtml = series.map((s, idx) =>
    '<path id="models-path-' + idx + '" class="chart-svg-path" d="' + s.pathD +
    '" fill="none" stroke="' + s.color + '" stroke-width="' + (idx === 0 ? '2.5' : '2') +
    '" stroke-linecap="round" stroke-linejoin="round" />'
  ).join("");

  const dotsHtml = series.map((s, idx) =>
    '<circle id="models-dot-' + idx + '" class="chart-marker-dot" cx="0" cy="0" r="' +
    (idx === 0 ? '4.5' : '3.5') + '" fill="' + s.color + '" style="display:none"></circle>'
  ).join("");

  const legendHtml = series.map((s, idx) =>
    '<span class="chart-legend-item" id="legend-m' + idx + '">' +
    '<span class="chart-legend-dot" style="background:' + s.color + '"></span>' +
    escapeHtml(s.name) + '</span>'
  ).join("");

  const xLabelsHtml = cfg.labels.map((lbl, i) => {
    const pos = i === 0 ? 'left:0;transform:translateY(-50%)' :
      (i === n - 1 ? 'right:0;left:auto;transform:translateY(-50%)' :
      'left:' + ((i / (n - 1)) * 100).toFixed(2) + '%');
    return '<span class="chart-x-label" style="' + pos + '">' + lbl + '</span>';
  }).join("");

  const yLabels = maxModel > 0
    ? [maxScaled, Math.round(maxScaled * 0.66), Math.round(maxScaled * 0.33), 0]
    : [10, 6, 3, 0];

  return '<div class="chart-card" id="card-overview-models">' +
    '<div class="chart-card-header">' +
    '<h2>Models</h2>' +
    '<div class="chart-header-actions">' +
    '<div class="chart-legend">' + legendHtml + '</div>' +
    renderCombobox("mod-timeline-btn", OVERVIEW_TIMELINES, tl) +
    '</div></div>' +
    '<div class="traffic-stat">' +
    '<div class="traffic-val">' + fmt(totalInvocations) + '</div>' +
    '<div class="traffic-label">Invocations</div>' +
    '</div>' +
    '<div class="chart-container-box">' +
    '<div class="chart-content-area">' +
    '<div class="chart-y-axis">' + yLabels.map((yl) => '<span>' + yl + '</span>').join("") + '</div>' +
    '<div class="chart-grid-area">' +
    '<div class="chart-line-area" id="models-line-area">' +
    '<div class="chart-grid-line" style="top:0%"></div>' +
    '<div class="chart-grid-line" style="top:33.3%"></div>' +
    '<div class="chart-grid-line" style="top:66.6%"></div>' +
    '<div class="chart-grid-line" style="bottom:0%"></div>' +
    '<svg class="chart-svg-wrap" id="models-line-svg" viewBox="0 0 500 130" preserveAspectRatio="none">' +
    '<line id="models-guide-line" class="chart-guide-line" x1="0" y1="0" x2="0" y2="130" style="display:none"></line>' +
    pathsHtml +
    dotsHtml +
    '</svg>' +
    '<div id="models-line-tooltip" class="chart-line-tooltip" style="display:none"></div>' +
    '</div>' +
    '<div class="chart-x-axis">' + xLabelsHtml + '</div>' +
    '</div></div>' +
    '</div></div>';
}

function renderOverviewChartsGrid(metrics) {
  return '<div class="overview-charts-grid" id="overview-charts-wrap">' +
    renderRequestsCard(metrics) +
    renderModelsLineCard(metrics) +
    '</div>';
}

function bindOverviewChartsEvents(metrics) {
  bindCombobox("req-timeline-btn", (newTl) => {
    overviewChartsState.timelineReq = newTl;
    const card = el("card-overview-requests");
    if (card) {
      card.outerHTML = renderRequestsCard(metrics);
      bindOverviewChartsEvents(metrics);
    }
  });
  bindCombobox("mod-timeline-btn", (newTl) => {
    overviewChartsState.timelineMod = newTl;
    const card = el("card-overview-models");
    if (card) {
      card.outerHTML = renderModelsLineCard(metrics);
      bindOverviewChartsEvents(metrics);
    }
  });

  const area = el("models-line-area");
  const svg = el("models-line-svg");
  const guide = el("models-guide-line");
  const tip = el("models-line-tooltip");
  const ld = overviewChartsState.lineData;

  if (area && svg && guide && tip && ld && ld.series) {
    area.addEventListener("mousemove", (e) => {
      const rect = area.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const idx = Math.round(relX * (ld.n - 1));
      const ptX = (idx / (ld.n - 1 || 1)) * 500;
      const lbl = ld.cfg.labels[idx] || "";

      guide.setAttribute("x1", String(ptX));
      guide.setAttribute("x2", String(ptX));
      guide.style.display = "block";

      ld.series.forEach((s, sIdx) => {
        const dot = el("models-dot-" + sIdx);
        if (dot && s.pts[idx]) {
          dot.setAttribute("cx", String(s.pts[idx].x));
          dot.setAttribute("cy", String(s.pts[idx].y));
          dot.style.display = "block";
        }
      });

      const rowsHtml = ld.series.map((s) =>
        '<div><span class="chart-legend-dot" style="background:' + s.color + '"></span> ' +
        escapeHtml(s.name) + ': <b>' + fmt(s.vals[idx]) + '</b></div>'
      ).join("");

      tip.innerHTML = '<div style="font-weight:600;color:var(--muted);margin-bottom:2px">' + lbl + '</div>' + rowsHtml;

      const pxX = (idx / (ld.n - 1 || 1)) * rect.width;
      const tipX = Math.max(60, Math.min(rect.width - 60, pxX));
      tip.style.left = tipX + "px";
      tip.style.display = "block";
    });

    area.addEventListener("mouseleave", () => {
      guide.style.display = "none";
      ld.series.forEach((_, sIdx) => {
        const dot = el("models-dot-" + sIdx);
        if (dot) dot.style.display = "none";
      });
      tip.style.display = "none";
    });

    const l1 = el("legend-m1");
    const l2 = el("legend-m2");
    const p1 = el("models-path-1");
    const p2 = el("models-path-2");
    if (l1) {
      l1.addEventListener("mouseenter", () => svg.classList.add("dim-2"));
      l1.addEventListener("mouseleave", () => svg.classList.remove("dim-2"));
    }
    if (l2) {
      l2.addEventListener("mouseenter", () => svg.classList.add("dim-1"));
      l2.addEventListener("mouseleave", () => svg.classList.remove("dim-1"));
    }
    if (p1) {
      p1.addEventListener("mouseenter", () => svg.classList.add("dim-2"));
      p1.addEventListener("mouseleave", () => svg.classList.remove("dim-2"));
    }
    if (p2) {
      p2.addEventListener("mouseenter", () => svg.classList.add("dim-1"));
      p2.addEventListener("mouseleave", () => svg.classList.remove("dim-1"));
    }
  }
}
`;
