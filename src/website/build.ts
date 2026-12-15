// Website static artifacts builder for GitHub Pages, Cloudflare Pages, and static hosts.
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildWebsiteHTML } from "./document.js";
import { DOCS_METADATA } from "./docs-data.js";

export interface BuildWebsiteOptions {
  outputDir?: string;
  cname?: string;
}

export async function buildWebsiteArtifacts(
  options?: BuildWebsiteOptions,
): Promise<void> {
  const outputDir = options?.outputDir ?? "website";
  const cname = options?.cname ?? "opencode2api.rovoid.tech";

  await mkdir(outputDir, { recursive: true });

  // 1. Root index.html and SPA fallback 404.html
  const landingHtml = buildWebsiteHTML({ initialRoute: "landing" });
  await writeFile(path.join(outputDir, "index.html"), landingHtml, "utf-8");
  await writeFile(path.join(outputDir, "404.html"), landingHtml, "utf-8");

  // 2. Pre-rendered top-level routes (both .html and /index.html for clean URL servers)
  const topRoutes = [
    { route: "download" as const, slug: "download" },
    { route: "deploy" as const, slug: "deploy" },
    { route: "docs" as const, slug: "docs", docId: "overview" },
  ];

  for (const item of topRoutes) {
    const routeHtml = buildWebsiteHTML({
      initialRoute: item.route,
      initialDocId: item.docId,
    });
    const dir = path.join(outputDir, item.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), routeHtml, "utf-8");
    await writeFile(path.join(outputDir, `${item.slug}.html`), routeHtml, "utf-8");
  }

  // 3. Pre-rendered documentation sections
  for (const doc of DOCS_METADATA) {
    const docHtml = buildWebsiteHTML({
      initialRoute: "docs",
      initialDocId: doc.id,
    });
    const docDir = path.join(outputDir, "docs", doc.id);
    await mkdir(docDir, { recursive: true });
    await writeFile(path.join(docDir, "index.html"), docHtml, "utf-8");
    await writeFile(
      path.join(outputDir, "docs", `${doc.id}.html`),
      docHtml,
      "utf-8",
    );
  }

  // 4. Host configurations: CNAME, .nojekyll, and _redirects
  if (cname) {
    await writeFile(path.join(outputDir, "CNAME"), `${cname.trim()}\n`, "utf-8");
  }
  await writeFile(path.join(outputDir, ".nojekyll"), "", "utf-8");
  await writeFile(
    path.join(outputDir, "_redirects"),
    "/*    /index.html   200\n",
    "utf-8",
  );

  // 5. Static assets
  const assetCopies = [
    { src: "assets/branding/favicon.ico", dest: "favicon.ico" },
    { src: "assets/branding/favicon.svg", dest: "favicon.svg" },
    { src: "assets/branding/apple-touch-icon.png", dest: "apple-touch-icon.png" },
    { src: "assets/branding/OpenCode2API-banner.png", dest: "og-image.png" },
    { src: "assets/branding/site.webmanifest", dest: "site.webmanifest" },
    { src: "assets/branding/icon-192.png", dest: "icon-192.png" },
    { src: "assets/branding/icon-512.png", dest: "icon-512.png" },
    { src: "worker/worker.js", dest: "worker.js" },
  ];

  for (const { src, dest } of assetCopies) {
    try {
      await copyFile(src, path.join(outputDir, dest));
    } catch {
      // Continue if optional asset not found in working copy
    }
  }
}
