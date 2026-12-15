import { THEME_TOKENS } from "./theme.js";
import { WEBSITE_STYLES } from "./styles.js";
import { WEBSITE_SCRIPT } from "./script.js";
import { HEADER_NAV_HTML, LANDING_VIEW_HTML } from "./document-views.js";
import {
  DOWNLOAD_VIEW_HTML,
  DEPLOY_VIEW_HTML,
  DOCS_VIEW_HTML,
  FOOTER_HTML,
} from "./document-pages.js";
import { DOCS_METADATA, DOCS_SECTIONS, DOCS_MAP } from "./docs-content.js";
import type { WebsiteRoute } from "./router.js";

export { WEBSITE_SCRIPT };

export interface WebsiteHTMLOptions {
  initialRoute?: WebsiteRoute | undefined;
  initialDocId?: string | undefined;
}

// Serializes documentation state into global window objects for client scripts.
function serializeDocsData(): string {
  const mapObj: Record<string, string> = {};
  for (const [key, val] of DOCS_MAP.entries()) {
    mapObj[key] = val;
  }
  return `
    window.DOCS_METADATA = ${JSON.stringify(DOCS_METADATA)};
    window.DOCS_SECTIONS = ${JSON.stringify(DOCS_SECTIONS)};
    window.DOCS_MAP = ${JSON.stringify(mapObj)};
  `;
}

// buildWebsiteHTML compiles the complete standalone HTML document for the public website.
export function buildWebsiteHTML(options?: WebsiteHTMLOptions): string {
  const activeRoute = options?.initialRoute ?? "landing";
  const activeDocId = options?.initialDocId ?? "overview";

  let pageTitle = "OpenCode2API — Universal OpenCode AI Gateway";
  let metaDescription = "Free OpenAI, Anthropic, and Responses API proxy gateway for OpenCode Zen & Go models. Connect OpenCode to Cursor, Claude Code, Cline, Roo Code, and OpenWebUI in under two minutes with automated failover and built-in WebUI.";

  if (activeRoute === "download") {
    pageTitle = "Download — OpenCode2API";
  } else if (activeRoute === "deploy") {
    pageTitle = "Deploy to Cloudflare — OpenCode2API";
  } else if (activeRoute === "docs") {
    const meta = DOCS_METADATA.find((m) => m.id === activeDocId);
    if (meta) {
      pageTitle = `${meta.title} — OpenCode2API Documentation`;
      metaDescription = `${meta.title} technical documentation and reference for OpenCode2API.`;
    } else {
      pageTitle = "Documentation — OpenCode2API";
    }
  }

  // Adjust view visibility according to pre-rendered active route
  let landingView = LANDING_VIEW_HTML;
  let downloadView = DOWNLOAD_VIEW_HTML;
  let deployView = DEPLOY_VIEW_HTML;
  let docsView = DOCS_VIEW_HTML;

  if (activeRoute !== "landing") {
    landingView = landingView.replace('id="landing-view" class="site-main-view"', 'id="landing-view" class="site-main-view hidden"');
  }
  if (activeRoute === "download") {
    downloadView = downloadView.replace('id="download-view" class="site-main-view hidden"', 'id="download-view" class="site-main-view"');
  } else if (activeRoute === "deploy") {
    deployView = deployView.replace('id="deploy-view" class="site-main-view hidden"', 'id="deploy-view" class="site-main-view"');
  } else if (activeRoute === "docs") {
    docsView = docsView.replace('id="docs-view" class="site-main-view hidden"', 'id="docs-view" class="site-main-view"');
  }

  // Set active nav link in header
  let headerNav = HEADER_NAV_HTML;
  if (activeRoute !== "landing") {
    headerNav = headerNav.replace(
      `data-route="${activeRoute}"`,
      `data-route="${activeRoute}" class="nav-link active"`
    );
  }

  const bodyClass = activeRoute === "docs" ? ' class="is-docs-route"' : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#09090b">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="index, follow">
<meta name="author" content="ROVOID">
<meta name="description" content="${metaDescription}">
<meta name="keywords" content="opencode2api, opencode, cursor, claude code, cline, roo code, openwebui, openai proxy, anthropic proxy, llm gateway, opencode zen, opencode go, api router, reverse proxy, cloudflare worker, free coding ai, deepseek, qwen, glm, kimi">

<!-- Icons & PWA -->
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cpath d='M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z' fill='%23FFFFFF' fill-rule='evenodd'/%3E%3C/svg%3E">
<link rel="alternate icon" href="/favicon.ico">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="canonical" href="./">

<!-- Open Graph / Facebook -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="OpenCode2API">
<meta property="og:title" content="${pageTitle}">
<meta property="og:description" content="${metaDescription}">
<meta property="og:image" content="/og-image.png">
<meta property="og:image:secure_url" content="/og-image.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenCode2API — Universal OpenCode AI Gateway">
<meta property="og:locale" content="en_US">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${pageTitle}">
<meta name="twitter:description" content="${metaDescription}">
<meta name="twitter:image" content="/og-image.png">
<meta name="twitter:image:alt" content="OpenCode2API — Universal OpenCode AI Gateway">

<!-- JSON-LD Structured Metadata -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "OpenCode2API",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "Windows, Linux, macOS, Cloudflare Workers, Docker",
  "description": "Universal OpenAI, Responses and Anthropic compatible API proxy router for OpenCode Zen and Go models. Fast, resilient edge discovery and full protocol translation.",
  "softwareVersion": "1.2.0",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  },
  "author": {
    "@type": "Person",
    "name": "ROVOID",
    "url": "https://rovoid.tech"
  }
}
</script>
<title>${pageTitle}</title>
<script>
(function(){
  try {
    var p = localStorage.getItem("opencode_theme_preference") || "system";
    var m = p === "dark" || p === "light" ? p : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", m);
    document.documentElement.setAttribute("data-theme-preference", p);
  } catch (e) {}
})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${THEME_TOKENS}
${WEBSITE_STYLES}
</style>
</head>
<body${bodyClass}>
<div class="site-grid-wrapper">
  <aside class="side-dot-bar side-dot-bar-left" aria-hidden="true">
    <canvas id="dot-grid-left" class="dot-grid-canvas"></canvas>
  </aside>
  <div class="visible-grid-container">
${headerNav}
${landingView}
${downloadView}
${deployView}
${docsView}
${FOOTER_HTML}
  </div>
  <aside class="side-dot-bar side-dot-bar-right" aria-hidden="true">
    <canvas id="dot-grid-right" class="dot-grid-canvas"></canvas>
  </aside>
</div>
<script>
${serializeDocsData()}
${WEBSITE_SCRIPT}
</script>
</body>
</html>
`;
}

// Built once at module evaluation.
export const WEBSITE_HTML = buildWebsiteHTML();
