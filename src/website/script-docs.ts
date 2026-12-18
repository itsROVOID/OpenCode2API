// Documentation view controller: category navigation, real-time search filtering, and code block copy handlers.
export const WEBSITE_SCRIPT_DOCS = `
function renderDocsSidebar() {
  const nav = el("docs-nav");
  if (!nav || !window.DOCS_SECTIONS) return;

  let html = "";
  window.DOCS_SECTIONS.forEach((group) => {
    html += '<div class="docs-nav-category">' + escapeHtml(group.category) + '</div>';
    group.items.forEach((item) => {
      const activeClass = item.id === siteState.docId ? " active" : "";
      html += (
        '<button class="docs-nav-item' + activeClass + '" data-doc-id="' + escapeHtml(item.id) + '">' +
        '<span>' + escapeHtml(item.title) + '</span>' +
        '</button>'
      );
    });
  });

  nav.innerHTML = html;

  nav.querySelectorAll(".docs-nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-doc-id");
      if (id) {
        siteState.docId = id;
        const targetPath = withBasePath(id === "overview" ? "/docs" : "/docs/" + id);
        if (window.location.pathname !== targetPath) {
          window.history.pushState(null, "", targetPath);
        }
        renderDocsContent(id);
        closeDocsMobileSidebar();
      }
    });
  });
}

function renderDocsContent(docId) {
  const main = el("docs-article");
  if (!main || !window.DOCS_MAP) return;

  if (siteState.route === "docs") {
    const meta = (window.DOCS_METADATA || []).find((m) => m.id === docId);
    const docTitle = meta ? meta.title : "Documentation";
    document.title = docTitle + " — OpenCode2API Documentation";
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && meta) {
      descMeta.setAttribute("content", meta.title + " technical documentation and reference for OpenCode2API.");
    }
  }

  const content = window.DOCS_MAP[docId] || window.DOCS_MAP["overview"] || "";
  main.innerHTML = content;

  const nav = el("docs-nav");
  if (nav) {
    nav.querySelectorAll(".docs-nav-item").forEach((btn) => {
      const id = btn.getAttribute("data-doc-id");
      btn.classList.toggle("active", id === docId);
    });
  }

  main.querySelectorAll(".docs-code-copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const block = btn.closest(".docs-code-block");
      const code = block ? block.querySelector("code")?.textContent || "" : "";
      if (code) {
        copyToClipboard(code.trim(), "Code snippet");
        const originalHtml = btn.innerHTML;
        btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        setTimeout(() => { btn.innerHTML = originalHtml; }, 1500);
      }
    });
  });
}

function initDocsSearch() {
  const searchInput = el("docs-search");
  if (!searchInput || !window.DOCS_METADATA) return;

  const kbd = el("docs-search-shortcut");
  if (kbd) {
    const isMac = typeof navigator !== "undefined" && /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent || "");
    kbd.textContent = isMac ? "⌘K" : "Ctrl K";
  }

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      const input = el("docs-search");
      if (input && siteState.route === "docs") {
        e.preventDefault();
        input.focus();
        input.select();
      }
    }
  });

  searchInput.addEventListener("input", (e) => {
    const q = e.target.value.toLowerCase().trim();
    const nav = el("docs-nav");
    if (!nav) return;

    if (!q) {
      renderDocsSidebar();
      return;
    }

    const filtered = window.DOCS_METADATA.filter((m) => {
      if (m.title.toLowerCase().includes(q)) return true;
      if (m.keywords.some((k) => k.toLowerCase().includes(q))) return true;
      return false;
    });

    let html = '<div class="docs-nav-category">Search Results (' + filtered.length + ')</div>';
    filtered.forEach((item) => {
      const activeClass = item.id === siteState.docId ? " active" : "";
      html += (
        '<button class="docs-nav-item' + activeClass + '" data-doc-id="' + escapeHtml(item.id) + '">' +
        '<span>' + escapeHtml(item.title) + '</span>' +
        '</button>'
      );
    });

    nav.innerHTML = html;

    nav.querySelectorAll(".docs-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-doc-id");
        if (id) {
          siteState.docId = id;
          const targetPath = withBasePath(id === "overview" ? "/docs" : "/docs/" + id);
          if (window.location.pathname !== targetPath) {
            window.history.pushState(null, "", targetPath);
          }
          renderDocsContent(id);
          closeDocsMobileSidebar();
        }
      });
    });
  });
}

function closeDocsMobileSidebar() {
  const toggleBtn = el("docs-sidebar-toggle");
  const sidebar = el("docs-sidebar");
  const backdrop = el("docs-sidebar-backdrop");
  if (toggleBtn) {
    toggleBtn.classList.remove("is-open");
    toggleBtn.setAttribute("aria-expanded", "false");
  }
  if (sidebar) sidebar.classList.remove("is-open");
  if (backdrop) backdrop.classList.remove("is-open");
}

function initDocsSidebarMobile() {
  const toggleBtn = el("docs-sidebar-toggle");
  const sidebar = el("docs-sidebar");
  const backdrop = el("docs-sidebar-backdrop");
  if (!toggleBtn || !sidebar) return;

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = sidebar.classList.contains("is-open");
    if (isOpen) {
      closeDocsMobileSidebar();
    } else {
      toggleBtn.classList.add("is-open");
      sidebar.classList.add("is-open");
      if (backdrop) backdrop.classList.add("is-open");
      toggleBtn.setAttribute("aria-expanded", "true");
    }
  });

  if (backdrop) {
    backdrop.addEventListener("click", closeDocsMobileSidebar);
  }

  document.addEventListener("click", (e) => {
    if (sidebar.classList.contains("is-open") && !sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
      closeDocsMobileSidebar();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 820) closeDocsMobileSidebar();
  });
}

function initDocsView() {
  renderDocsSidebar();
  initDocsSearch();
  initDocsSidebarMobile();
  renderDocsContent(siteState.docId || "overview");
}
`;
