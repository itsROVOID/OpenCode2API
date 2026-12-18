import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { THEME_TOKENS } from "../src/webui/theme.js";
import { WEBUI_STYLES } from "../src/webui/styles.js";
import { WEBUI_HTML, WEBUI_SCRIPT, buildWebUIHTML } from "../src/webui/document.js";
import { WEBUI_UPDATE } from "../src/webui/script-update.js";

describe("WebUI HeroUI tokens & styles", () => {
  it("includes HeroUI v3 semantic theme variables", () => {
    assert.match(THEME_TOKENS, /--background:/);
    assert.match(THEME_TOKENS, /--foreground:/);
    assert.match(THEME_TOKENS, /--surface:/);
    assert.match(THEME_TOKENS, /--surface-secondary:/);
    assert.match(THEME_TOKENS, /--surface-tertiary:/);
    assert.match(THEME_TOKENS, /--accent:/);
    assert.match(THEME_TOKENS, /--accent-foreground:/);
    assert.match(THEME_TOKENS, /--muted:/);
    assert.match(THEME_TOKENS, /--default:/);
    assert.match(THEME_TOKENS, /--field-background:/);
    assert.match(THEME_TOKENS, /--danger:/);
    assert.match(THEME_TOKENS, /--warning:/);
    assert.match(THEME_TOKENS, /--success:/);
    assert.match(THEME_TOKENS, /--radius:/);
    assert.match(THEME_TOKENS, /--field-radius:/);
    assert.match(THEME_TOKENS, /--backdrop:/);
  });

  it("retains backwards-compatible aliases for legacy theme tokens", () => {
    assert.match(THEME_TOKENS, /--bg:/);
    assert.match(THEME_TOKENS, /--surface-2:/);
    assert.match(THEME_TOKENS, /--text-1:/);
    assert.match(THEME_TOKENS, /--text-2:/);
    assert.match(THEME_TOKENS, /--border-1:/);
    assert.match(THEME_TOKENS, /--border-2:/);
    assert.match(THEME_TOKENS, /--ok:/);
    assert.match(THEME_TOKENS, /--warn:/);
    assert.match(THEME_TOKENS, /--bad:/);
  });

  it("contains responsive media queries and mobile drawer styles", () => {
    assert.match(WEBUI_STYLES, /@media\s*\(max-width:\s*768px\)/);
    assert.match(WEBUI_STYLES, /@media\s*\(min-width:\s*769px\)/);
    assert.match(WEBUI_STYLES, /translateX\(-100%\)/);
    assert.match(WEBUI_STYLES, /backdrop-filter:\s*blur/);
    assert.match(WEBUI_STYLES, /#sidebar-backdrop/);
    assert.match(WEBUI_STYLES, /#mobile-nav/);
    assert.match(WEBUI_STYLES, /#menu-toggle/);
  });

  it("contains HeroUI component styles for cards, tables, inputs and chips", () => {
    assert.match(WEBUI_STYLES, /\.card\b/);
    assert.match(WEBUI_STYLES, /\.table-container\b/);
    assert.match(WEBUI_STYLES, /\.badge\b/);
    assert.match(WEBUI_STYLES, /\.action-btn\b/);
    assert.match(WEBUI_STYLES, /\.modal-box\b/);
  });
});

describe("WebUI document markup & responsiveness", () => {
  it("renders a complete self-contained HTML document with Inter font", () => {
    const html = buildWebUIHTML();
    assert.match(html, /<!DOCTYPE html>/i);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /fonts\.googleapis\.com.*Inter/);
    assert.match(html, /<title>OpenCode2API Control Panel/);
    assert.match(html, /<style>[\s\S]+<\/style>/);
    assert.match(html, /<script>[\s\S]+<\/script>/);
  });

  it("scopes mobile navigation bar inside #app to hide during login", () => {
    const appIndex = WEBUI_HTML.indexOf('<div id="app"');
    const navIndex = WEBUI_HTML.indexOf('<header id="mobile-nav"');
    assert.ok(appIndex !== -1, "expected #app container in HTML");
    assert.ok(navIndex !== -1, "expected #mobile-nav header in HTML");
    assert.ok(navIndex > appIndex, "#mobile-nav must be inside #app");
    assert.match(WEBUI_HTML, /id="menu-toggle"/);
    assert.match(WEBUI_HTML, /aria-label="Toggle navigation"/);
    assert.match(WEBUI_HTML, /id="sidebar-backdrop"/);
  });

  it("includes SEO, OpenGraph metadata, and structured login links", () => {
    assert.match(WEBUI_HTML, /<meta property="og:site_name" content="OpenCode2API">/);
    assert.match(WEBUI_HTML, /<meta property="og:image" content="og-image\.png">/);
    assert.match(WEBUI_HTML, /<meta property="og:image:width" content="1200">/);
    assert.match(WEBUI_HTML, /<meta property="og:image:height" content="630">/);
    assert.match(WEBUI_HTML, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(WEBUI_HTML, /<h1>OpenCode2API Control Panel<\/h1>/);
    assert.match(WEBUI_HTML, /<h2 id="modal-title">Control Panel Action<\/h2>/);
    assert.doesNotMatch(WEBUI_HTML, /Dashboard Home/);
    assert.match(WEBUI_HTML, /opencode2api\.rovoid\.tech\/docs/);
  });

  it("includes modal dialog container, toast element, and logout button in document", () => {
    assert.match(WEBUI_HTML, /id="modal-container"/);
    assert.match(WEBUI_HTML, /id="modal-title"/);
    assert.match(WEBUI_HTML, /id="modal-body"/);
    assert.match(WEBUI_HTML, /id="modal-cancel"/);
    assert.match(WEBUI_HTML, /id="modal-confirm"/);
    assert.match(WEBUI_HTML, /id="sidebar-logout"/);
    assert.match(WEBUI_HTML, /id="sidebar-update-btn"/);
    assert.doesNotMatch(WEBUI_HTML, /class="sidebar-update-badge-dot"/);
    assert.match(WEBUI_HTML, /id="toast"/);
  });

  it("includes auto-update controller and configuration update section in script and styles", () => {
    assert.match(WEBUI_SCRIPT, /initUpdateChecker/);
    assert.match(WEBUI_SCRIPT, /fetchUpdateStatus/);
    assert.match(WEBUI_SCRIPT, /renderUpdateCardHtml/);
    assert.match(WEBUI_SCRIPT, /bindUpdateCardEvents/);
    assert.match(WEBUI_SCRIPT, /refreshUpdateCard/);
    assert.match(WEBUI_SCRIPT, /section-updates/);
    assert.match(WEBUI_SCRIPT, /Latest Version/);
    assert.match(WEBUI_SCRIPT, /update-github-link/);
    assert.match(WEBUI_SCRIPT, /https:\/\/github\.com\/itsROVOID\/OpenCode2API/);
    assert.match(WEBUI_STYLES, /\.update-card/);
    assert.match(WEBUI_STYLES, /\.sidebar-update-btn/);
    assert.match(WEBUI_STYLES, /#btn-reset-defaults\s*\{[^}]*background:\s*transparent/);
  });

  it("conditionally hides cloudflare token input and guide when already on latest version", () => {
    const fn = new Function("window", "document", "state", "escapeHtml", "localStorage", WEBUI_UPDATE + "; return renderUpdateCardHtml;");
    const renderCard = fn(
      { addEventListener: () => {} },
      { getElementById: () => null },
      { update: {} },
      (s: string) => s,
      { getItem: () => null },
    );
    const upToDateHtml = renderCard({
      runtime: "cloudflare-worker",
      current_version: "1.1.0",
      latest_version: "1.1.0",
      update_available: false,
    });
    assert.doesNotMatch(upToDateHtml, /cf-api-token/);
    assert.doesNotMatch(upToDateHtml, /Auto-Update Guide/);
    assert.match(upToDateHtml, /Latest Version/);
    assert.match(upToDateHtml, /Up to date/);
    assert.match(upToDateHtml, /update-github-link/);
    assert.match(upToDateHtml, /https:\/\/github\.com\/itsROVOID\/OpenCode2API/);
    assert.match(upToDateHtml, /GitHub Repo/);

    const updateAvailableHtml = renderCard({
      runtime: "cloudflare-worker",
      current_version: "1.1.0",
      latest_version: "1.2.0",
      update_available: true,
      cf_token_create_url: "https://dash.cloudflare.com/profile/api-tokens",
    });
    assert.match(updateAvailableHtml, /cf-api-token/);
    assert.match(updateAvailableHtml, /Auto-Update Guide/);
    assert.match(updateAvailableHtml, /Update available: 1\.2\.0/);
  });

  it("includes accessible navigation links, icons, and key handlers in script", () => {
    assert.match(WEBUI_SCRIPT, /href=.*pageHref/);
    assert.match(WEBUI_SCRIPT, /pushState/);
    assert.match(WEBUI_SCRIPT, /popstate/);
    assert.match(WEBUI_SCRIPT, /nav-icon/);
    assert.match(WEBUI_SCRIPT, /data-toggle/);
    assert.match(WEBUI_SCRIPT, /data-delete/);
    assert.match(WEBUI_SCRIPT, /logSource\.close\(\)/);
  });

  it("supports path-based routing with /dashboard as home page and seamless SPA history navigation", () => {
    assert.match(WEBUI_SCRIPT, /"dashboard"/);
    assert.match(WEBUI_SCRIPT, /navigateTo/);
    assert.match(WEBUI_SCRIPT, /getRouterContext/);
    assert.match(WEBUI_SCRIPT, /pageHref/);
    assert.match(WEBUI_SCRIPT, /history\.pushState/);
    assert.match(WEBUI_SCRIPT, /history\.replaceState/);
    assert.match(WEBUI_SCRIPT, /addEventListener\("popstate"/);
  });

  it("includes user profile header and animated gradient profile orb", () => {
    assert.match(WEBUI_HTML, /class="sidebar-profile"/);
    assert.match(WEBUI_HTML, /class="profile-orb"/);
    assert.match(WEBUI_HTML, /id="sidebar-username"/);
    assert.match(WEBUI_STYLES, /\.profile-orb/);
    assert.match(WEBUI_STYLES, /orb-spin/);
  });

  it("includes HeroUI workers table styles, catalog contrast and right-aligned actions", () => {
    assert.match(WEBUI_STYLES, /border-right:\s*1px solid var\(--separator\)/);
    assert.match(WEBUI_STYLES, /\.catalog-card/);
    assert.match(WEBUI_STYLES, /\.form-actions/);
    assert.match(WEBUI_STYLES, /\.pagination-bar/);
    assert.match(WEBUI_STYLES, /\.copy-btn/);
    assert.match(WEBUI_STYLES, /#181818/);
    assert.match(WEBUI_STYLES, /tbody tr:first-child/);
    assert.match(WEBUI_STYLES, /tbody tr:last-child/);
    assert.match(WEBUI_STYLES, /scrollbar-width:\s*thin/);
    assert.match(WEBUI_STYLES, /outline:\s*1px solid/);
  });

  it("includes models table search, filters, sorting, copy, and testing in script", () => {
    assert.match(WEBUI_SCRIPT, /modelsState/);
    assert.match(WEBUI_SCRIPT, /models-search/);
    assert.match(WEBUI_SCRIPT, /models-filter-tier/);
    assert.match(WEBUI_SCRIPT, /models-filter-cost/);
    assert.match(WEBUI_SCRIPT, /models-filter-protocol/);
    assert.match(WEBUI_SCRIPT, /models-page-size/);
    assert.match(WEBUI_SCRIPT, /testModel/);
    assert.match(WEBUI_SCRIPT, /testAllModels/);
    assert.match(WEBUI_SCRIPT, /copyModel/);
    assert.match(WEBUI_SCRIPT, /models-filter-masonry/);
    assert.match(WEBUI_SCRIPT, /btn-view-toggle/);
    assert.match(WEBUI_SCRIPT, /switch-track/);
    assert.match(WEBUI_STYLES, /\.toggle-switch/);
    assert.match(WEBUI_STYLES, /#ef4444/);
  });

  it("renders table column headers with 8px 16px padding", () => {
    assert.match(WEBUI_STYLES, /th\s*\{[^}]*padding:\s*8px 16px;/);
  });

  it("keeps OpenCode2API title in sidebar with collapse toggle on the right", () => {
    const sidebarHtml = WEBUI_HTML.slice(WEBUI_HTML.indexOf('<aside id="sidebar">'), WEBUI_HTML.indexOf('</aside>'));
    assert.match(sidebarHtml, /id="brand"/);
    assert.match(sidebarHtml, /OpenCode2API/);
    assert.match(sidebarHtml, /id="sidebar-toggle"/);
    assert.match(sidebarHtml, /class="sidebar-header"/);

    assert.doesNotMatch(WEBUI_HTML, /id="sidebar-expand-btn"/);
    assert.match(WEBUI_STYLES, /\.sidebar-toggle-btn/);
    assert.match(WEBUI_STYLES, /body\.sidebar-collapsed \.sidebar-toggle-btn\s*\{[^}]*left:\s*24px/);
    assert.match(WEBUI_STYLES, /body\.sidebar-collapsed #sidebar\s*\{[^}]*margin-left:/);
    assert.match(WEBUI_STYLES, /body\.sidebar-collapsed #content\s*\{[^}]*max-width:/);
  });

  it("removes bottom margin on logout button", () => {
    assert.match(WEBUI_STYLES, /\.logout-btn\s*\{[^}]*margin-bottom:\s*0;/);
  });

  it("uses unified empty state with icon and matching font styling across monitor and quota pages", () => {
    assert.match(WEBUI_SCRIPT, /No Go keys configured/);
    assert.match(WEBUI_SCRIPT, /empty-state-box/);
    assert.match(WEBUI_SCRIPT, /empty-state-icon/);
    assert.match(WEBUI_SCRIPT, /empty-state-text/);
    assert.match(WEBUI_STYLES, /\.empty-state-box/);
    assert.match(WEBUI_STYLES, /\.empty-state-text\s*\{[^}]*font-weight:\s*500;/);
  });

  it("formats uptime with multi-unit scale (days, weeks, months, years) in monitor script", () => {
    assert.match(WEBUI_SCRIPT, /formatUptime/);
    assert.match(WEBUI_SCRIPT, /31536000.*y/);
    assert.match(WEBUI_SCRIPT, /2592000.*mo/);
    assert.match(WEBUI_SCRIPT, /604800.*w/);
    assert.match(WEBUI_SCRIPT, /86400.*d/);
  });

  it("includes Sync button in Models toolbar and handles manual model sync", () => {
    assert.match(WEBUI_SCRIPT, /id="btn-sync-models"/);
    assert.match(WEBUI_SCRIPT, /Sync/);
    assert.match(WEBUI_SCRIPT, /\/api\/models\/sync/);
  });

  it("color-codes Status and Outcome with badges on Recent Upstream Requests", () => {
    assert.match(WEBUI_SCRIPT, /statusBadge\(/);
    assert.match(WEBUI_SCRIPT, /outcomeBadge\(/);
    assert.match(WEBUI_SCRIPT, /statusBadge\(entry\.status\)/);
    assert.match(WEBUI_SCRIPT, /outcomeBadge\(entry\.outcome\)/);
  });

  it("falls back to entry.id when entry.model is missing in models view", () => {
    assert.match(WEBUI_SCRIPT, /entry\.model\s*\|\|\s*entry\.id/);
  });

  it("does not include Rotation in navigation or settings", () => {
    assert.doesNotMatch(WEBUI_SCRIPT, /id:\s*["']rotation["']/);
    assert.doesNotMatch(WEBUI_SCRIPT, /No rotation groups configured/);
  });

  it("replaces Playground icon with chat icon and supports transition to Chat sidebar mode", () => {
    // Chat icon check
    assert.match(WEBUI_SCRIPT, /playground:\s*'<svg[^>]+class="nav-icon"[^>]*>[\s\S]*?<path[^>]+d="[^"]*21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z/);
    // Chat sidebar components
    assert.match(WEBUI_SCRIPT, /chat-sidebar/);
    assert.match(WEBUI_SCRIPT, /chat-back-btn/);
    assert.match(WEBUI_SCRIPT, /chat-new-btn/);
    assert.match(WEBUI_SCRIPT, /chat-recents/);
    assert.match(WEBUI_SCRIPT, /chat-expand-btn/);
    assert.match(WEBUI_SCRIPT, /chat-action-rename/);
    assert.match(WEBUI_SCRIPT, /chat-action-pin/);
    assert.match(WEBUI_SCRIPT, /chat-action-delete/);
  });

  it("renders AI Chat Panel header, message actions, sources accordion, and multimodal composer", () => {
    // Header controls
    assert.match(WEBUI_SCRIPT, /chat-header/);
    assert.match(WEBUI_SCRIPT, /chat-title/);
    assert.match(WEBUI_SCRIPT, /chat-rename-btn/);
    assert.match(WEBUI_SCRIPT, /chat-export-combobox/);
    assert.match(WEBUI_SCRIPT, /chat-more-btn/);
    // Message controls & sources
    assert.match(WEBUI_SCRIPT, /chat-sources-toggle/);
    assert.match(WEBUI_SCRIPT, /chat-copy-menu/);
    assert.match(WEBUI_SCRIPT, /chat-revert-btn/);
    // Composer & Media staging
    assert.match(WEBUI_SCRIPT, /chat-model-combobox/);
    assert.match(WEBUI_SCRIPT, /chat-model-search/);
    assert.match(WEBUI_SCRIPT, /chat-upload-btn/);
    assert.match(WEBUI_SCRIPT, /chat-media-staging/);
    assert.match(WEBUI_SCRIPT, /chat-lightbox/);
    // Styles
    assert.match(WEBUI_STYLES, /\.chat-container/);
    assert.match(WEBUI_STYLES, /\.chat-sources/);
  });

  it("supports enhanced AI Chat features: recommendations, thoughts, checklists, and code formatting", () => {
    // Recommendations & thoughts
    assert.match(WEBUI_SCRIPT, /chat-recommendations/);
    assert.match(WEBUI_SCRIPT, /chat-thoughts-toggle/);
    // Code blocks & syntax highlighting
    assert.match(WEBUI_SCRIPT, /tok-kw/);
    assert.match(WEBUI_SCRIPT, /chat-code-copy-btn/);
    // Checklists & link preview
    assert.match(WEBUI_SCRIPT, /chat-checklist-card/);
    assert.match(WEBUI_SCRIPT, /chat-link-preview/);
    assert.match(WEBUI_SCRIPT, /chat-table-wrap/);
    assert.match(WEBUI_SCRIPT, /chat-md-table/);
    // Styles
    assert.match(WEBUI_STYLES, /\.chat-md-link/);
    assert.match(WEBUI_STYLES, /\.chat-checklist-card/);
    assert.match(WEBUI_STYLES, /\.chat-thoughts-wrap/);
    assert.match(WEBUI_STYLES, /\.chat-table-wrap/);
  });

  it("supports advanced AI Chat features: search highlighting, jump ticks, zoom controls, timelines and staging overlays", () => {
    // In-chat search & floating navigator
    assert.match(WEBUI_SCRIPT, /highlightChatMatches/);
    assert.match(WEBUI_SCRIPT, /chat-search-floating-bar/);
    assert.match(WEBUI_SCRIPT, /chat-search-match/);
    assert.match(WEBUI_STYLES, /\.chat-search-floating-bar/);
    assert.match(WEBUI_STYLES, /\.chat-search-match/);

    // Message jump ticks
    assert.match(WEBUI_SCRIPT, /renderMessageJumpTicks/);
    assert.match(WEBUI_SCRIPT, /chat-jump-track/);
    assert.match(WEBUI_SCRIPT, /chat-jump-tick/);
    assert.match(WEBUI_STYLES, /\.chat-jump-track/);

    // Lightbox zoom controls
    assert.match(WEBUI_SCRIPT, /setupLightboxZoom/);
    assert.match(WEBUI_SCRIPT, /chat-lightbox-zoom-bar/);
    assert.match(WEBUI_STYLES, /\.chat-lightbox-zoom-bar/);

    // Timeline grouping
    assert.match(WEBUI_SCRIPT, /getChatTimelineBucket/);
    assert.match(WEBUI_SCRIPT, /chat-timeline-header/);
    assert.match(WEBUI_STYLES, /\.chat-timeline-header/);

    // Staged media 50/50 overlays & Clear All button
    assert.match(WEBUI_SCRIPT, /chat-staged-media-item/);
    assert.match(WEBUI_SCRIPT, /chat-staged-split-overlay/);
    assert.match(WEBUI_SCRIPT, /chat-clear-all-btn/);
    assert.match(WEBUI_STYLES, /\.chat-staged-split-overlay/);
    assert.match(WEBUI_STYLES, /\.chat-clear-all-btn/);

    // Header buttons (collapse and unified mobile toggle)
    assert.match(WEBUI_SCRIPT, /chat-header-collapse-btn/);
    assert.match(WEBUI_STYLES, /\.chat-header-collapse-btn/);
  });

  it("supports UI/UX chat refinements: middle-left jump track, scroll-down button, greyscale flowcharts and in-place markdown", () => {
    // Jump track positioning on middle left & scroll down button
    assert.match(WEBUI_STYLES, /\.chat-jump-track[\s\S]*?top:\s*50%/);
    assert.match(WEBUI_STYLES, /\.chat-scroll-down-btn/);
    assert.match(WEBUI_SCRIPT, /setupChatScrollMonitor/);
    assert.match(WEBUI_SCRIPT, /chat-scroll-down-btn/);

    // Jump tooltip datetime
    assert.match(WEBUI_STYLES, /\.chat-jump-tooltip-time/);
    assert.match(WEBUI_SCRIPT, /chat-jump-tooltip-time/);

    // Greyscale flowcharts and headers with copy & download
    assert.match(WEBUI_STYLES, /\.chat-flowchart-card/);
    assert.match(WEBUI_SCRIPT, /chat-chart-copy-btn/);
    assert.match(WEBUI_SCRIPT, /chat-chart-dl-btn/);
    assert.match(WEBUI_SCRIPT, /chat-code-dl-btn/);

    // Thought process chevron class, non-rotating lightbulb, and focus outline removal
    assert.match(WEBUI_SCRIPT, /chat-thoughts-chevron/);
    assert.match(WEBUI_STYLES, /\.chat-thoughts-toggle\.open \.chat-thoughts-chevron/);
    assert.match(WEBUI_STYLES, /\.chat-thoughts-toggle:focus[\s\S]*?outline:\s*none\s*!important/);

    // Borderless lightbox zoom bar
    assert.match(WEBUI_STYLES, /\.chat-lightbox-zoom-bar[\s\S]*?border:\s*none\s*!important/);

    // Right-aligned metadata with Inter font
    assert.match(WEBUI_STYLES, /\.chat-msg-meta[\s\S]*?margin-left:\s*auto/);
    assert.match(WEBUI_STYLES, /\.chat-msg-meta[\s\S]*?Inter/);

    // In-place markdown in composer with contenteditable & right-click context menu
    assert.match(WEBUI_SCRIPT, /chat-input-backdrop/);
    assert.match(WEBUI_STYLES, /\.chat-input-backdrop/);
    assert.match(WEBUI_SCRIPT, /handleInlineMarkdownFormatting/);
    assert.match(WEBUI_SCRIPT, /chat-md-context-menu/);
    assert.match(WEBUI_STYLES, /\.chat-md-context-menu/);
    assert.doesNotMatch(WEBUI_SCRIPT, /id="chat-md-live"/);

    // Random chat IDs, table unrounded inner cells, and tooltip title fade
    assert.match(WEBUI_SCRIPT, /generateChatId/);
    assert.match(WEBUI_STYLES, /\.chat-md-table tbody tr td[\s\S]*?border-radius:\s*0\s*!important/);
    assert.match(WEBUI_STYLES, /\.chat-jump-tooltip-title[\s\S]*?mask-image/);

    // Compose icon for New Chat and transparent borderless button
    assert.match(WEBUI_SCRIPT, /M18\.5 2\.5a2\.121 2\.121/);
    assert.match(WEBUI_STYLES, /\.chat-new-btn[\s\S]*?background:\s*transparent\s*!important/);

    // Custom hyperlink modal dialog and zero browser alert/prompt
    assert.match(WEBUI_SCRIPT, /showModal\(\{[\s\S]*?Insert Hyperlink/);
    assert.match(WEBUI_SCRIPT, /modal-link-url/);
    assert.doesNotMatch(WEBUI_SCRIPT, /prompt\(/);

    // Clear formatting in context menu & blue hyperlink in chat textarea
    assert.match(WEBUI_SCRIPT, /Clear Formatting/);
    assert.match(WEBUI_STYLES, /\.chat-textarea a[\s\S]*?color:\s*#3b82f6/);

    // Playground composer textarea placeholder and resilient empty-state classes
    assert.match(WEBUI_STYLES, /\.chat-textarea:empty::before,\s*\.chat-textarea\.is-empty::before/);
    assert.match(WEBUI_SCRIPT, /chat-textarea is-empty/);
    assert.match(WEBUI_SCRIPT, /Ask anything, paste code, or drop files\.\.\./);
    assert.match(WEBUI_SCRIPT, /updateChatInputEmptyState/);
  });

  it("renders Playground file preview panel with segmented switch, format box, download menu, and IDE raw mode", () => {
    // Workspace layout & preview panel container
    assert.match(WEBUI_SCRIPT, /id="chat-workspace"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-panel"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-seg-slot"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-title"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-format"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-copy-btn"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-dl-toggle"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-dl-menu"/);
    assert.match(WEBUI_SCRIPT, /data-dl-fmt="markdown"/);
    assert.match(WEBUI_SCRIPT, /data-dl-fmt="pdf"/);
    assert.match(WEBUI_SCRIPT, /data-dl-fmt="txt"/);
    assert.match(WEBUI_SCRIPT, /data-dl-fmt="html"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-fullscreen-btn"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-close-btn"/);
    assert.match(WEBUI_SCRIPT, /id="chat-preview-body"/);

    // Functions and state
    assert.match(WEBUI_SCRIPT, /openFilePreview/);
    assert.match(WEBUI_SCRIPT, /closeFilePreview/);
    assert.match(WEBUI_SCRIPT, /togglePreviewFullscreen/);
    assert.match(WEBUI_SCRIPT, /getPreviewFileFormat/);
    assert.match(WEBUI_SCRIPT, /isSupportedPreviewFile/);
    assert.match(WEBUI_SCRIPT, /chat-preview-gutter/);
    assert.match(WEBUI_SCRIPT, /chat-preview-ide/);
    assert.match(WEBUI_SCRIPT, /chat-preview-iframe/);

    // Styles: split pane desktop, mobile overlay, fullscreen, transitions
    assert.match(WEBUI_STYLES, /\.chat-workspace/);
    assert.match(WEBUI_STYLES, /\.chat-preview-panel/);
    assert.match(WEBUI_STYLES, /@media\s*\(min-width:\s*1025px\)/);
    assert.match(WEBUI_STYLES, /@media\s*\(max-width:\s*1024px\)/);
    assert.match(WEBUI_STYLES, /body\.chat-preview-fullscreen #sidebar/);
    assert.match(WEBUI_STYLES, /body\.chat-preview-fullscreen #chat-container/);
    assert.match(WEBUI_STYLES, /\.chat-preview-format-badge/);
    assert.match(WEBUI_STYLES, /\.chat-preview-action-group/);
    assert.match(WEBUI_STYLES, /\.chat-preview-gutter/);
  });

  it("supports mobile layout refinements: sidebar border, jump track edge, and smooth title fade contraction", () => {
    // Mobile sidebar border
    assert.match(WEBUI_STYLES, /body\.drawer-open #sidebar/);
    assert.match(WEBUI_STYLES, /border-right:\s*1px solid var\(--separator\)/);

    // Mobile navigation jump track positioned close to screen border
    assert.match(WEBUI_STYLES, /@media\s*\(max-width:\s*768px\)\s*\{\s*\.chat-jump-track\s*\{\s*left:\s*4px;\s*\}\s*\}/);

    // Dynamic title width expansion on desktop and mobile
    assert.match(WEBUI_STYLES, /max-width:\s*min\(720px,\s*calc\(100vw - 380px\)\)/);
    assert.match(WEBUI_STYLES, /max-width:\s*calc\(100vw - 72px\) !important;/);
    assert.match(WEBUI_STYLES, /max-width:\s*calc\(100vw - 165px\) !important;/);
    assert.match(WEBUI_STYLES, /\.chat-title-row\s*\{\s*gap:\s*2px !important;\s*\}/);

    // Mobile smooth title contraction when search is open
    assert.match(WEBUI_STYLES, /transition:\s*max-width 0\.22s cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/);
    assert.match(WEBUI_STYLES, /\.chat-header:has\(\.chat-search-pill\.open\)\s*\.chat-title/);
    assert.match(WEBUI_STYLES, /max-width:\s*50px !important;/);

    // Random greeting & recommendations for empty chat with custom typography & animation
    assert.match(WEBUI_SCRIPT, /getRandomGreeting/);
    assert.match(WEBUI_SCRIPT, /CHAT_GREETINGS/);
    assert.match(WEBUI_SCRIPT, /renderChatRecommendations/);
    assert.match(WEBUI_STYLES, /font-weight:\s*100 !important;/);
    assert.match(WEBUI_STYLES, /color:\s*#cbcbcb !important;/);
    assert.match(WEBUI_STYLES, /\.chat-rec-list\.anim-out/);
    assert.match(WEBUI_SCRIPT, /chat-rec-dismiss-btn/);

    // Dynamic send/stop button, generation interruption, and endpoint source filtering
    assert.match(WEBUI_SCRIPT, /updateChatSendBtn/);
    assert.match(WEBUI_SCRIPT, /stopChatGeneration/);
    assert.match(WEBUI_SCRIPT, /chatAbortController/);
    assert.match(WEBUI_SCRIPT, /chatIsGenerating/);
    assert.match(WEBUI_SCRIPT, /host === "opencode\.ai"/);
    assert.match(WEBUI_STYLES, /\.chat-send-btn\.chat-stop-btn/);

    // Staged media overlay gradient mask fades
    assert.match(WEBUI_STYLES, /mask-image:\s*linear-gradient\(to right,\s*black\s*25%,\s*transparent\s*100%\)/);
    assert.match(WEBUI_STYLES, /mask-image:\s*linear-gradient\(to left,\s*black\s*25%,\s*transparent\s*100%\)/);

    // Copy button & dropdown toggle divider alignment
    assert.match(WEBUI_STYLES, /border-radius:\s*9999px 0 0 9999px !important;/);
    assert.match(WEBUI_STYLES, /border-radius:\s*0 9999px 9999px 0 !important;/);
    assert.match(WEBUI_STYLES, /border-left:\s*1px solid rgba\(255,\s*255,\s*255,\s*0\.16\) !important;/);

    // IDE line numbers gutter width and flush layout
    assert.match(WEBUI_STYLES, /flex:\s*0 0 36px;/);
    assert.match(WEBUI_STYLES, /padding:\s*10px 0;/);

    // Preview panel scrollbars and overflow
    assert.match(WEBUI_STYLES, /\.chat-preview-body::-webkit-scrollbar/);
    assert.match(WEBUI_STYLES, /scrollbar-width:\s*thin;/);

    // Base64 UTF-8 decoding for markdown/text preview
    assert.match(WEBUI_SCRIPT, /decodeBase64Utf8/);
    assert.match(WEBUI_SCRIPT, /TextDecoder\("utf-8"\)/);

    // Smooth fullscreen sliding transitions without display: none
    assert.match(WEBUI_STYLES, /margin-left:\s*calc\(-1 \* var\(--sidebar-w\)\) !important;/);
    assert.match(WEBUI_STYLES, /max-width:\s*0 !important;\s*min-width:\s*0 !important;/);

    // Per-chat file preview isolation
    assert.match(WEBUI_SCRIPT, /chatPreviewByChat/);
    assert.match(WEBUI_SCRIPT, /syncChatPreviewForActiveChat/);

    // Unsent draft and staging persistence in localStorage
    assert.match(WEBUI_SCRIPT, /saveChatDraft/);
    assert.match(WEBUI_SCRIPT, /loadChatDraft/);
    assert.match(WEBUI_SCRIPT, /clearChatDraft/);
    assert.match(WEBUI_SCRIPT, /opencode_chat_drafts_v1/);

    // Download as header, outline suppression, top padding & heading reset
    assert.match(WEBUI_STYLES, /\.chat-preview-dl-header/);
    assert.match(WEBUI_SCRIPT, /Download as/);
    assert.match(WEBUI_STYLES, /\.chat-preview-panel, \.chat-preview-panel \*/);
    assert.match(WEBUI_STYLES, /\.chat-preview-doc > :first-child/);

    // Navigation circles tooltip min-width and hiding on mobile/tablet
    assert.match(WEBUI_STYLES, /min-width:\s*110px;/);
    assert.match(WEBUI_STYLES, /@media\s*\(max-width:\s*1024px\)\s*\{\s*\.chat-jump-tooltip\s*\{\s*display:\s*none !important;/);

    // Empty media staging collapse
    assert.match(WEBUI_STYLES, /\.chat-media-staging:empty\s*\{\s*display:\s*none !important;\s*margin:\s*0 !important;/);
  });
});

describe("WebUI theme switcher & light theme support", () => {
  it("defines light theme tokens with greyscale palette and retains color-scheme", () => {
    assert.match(THEME_TOKENS, /color-scheme:\s*light\s+dark/);
    assert.match(THEME_TOKENS, /\[data-theme=["']?light["']?\]|\.light/);
    assert.match(THEME_TOKENS, /--background:\s*oklch\(0\.99/);
    assert.match(THEME_TOKENS, /--foreground:\s*oklch\(0\.18/);
  });

  it("includes color-scheme meta and FOUC prevention script in head", () => {
    assert.match(WEBUI_HTML, /<meta\s+name=["']color-scheme["']\s+content=["']light dark["']>/);
    assert.match(WEBUI_HTML, /opencode_theme_preference/);
    assert.match(WEBUI_HTML, /prefers-color-scheme:\s*dark/);
  });

  it("includes theme toggle button and upward combobox menu in sidebar footer", () => {
    assert.match(WEBUI_HTML, /id=["']theme-toggle-btn["']/);
    assert.match(WEBUI_HTML, /id=["']theme-combobox-menu["']/);
    assert.match(WEBUI_HTML, /data-theme-value=["']system["']/);
    assert.match(WEBUI_HTML, /data-theme-value=["']dark["']/);
    assert.match(WEBUI_HTML, /data-theme-value=["']light["']/);
    // Uses SVG icons instead of emojis
    assert.match(WEBUI_HTML, /class=["']theme-opt-icon["']><svg/);
  });

  it("provides theme switcher controller script with localStorage persistence", () => {
    assert.match(WEBUI_SCRIPT, /setupThemeSwitcher/);
    assert.match(WEBUI_SCRIPT, /applyThemeMode/);
    assert.match(WEBUI_SCRIPT, /opencode_theme_preference/);
  });

  it("includes comprehensive light theme styles and sidebar footer layout", () => {
    assert.match(WEBUI_STYLES, /\.sidebar-footer/);
    assert.match(WEBUI_STYLES, /#theme-toggle-btn|\.theme-toggle-btn/);
    assert.match(WEBUI_STYLES, /#theme-combobox-menu|\.theme-combobox-menu/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]/);
    // Theme toggle button has no border and transparent background
    assert.match(WEBUI_STYLES, /\.theme-toggle-btn\s*\{[^}]*border:\s*none !important;/);
    assert.match(WEBUI_STYLES, /\.theme-toggle-btn\s*\{[^}]*background:\s*transparent !important;/);
    // Logout button hover is red on light theme
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.logout-btn:hover\s*\{[^}]*color:\s*#ef4444 !important;/);
    // Table rows, composer box, and segmented thumb overrides for light theme
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+tbody tr td\s*\{[^}]*background:\s*var\(--surface\) !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.chat-composer-box[^}]*background:\s*var\(--surface\) !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.segmented-thumb\s*\{[^}]*background:\s*#ffffff !important;/);
    // Button hover text visibility, catalog border removal, toggle switch & markdown table styles
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.chat-search-pill:hover[^}]*color:\s*var\(--foreground\) !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.catalog-card[^}]*border:\s*none !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.switch-track\.active\s*\{[^}]*background:\s*var\(--foreground\) !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.chat-table-wrap\s*\{[^}]*background:\s*var\(--surface\) !important;/);
    assert.match(WEBUI_STYLES, /\[data-theme=["']?light["']?\]\s+\.chat-container\.empty-chat \.chat-empty-title\s*\{[^}]*color:\s*var\(--foreground\) !important;/);
  });

  it("evaluates WEBUI_SCRIPT without any syntax errors", () => {
    assert.doesNotThrow(() => new Function(WEBUI_SCRIPT));
  });
});

describe("WebUI modularity & line count enforcement", () => {
  it("ensures all source files in src/webui are under 300 lines", () => {
    const webuiDir = path.resolve(process.cwd(), "src/webui");
    const entries = fs.readdirSync(webuiDir, { withFileTypes: true });
    const tsFiles = entries
      .filter((e) => e.isFile() && e.name.endsWith(".ts"))
      .map((e) => e.name);

    assert.ok(tsFiles.length >= 6, `Expected at least 6 files in src/webui, found ${tsFiles.length}`);

    for (const file of tsFiles) {
      const filePath = path.join(webuiDir, file);
      const content = fs.readFileSync(filePath, "utf-8");
      const lineCount = content.split("\n").length;
      assert.ok(
        lineCount <= 300,
        `File ${file} has ${lineCount} lines, which exceeds the 300-line ceiling`,
      );
    }
  });
});
