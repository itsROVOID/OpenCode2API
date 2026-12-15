import { WEBUI_MONITOR_CHARTS } from "./script-monitor-charts.js";

// The monitor pages of the control WebUI: overview and quota.
const WEBUI_MONITOR_VIEW = `
async function loadOverview() {
  const data = await api("/api/monitor");
  state.monitor = data;
  const metrics = data.metrics || {};
  const lifetime = metrics.lifetime || {};
  const window = metrics.last_hour || {};
  const upstream = metrics.upstream || {};
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Dashboard</h1>' +
    '<p>Live traffic, token usage and upstream health</p></div></div>' +
    '<div class="grid-stats-row">' +
    stat("Total requests", fmt(lifetime.total), fmt(lifetime.errors) + " errors") +
    stat("Success rate", pct(lifetime.success_rate || 0), window.total ? fmt(window.total) + " last hour" : "lifetime") +
    stat("Active requests", fmt(metrics.active_requests), fmt(metrics.active_streams) + " streaming") +
    stat("Uptime", formatUptime(metrics.uptime_seconds), "since start") +
    '</div>' +
    renderOverviewChartsGrid(metrics) +
    '<div class="list-head"><div class="list-title"><h2>Recent upstream requests</h2><span class="count-badge">' + fmt((upstream.requests || []).length) + '</span></div></div>' +
    '<div class="table-card overview-upstream-card">' + upstreamTable(upstream.requests || []) + '</div>'
  );
  bindOverviewChartsEvents(metrics);
}

const loadDashboard = loadOverview;

function usageLifetime(usage, field) {
  const lifetime = usage.lifetime || {};
  const tokens = lifetime.tokens || {};
  return tokens[field] || 0;
}

function formatUptime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  if (total >= 31536000) return Math.floor(total / 31536000) + "y " + Math.floor((total % 31536000) / 2592000) + "mo";
  if (total >= 2592000) return Math.floor(total / 2592000) + "mo " + Math.floor((total % 2592000) / 86400) + "d";
  if (total >= 604800) return Math.floor(total / 604800) + "w " + Math.floor((total % 604800) / 86400) + "d";
  if (total >= 86400) return Math.floor(total / 86400) + "d " + Math.floor((total % 86400) / 3600) + "h";
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return hours + "h " + minutes + "m";
  return minutes + "m " + (total % 60) + "s";
}

function statusBadge(status) {
  const s = Number(status) || 0;
  if (s >= 200 && s < 300) return '<span class="badge ok">' + s + '</span>';
  if (s >= 300 && s < 400) return '<span class="badge">' + s + '</span>';
  if (s >= 400 && s < 500) return '<span class="badge warn">' + s + '</span>';
  return '<span class="badge bad">' + (s || "err") + '</span>';
}

function outcomeBadge(outcome) {
  const o = String(outcome || "—").toLowerCase();
  if (o === "success") return '<span class="badge ok">success</span>';
  if (o.includes("quota") || o.includes("rate") || o === "rejected") return '<span class="badge warn">' + escapeHtml(outcome) + '</span>';
  if (o.includes("error") || o.includes("fail")) return '<span class="badge bad">' + escapeHtml(outcome) + '</span>';
  return '<span class="badge">' + escapeHtml(outcome || "—") + '</span>';
}

function upstreamTable(requests) {
  if (!requests.length) {
    return renderEmptyState("No upstream requests yet",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th>Time</th><th>Model</th><th>Tier</th>' +
    '<th>Status</th><th>Duration</th><th style="text-align:right">Outcome</th></tr></thead><tbody>' +
    requests.slice().reverse().slice(0, 50).map((entry) =>
      '<tr><td class="cell-muted">' + escapeHtml(new Date(entry.time).toLocaleTimeString()) +
      '</td><td class="cell-primary">' + escapeHtml(entry.model) +
      '</td><td' + (entry.tier ? "" : ' class="cell-muted"') + '>' + escapeHtml(entry.tier || "—") +
      '</td><td>' + statusBadge(entry.status) +
      '</td><td>' + fmt(entry.duration_ms) + " ms" +
      '</td><td style="text-align:right">' + outcomeBadge(entry.outcome) + '</td></tr>'
    ).join("") + '</tbody></table></div>';
}

async function loadQuota() {
  const data = await api("/api/model-quotas");
  const accounts = data.accounts || [];
  el("content").innerHTML = (
    '<div class="page-head"><div><h1>Quota</h1>' +
    '<p>' + escapeHtml(data.note || "") + '</p></div></div>' +
    '<div class="list-head"><div class="list-title"><h2>Accounts</h2><span class="count-badge">' + fmt(accounts.length) + '</span></div></div>' +
    '<div class="table-card">' + quotaTable(accounts) + '</div>'
  );
}

function quotaTable(accounts) {
  if (!accounts.length) {
    return renderEmptyState("No Go keys configured",
      '<svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>'
    );
  }
  return '<div class="table-container"><table><thead><tr><th style="width:30%">Account</th><th>Status</th><th>Window</th>' +
    '<th style="text-align:right">Used</th></tr></thead><tbody>' +
    accounts.map((entry) => {
      const windows = entry.windows || {};
      const winNames = Object.keys(windows);
      if (!winNames.length) {
        return '<tr><td class="cell-primary">' + escapeHtml(entry.name || entry.id) +
          '</td><td><span class="badge ok">' + escapeHtml(entry.status || "active") + '</span></td><td class="cell-muted">—</td><td style="text-align:right" class="cell-muted">—</td></tr>';
      }
      const winListHtml = '<div class="quota-stacked-col">' +
        winNames.map((name) => '<div class="quota-win-row cell-muted">' + escapeHtml(name) + '</div>').join("") +
        '</div>';
      const progListHtml = '<div class="quota-stacked-col">' +
        winNames.map((name) => {
          const win = windows[name] || {};
          const usedP = win.used_percent || 0;
          const pctNum = Math.min(100, Math.max(0, Math.round(usedP * 100)));
          const isCrit = usedP >= 0.8;
          return '<div class="quota-win-row"><div class="quota-progress-cell"><div class="quota-progress-track">' +
            '<div class="quota-progress-fill' + (isCrit ? ' critical' : '') + '" style="width:' + pctNum + '%"></div>' +
            '</div><span class="quota-progress-label">' + pct(usedP) + '</span></div></div>';
        }).join("") +
        '</div>';

      return '<tr><td class="cell-primary">' + escapeHtml(entry.name || entry.id) + '</td>' +
        '<td><span class="badge ok">' + escapeHtml(entry.status || "active") + '</span></td>' +
        '<td>' + winListHtml + '</td>' +
        '<td style="text-align:right">' + progListHtml + '</td></tr>';
    }).join("") + '</tbody></table></div>';
}
`;

export const WEBUI_MONITOR_PAGES = `${WEBUI_MONITOR_CHARTS}${WEBUI_MONITOR_VIEW}`;
