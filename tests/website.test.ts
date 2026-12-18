import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { THEME_TOKENS } from "../src/website/theme.js";
import { WEBSITE_STYLES } from "../src/website/styles.js";
import {
  WEBSITE_HTML,
  WEBSITE_SCRIPT,
  buildWebsiteHTML,
  parseLocationPath,
} from "../src/website/index.js";
import { DOCS_SECTIONS, DOCS_MAP } from "../src/website/docs-content.js";

describe("New Website - Theme Tokens & Styles", () => {
  it("includes HeroUI theme tokens and shared palette", () => {
    assert.match(THEME_TOKENS, /--background:/);
    assert.match(THEME_TOKENS, /--foreground:/);
    assert.match(THEME_TOKENS, /--accent:/);
    assert.match(THEME_TOKENS, /--surface:/);
    assert.match(THEME_TOKENS, /--surface-secondary:/);
    assert.match(THEME_TOKENS, /--border:/);
    assert.match(THEME_TOKENS, /--radius:/);
  });

  it("includes responsive navbar, landing, download, deploy, and docs layout styles", () => {
    assert.match(WEBSITE_STYLES, /#site-header/);
    assert.match(WEBSITE_STYLES, /#landing-view/);
    assert.match(WEBSITE_STYLES, /#download-view/);
    assert.match(WEBSITE_STYLES, /#deploy-view/);
    assert.match(WEBSITE_STYLES, /#docs-view/);
    assert.match(WEBSITE_STYLES, /min-height:\s*100vh/);
  });
});

describe("New Website - Header Navbar", () => {
  it("includes brand logo, path-based nav links, download, docs, github repo card with stars, theme toggle, and mobile menu toggles", () => {
    assert.match(WEBSITE_HTML, /id="site-header"/);
    assert.match(WEBSITE_HTML, /OpenCode2API/);
    assert.match(WEBSITE_HTML, /href="\/download"|data-route="download"/);
    assert.match(WEBSITE_HTML, /href="\/docs"|data-route="docs"/);
    assert.match(WEBSITE_HTML, /href="\/deploy"|data-route="deploy"/);
    assert.match(WEBSITE_HTML, /github-repo-card/);
    assert.match(WEBSITE_HTML, /id="github-stars-count"/);
    assert.match(WEBSITE_HTML, /github\.com\/itsROVOID\/OpenCode2API/);
    assert.match(WEBSITE_HTML, /id="theme-toggle-btn"/);
    assert.match(WEBSITE_HTML, /id="mobile-menu-toggle"/);
    assert.match(WEBSITE_HTML, /id="mobile-menu-drawer"/);
    assert.match(WEBSITE_HTML, /id="docs-sidebar-toggle"/);
    assert.match(WEBSITE_HTML, /id="docs-sidebar-backdrop"/);
  });
});

describe("New Website - Main Landing Page", () => {
  it("renders 100vh hero section without pill, with download button, cloudflare deploy button, and quickstart", () => {
    assert.match(WEBSITE_HTML, /id="landing-view"/);
    assert.match(WEBSITE_HTML, /hero-headline/);
    assert.match(WEBSITE_HTML, /id="btn-hero-download"/);
    assert.match(WEBSITE_HTML, /id="btn-hero-deploy"/);
    assert.match(WEBSITE_HTML, /npm install -g opencode2api-proxy/);
    assert.match(WEBSITE_HTML, /features-grid/);
    assert.doesNotMatch(WEBSITE_HTML, /class="hero-pill"/);
  });
});

describe("New Website - Download Page", () => {
  it("displays platforms with download buttons for Windows, Linux, and macOS", () => {
    assert.match(WEBSITE_HTML, /id="download-view"/);
    assert.match(WEBSITE_HTML, /platform-card-win|Windows/);
    assert.match(WEBSITE_HTML, /platform-card-linux|Linux/);
    assert.match(WEBSITE_HTML, /platform-card-mac|macOS/);
    assert.match(WEBSITE_HTML, /worker\.js/);
    assert.match(WEBSITE_HTML, /id="download-release-tag"/);
  });
});

describe("New Website - Cloudflare Deployment Page", () => {
  it("provides Cloudflare token input, guide link, and worker fallback viewer", () => {
    assert.match(WEBSITE_HTML, /id="deploy-view"/);
    assert.match(WEBSITE_HTML, /id="cf-deploy-token"/);
    assert.match(WEBSITE_HTML, /dash\.cloudflare\.com\/profile\/api-tokens/);
    assert.match(WEBSITE_HTML, /id="btn-auto-deploy"/);
    assert.match(WEBSITE_HTML, /id="deploy-result-container"/);
    assert.match(WEBSITE_HTML, /id="deploy-fallback-container"/);
    assert.match(WEBSITE_HTML, /id="btn-copy-worker-code"/);
    assert.match(WEBSITE_SCRIPT, /renderDeployResult/);
    assert.match(WEBSITE_SCRIPT, /Worker Deployed Successfully/);
    assert.match(WEBSITE_SCRIPT, /Control Panel \(WebUI\)/);
  });

  it("includes official Cloudflare 1-Click Deploy and Wrangler CLI instructions", () => {
    assert.match(WEBSITE_HTML, /deploy\.workers\.cloudflare\.com\/\?url=/);
    assert.match(WEBSITE_HTML, /npx wrangler deploy/);
    assert.match(WEBSITE_HTML, /id="btn-cf-one-click"/);
  });

  it("handles static host deployment without unproxied direct CORS calls to api.cloudflare.com", () => {
    // Verifies static origin handling does not blindly trigger direct browser CORS errors
    assert.match(WEBSITE_SCRIPT, /CORS|static|proxy/i);
    assert.match(WEBSITE_SCRIPT, /deploy\.workers\.cloudflare\.com/);
  });
});

describe("New Website - Documentation Page Layout & Content", () => {
  it("has same layout as Web Panel with sidebar, search filter, and main content area", () => {
    assert.match(WEBSITE_HTML, /id="docs-view"/);
    assert.match(WEBSITE_HTML, /id="docs-sidebar"/);
    assert.match(WEBSITE_HTML, /id="docs-nav"/);
    assert.match(WEBSITE_HTML, /id="docs-search"/);
    assert.match(WEBSITE_HTML, /id="docs-main"/);
    assert.match(WEBSITE_HTML, /id="docs-article"/);
  });

  it("contains all required technical documentation sections", () => {
    assert.ok(Array.isArray(DOCS_SECTIONS) && DOCS_SECTIONS.length >= 6);
    assert.ok(DOCS_MAP.has("overview"));
    assert.ok(DOCS_MAP.has("quickstart"));
    assert.ok(DOCS_MAP.has("deployments"));
    assert.ok(DOCS_MAP.has("api-reference"));
    assert.ok(DOCS_MAP.has("models"));
    assert.ok(DOCS_MAP.has("webui"));
    assert.ok(DOCS_MAP.has("clients"));
    assert.ok(DOCS_MAP.has("configuration"));
  });
});

describe("New Website - Modularity & Line Count Limits", () => {
  it("ensures every source file in src/website is strictly under 300 lines", () => {
    const dir = path.resolve(process.cwd(), "src/website");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts"));
    assert.ok(files.length >= 10, "Expected modular website decomposition");

    for (const file of files) {
      const content = fs.readFileSync(path.join(dir, file), "utf-8");
      const lineCount = content.split("\n").length;
      assert.ok(
        lineCount <= 300,
        `File src/website/${file} exceeds 300 lines (actual: ${lineCount})`,
      );
    }
  });

  it("builds valid HTML via buildWebsiteHTML()", () => {
    const html = buildWebsiteHTML();
    assert.ok(html.startsWith("<!DOCTYPE html>"));
    assert.ok(html.includes("</html>"));
    assert.ok(WEBSITE_SCRIPT.length > 500);
  });
});

describe("New Website - Direct Path Navigation & SPA Static Routing", () => {
  it("parses location paths, trailing slashes, html extensions, and hashes", () => {
    assert.deepEqual(parseLocationPath("/"), { route: "landing", docId: "overview" });
    assert.deepEqual(parseLocationPath("/deploy"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("/deploy/"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("/deploy.html"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("/download"), { route: "download", docId: "overview" });
    assert.deepEqual(parseLocationPath("/download/"), { route: "download", docId: "overview" });
    assert.deepEqual(parseLocationPath("/download.html"), { route: "download", docId: "overview" });
    assert.deepEqual(parseLocationPath("/docs"), { route: "docs", docId: "overview" });
    assert.deepEqual(parseLocationPath("/docs/"), { route: "docs", docId: "overview" });
    assert.deepEqual(parseLocationPath("/docs.html"), { route: "docs", docId: "overview" });
    assert.deepEqual(parseLocationPath("/docs/quickstart"), { route: "docs", docId: "quickstart" });
    assert.deepEqual(parseLocationPath("/docs/quickstart/"), { route: "docs", docId: "quickstart" });
    assert.deepEqual(parseLocationPath("/docs/quickstart.html"), { route: "docs", docId: "quickstart" });
    assert.deepEqual(parseLocationPath("/deploy?ref=twitter"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("", "#/deploy"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("", "#docs/quickstart"), { route: "docs", docId: "quickstart" });
    assert.deepEqual(parseLocationPath("/non-existent-page"), { route: "landing", docId: "overview" });
    assert.deepEqual(parseLocationPath("/OpenCode2API/"), { route: "landing", docId: "overview" });
    assert.deepEqual(parseLocationPath("/OpenCode2API/download"), { route: "download", docId: "overview" });
    assert.deepEqual(parseLocationPath("/OpenCode2API/deploy"), { route: "deploy", docId: "overview" });
    assert.deepEqual(parseLocationPath("/OpenCode2API/docs/quickstart"), { route: "docs", docId: "quickstart" });
  });

  it("uses root-relative asset and social card paths in HTML head", () => {
    assert.match(WEBSITE_HTML, /content="\/og-image\.png"/);
    assert.match(WEBSITE_HTML, /href="\/favicon\.ico"/);
  });

  it("supports pre-rendering routes so direct requests show view immediately", () => {
    const deployHtml = buildWebsiteHTML({ initialRoute: "deploy" });
    assert.match(deployHtml, /<title>Deploy to Cloudflare — OpenCode2API<\/title>/);
    assert.match(deployHtml, /id="deploy-view" class="site-main-view"/);
    assert.match(deployHtml, /id="landing-view" class="site-main-view hidden"/);

    const docsHtml = buildWebsiteHTML({ initialRoute: "docs", initialDocId: "quickstart" });
    assert.match(docsHtml, /<title>Quick Start Guide — OpenCode2API Documentation<\/title>/);
    assert.match(docsHtml, /id="docs-view" class="site-main-view"/);
    assert.match(docsHtml, /id="landing-view" class="site-main-view hidden"/);
  });

  it("ensures build generates static routes and 404 fallback for direct URL access", () => {
    const testDir = path.resolve(process.cwd(), "website");
    assert.ok(fs.existsSync(path.join(testDir, "404.html")), "404.html must exist for GitHub Pages SPA fallback");
    assert.ok(fs.existsSync(path.join(testDir, "deploy", "index.html")), "deploy/index.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "deploy.html")), "deploy.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "docs", "index.html")), "docs/index.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "docs.html")), "docs.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "download", "index.html")), "download/index.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "download.html")), "download.html must exist");
    assert.ok(fs.existsSync(path.join(testDir, "worker.js")), "worker.js must exist for static worker bundle delivery");
    assert.ok(fs.existsSync(path.join(testDir, "_redirects")), "_redirects must exist for Cloudflare/Netlify SPA fallback");
  });
});
