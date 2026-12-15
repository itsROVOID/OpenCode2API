// Skeleton Loading layout generators for instantaneous visual feedback on WebUI navigation.
export const WEBUI_SKELETON = `
function renderSkeletonHtml(page) {
  const target = (!page || page === "overview") ? "dashboard" : page;
  switch (target) {
    case "dashboard":
      return '<div class="skeleton-dashboard">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn sm"></div>' +
        '</div>' +
        '<div class="skeleton-stats-grid">' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div><div class="skeleton-line w-35"></div></div>' +
        '</div>' +
        '<div class="skeleton-card skeleton-chart-card">' +
        '<div class="skeleton-line w-35"></div>' +
        '<div class="skeleton-chart-bars">' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:45%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:70%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:95%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:60%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:80%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:50%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:85%"></div>' +
        '<div class="skeleton-box skeleton-chart-bar" style="height:65%"></div>' +
        '</div></div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:16px"></div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-header skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "models":
      return '<div class="skeleton-models">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px"><div class="skeleton-btn sm"></div><div class="skeleton-btn sm"></div></div>' +
        '</div>' +
        '<div class="skeleton-toolbar">' +
        '<div class="skeleton-search-bar skeleton-shimmer"></div>' +
        '<div class="skeleton-pill"></div>' +
        '<div class="skeleton-pill"></div>' +
        '<div class="skeleton-pill"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-header skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "keys":
      return '<div class="skeleton-keys">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
        '<div class="skeleton-line w-35" style="margin:0"></div>' +
        '<div class="skeleton-btn sm"></div>' +
        '</div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "quota":
      return '<div class="skeleton-quota">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '</div>' +
        '<div class="skeleton-stats-grid">' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div></div>' +
        '<div class="skeleton-stat-card"><div class="skeleton-line w-50"></div><div class="skeleton-line h-title w-80"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-35" style="margin-bottom:16px"></div>' +
        '<div class="skeleton-line h-title w-100" style="margin-bottom:12px"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div></div>';

    case "playground":
      return '<div class="skeleton-chat">' +
        '<div class="skeleton-chat-row">' +
        '<div class="skeleton-avatar"></div>' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-50"></div>' +
        '</div></div>' +
        '<div class="skeleton-chat-row user">' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div></div>' +
        '<div class="skeleton-chat-row">' +
        '<div class="skeleton-avatar"></div>' +
        '<div class="skeleton-chat-bubble">' +
        '<div class="skeleton-line w-100"></div>' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-35"></div>' +
        '</div></div>' +
        '</div>';

    case "config":
      return '<div class="skeleton-config">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div class="skeleton-btn"></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:18px"></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-line w-20" style="margin-bottom:18px"></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-35"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '</div></div>';

    case "logs":
      return '<div class="skeleton-logs">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px"><div class="skeleton-btn sm"></div><div class="skeleton-btn sm"></div></div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div class="skeleton-toolbar"><div class="skeleton-search-bar skeleton-shimmer"></div></div>' +
        '<div class="skeleton-table">' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '<div class="skeleton-table-row skeleton-shimmer"></div>' +
        '</div></div></div>';

    case "account":
      return '<div class="skeleton-account">' +
        '<div class="skeleton-header">' +
        '<div class="skeleton-header-left">' +
        '<div class="skeleton-line h-title w-35"></div>' +
        '<div class="skeleton-line h-sub w-50"></div>' +
        '</div>' +
        '</div>' +
        '<div class="skeleton-card">' +
        '<div style="display:flex;gap:16px;align-items:center;margin-bottom:20px">' +
        '<div class="skeleton-avatar"></div>' +
        '<div style="flex:1"><div class="skeleton-line w-35"></div><div class="skeleton-line w-20"></div></div>' +
        '</div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-20"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-field"><div class="skeleton-line w-20"></div><div class="skeleton-input skeleton-shimmer"></div></div>' +
        '<div class="skeleton-btn" style="margin-top:12px"></div>' +
        '</div></div>';

    default:
      return '<div class="skeleton-card">' +
        '<div class="skeleton-line h-title w-35" style="margin-bottom:14px"></div>' +
        '<div class="skeleton-line w-80"></div>' +
        '<div class="skeleton-line w-65"></div>' +
        '</div>';
  }
}

function showSkeletonLoading(page) {
  const content = (typeof el === "function") ? el("content") : document.getElementById("content");
  if (content && typeof renderSkeletonHtml === "function") {
    content.innerHTML = renderSkeletonHtml(page);
  }
}
`;
