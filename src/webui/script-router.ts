// Client-side router for the control WebUI: path-based SPA navigation, nav rendering and history synchronization.
export const WEBUI_ROUTER = `
const ROUTE_PAGES = new Set([
  "dashboard",
  "overview",
  "models",
  "keys",
  "quota",
  "playground",
  "config",
  "logs",
  "account",
]);

const PAGE_ICONS = {
  dashboard: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
  overview: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>',
  models: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
  keys: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>',
  quota: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"></path><path d="m4.93 4.93 2.83 2.83"></path><path d="M2 12h4"></path><path d="m4.93 19.07 2.83-2.83"></path><path d="M12 22v-4"></path><path d="m19.07 19.07-2.83-2.83"></path><path d="M22 12h-4"></path><path d="m19.07 4.93-2.83 2.83"></path></svg>',
  playground: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
  config: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>',
  account: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
  logs: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>',
  docs: '<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
};

// Documentation link: prefer the custom domain, fall back to the GitHub Pages
// mirror when the custom domain is unreachable. Resolved once at boot.
const DOCS_PRIMARY = "https://opencode2api.rovoid.tech/docs";
const DOCS_FALLBACK = "https://itsrovoid.github.io/OpenCode2API/docs";

let docsHref = DOCS_PRIMARY;

async function resolveDocsHref() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(DOCS_PRIMARY, {
      method: "HEAD",
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);
    docsHref = response.ok ? DOCS_PRIMARY : DOCS_FALLBACK;
  } catch {
    docsHref = DOCS_FALLBACK;
  }
}

const PAGES = [
  { group: "Monitor", id: "dashboard", label: "Dashboard" },
  { group: "Monitor", id: "models", label: "Models" },
  { group: "Monitor", id: "keys", label: "API Keys" },
  { group: "Monitor", id: "quota", label: "Quota" },
  { group: "Tools", id: "playground", label: "Playground" },
  { group: "Settings", id: "config", label: "Configuration" },
  { group: "Settings", id: "logs", label: "Logs" },
  { group: "Help", id: "docs", label: "Documentation", external: true },
];

function getRouterContext() {
  const hash = (location.hash || "").replace(/^#\\/?/, "").trim();
  const rawPath = location.pathname || "/";
  const path = rawPath.replace(/\\/index\\.html$/, "");
  const segments = path.split("/").filter(Boolean);

  let page = "";
  let subId = "";
  let base = "";

  let routeIdx = -1;
  for (let i = 0; i < segments.length; i++) {
    if (ROUTE_PAGES.has(segments[i])) {
      routeIdx = i;
      break;
    }
  }

  if (routeIdx !== -1) {
    page = segments[routeIdx] === "overview" ? "dashboard" : segments[routeIdx];
    if (segments.length > routeIdx + 1) {
      subId = segments.slice(routeIdx + 1).join("/");
    }
    if (routeIdx > 0) {
      base = "/" + segments.slice(0, routeIdx).join("/");
    }
  } else if (segments.length > 0) {
    base = "/" + segments.join("/");
  }

  if (!base && typeof state !== "undefined" && state && state.base) {
    base = state.base;
  }

  if (!page && hash) {
    const hashSegments = hash.split("/").filter(Boolean);
    if (ROUTE_PAGES.has(hashSegments[0])) {
      page = hashSegments[0] === "overview" ? "dashboard" : hashSegments[0];
      if (hashSegments.length > 1) subId = hashSegments.slice(1).join("/");
    }
  }

  return { page: page || "dashboard", subId: subId || "", base: base || "" };
}

function pagePath(pageId, subId) {
  const target = (!pageId || pageId === "overview") ? "dashboard" : pageId;
  const base = (typeof state !== "undefined" && state && state.base) ? state.base : getRouterContext().base;
  const prefix = base ? base : "";
  return subId ? (prefix + "/" + target + "/" + encodeURIComponent(subId)) : (prefix + "/" + target);
}

function pageHref(pageId) {
  return pagePath(pageId);
}

function pageUrl(page) {
  if (page.external) {
    return page.id === "docs" ? docsHref : (page.href || "");
  }
  return pageHref(page.id);
}

function navigateTo(pageId, replace, subId) {
  const target = (!pageId || pageId === "overview") ? "dashboard" : pageId;
  const targetPath = pagePath(target, subId);
  if (replace) {
    history.replaceState({ page: target, subId: subId || "" }, "", targetPath);
  } else if (location.pathname !== targetPath || location.hash) {
    history.pushState({ page: target, subId: subId || "" }, "", targetPath);
  }
  return render();
}

function renderNav() {
  const brand = el("brand");
  if (state.page === "playground") {
    document.body.classList.add("chat-mode");
    if (brand) brand.textContent = "Playground";
    if (typeof renderChatSidebar === "function") {
      renderChatSidebar();
      return;
    }
  } else {
    document.body.classList.remove("chat-mode");
    if (brand) brand.textContent = "OpenCode2API";
  }
  const groups = [];
  for (const page of PAGES) {
    let group = groups.find((entry) => entry.name === page.group);
    if (!group) {
      group = { name: page.group, items: [] };
      groups.push(group);
    }
    group.items.push(page);
  }
  const nav = el("nav");
  if (!nav) return;
  nav.innerHTML = groups.map((group) => (
    '<div class="nav-group"><h3>' + group.name + '</h3>' +
    group.items.map((page) => (
      page.external
        ? '<a class="nav-item external-nav-item" href="' + pageUrl(page) + '" target="_blank" rel="noopener noreferrer">' +
          (PAGE_ICONS[page.id] || "") +
          '<span>' + page.label + '</span>' +
          '<svg class="nav-external-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></a>'
        : '<a class="nav-item" href="' + pageHref(page.id) + '" data-page="' + page.id + '">' +
          (PAGE_ICONS[page.id] || "") +
          '<span>' + page.label + '</span></a>'
    )).join("") +
    '</div>'
  )).join("");
  for (const node of document.querySelectorAll(".nav-item")) {
    node.addEventListener("click", (e) => {
      if (node.getAttribute("target") === "_blank" || !node.dataset.page) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      toggleDrawer(false);
      navigateTo(node.dataset.page);
    });
  }
}

function markActive() {
  if (state.page === "playground") {
    document.body.classList.add("chat-mode");
    if (typeof renderChatSidebar === "function") renderChatSidebar();
    return;
  }
  document.body.classList.remove("chat-mode");
  for (const node of document.querySelectorAll(".nav-item")) {
    node.classList.toggle("active", node.dataset.page === state.page);
  }
}

function setupRouting() {
  window.addEventListener("popstate", () => {
    void render();
  });
  window.addEventListener("hashchange", () => {
    void render();
  });
  const brand = el("brand");
  if (brand) {
    brand.style.cursor = "pointer";
    brand.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("dashboard");
    });
  }
  const mobileBrand = document.querySelector(".mobile-brand");
  if (mobileBrand) {
    mobileBrand.style.cursor = "pointer";
    mobileBrand.addEventListener("click", () => {
      toggleDrawer(false);
      navigateTo("dashboard");
    });
  }
}

// Resolve the documentation URL once (custom domain with GitHub Pages fallback)
// and re-render the sidebar so the link reflects the reachable target.
resolveDocsHref().then(() => {
  if (typeof renderNav === "function") renderNav();
});
`;
