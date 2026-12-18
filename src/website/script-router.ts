// Client-side router and mobile navigation drawer controller for public website.
export const WEBSITE_SCRIPT_ROUTER = `
function initMobileMenu() {
  const toggleBtn = el("mobile-menu-toggle");
  const drawer = el("mobile-menu-drawer");
  if (!toggleBtn || !drawer) return;

  const closeDrawer = () => {
    toggleBtn.classList.remove("is-open");
    drawer.classList.remove("is-open");
    toggleBtn.setAttribute("aria-expanded", "false");
    drawer.setAttribute("aria-hidden", "true");
  };

  const toggleDrawer = (e) => {
    e.stopPropagation();
    const isOpen = drawer.classList.contains("is-open");
    if (isOpen) {
      closeDrawer();
    } else {
      toggleBtn.classList.add("is-open");
      drawer.classList.add("is-open");
      toggleBtn.setAttribute("aria-expanded", "true");
      drawer.setAttribute("aria-hidden", "false");
    }
  };

  toggleBtn.addEventListener("click", toggleDrawer);

  drawer.querySelectorAll(".mobile-menu-link").forEach((link) => {
    link.addEventListener("click", () => {
      closeDrawer();
    });
  });

  drawer.querySelectorAll(".mobile-theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-theme-value") || btn.getAttribute("data-theme");
      if (val) applyTheme(val);
    });
  });

  document.addEventListener("click", (e) => {
    if (!drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
      closeDrawer();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 820) {
      closeDrawer();
    }
  });
}

function getSiteBasePath() {
  const p = (typeof window !== "undefined" && window.location && window.location.pathname) || "/";
  const lower = p.toLowerCase();
  if (lower === "/opencode2api" || lower.startsWith("/opencode2api/")) {
    return p.slice(0, "/OpenCode2API".length);
  }
  return "";
}

function withBasePath(routePath) {
  const base = getSiteBasePath();
  const norm = routePath && routePath.startsWith("/") ? routePath : "/" + (routePath || "");
  if (!base) return norm;
  return norm === "/" ? base + "/" : base + norm;
}

function parseLocationPath(pathname, hash) {
  const rawFull = (pathname || "/").split("?")[0].split("#")[0];
  const lowerFull = rawFull.toLowerCase();
  const raw = lowerFull === "/opencode2api"
    ? "/"
    : (lowerFull.startsWith("/opencode2api/") ? rawFull.slice("/opencode2api".length) : rawFull);
  const clean = raw.endsWith("/") && raw.length > 1 ? raw.slice(0, -1) : raw;
  const pathWithoutExt = clean.endsWith(".html") ? clean.slice(0, -5) : clean;
  if (pathWithoutExt === "/download") return { route: "download", docId: "overview" };
  if (pathWithoutExt === "/deploy") return { route: "deploy", docId: "overview" };
  if (pathWithoutExt.startsWith("/docs")) {
    const sub = pathWithoutExt.slice(5).replace(/^\\/+/, "");
    const cleanSub = sub.endsWith(".html") ? sub.slice(0, -5) : sub;
    return { route: "docs", docId: cleanSub || "overview" };
  }
  if (hash) {
    const h = hash.replace(/^#/, "").replace(/^\\/+/, "");
    const parts = h.split("/");
    const first = parts[0] ? parts[0].replace(/\\.html$/, "") : "";
    if (first === "download" || first === "deploy" || first === "docs") {
      const sub = parts[1] ? parts[1].replace(/\\.html$/, "") : "";
      return { route: first, docId: sub || "overview" };
    }
  }
  return { route: "landing", docId: "overview" };
}

function initRouter() {
  const navigate = (pathOrHash, updateHistory = true) => {
    const loc = parseLocationPath(pathOrHash || window.location.pathname, window.location.hash);
    siteState.route = loc.route;
    if (loc.route === "docs" && loc.docId) {
      siteState.docId = loc.docId;
    }

    document.body.classList.toggle("is-docs-route", loc.route === "docs");
    if (loc.route !== "docs") {
      ["docs-sidebar-toggle", "docs-sidebar", "docs-sidebar-backdrop"].forEach((id) => {
        const item = el(id);
        if (item) item.classList.remove("is-open");
      });
    }

    ["landing", "download", "deploy", "docs"].forEach((v) => {
      const viewEl = el(v + "-view");
      if (viewEl) viewEl.classList.toggle("hidden", v !== loc.route);
    });

    document.querySelectorAll(".site-nav .nav-link").forEach((link) => {
      const route = link.getAttribute("data-route");
      link.classList.toggle("active", route === loc.route);
    });

    document.querySelectorAll(".mobile-menu-link").forEach((link) => {
      const navTarget = link.getAttribute("data-navigate") || "";
      const route = navTarget.replace(/^\\/+/, "") || "landing";
      link.classList.toggle("active", route === loc.route);
    });

    const routeTitles = {
      landing: "OpenCode2API — Universal OpenCode AI Gateway",
      download: "Download — OpenCode2API",
      deploy: "Deploy to Cloudflare — OpenCode2API",
      docs: "Documentation — OpenCode2API",
    };
    if (loc.route !== "docs") {
      document.title = routeTitles[loc.route] || routeTitles.landing;
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute("content", "OpenCode2API - Universal OpenAI, Responses and Anthropic compatible API router for OpenCode Zen and Go models.");
      }
    }

    if (loc.route === "docs") {
      renderDocsContent(siteState.docId);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => { window.dispatchEvent(new Event("resize")); }, 60);

    if (updateHistory) {
      const targetUrl = loc.route === "landing"
        ? "/"
        : (loc.route === "docs" ? (loc.docId && loc.docId !== "overview" ? "/docs/" + loc.docId : "/docs") : "/" + loc.route);
      const targetWithBase = withBasePath(targetUrl);
      if (window.location.pathname !== targetWithBase) {
        window.history.pushState(null, "", targetWithBase);
      }
    }
  };

  window.addEventListener("popstate", () => {
    navigate(window.location.pathname, false);
  });

  document.querySelectorAll("[data-navigate]").forEach((node) => {
    const navTarget = node.getAttribute("data-navigate");
    if (navTarget && node.tagName === "A" && getSiteBasePath()) {
      node.setAttribute("href", withBasePath(navTarget));
    }
    node.addEventListener("click", (e) => {
      e.preventDefault();
      const target = node.getAttribute("data-navigate") || "/";
      navigate(target, true);
    });
  });

  initMobileMenu();
  navigate(window.location.pathname, false);
}
`;
