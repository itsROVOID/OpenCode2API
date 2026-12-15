import { buildWebsiteArtifacts } from "../src/website/index.js";

async function main(): Promise<void> {
  console.log("[OpenCode2API] Building public website with SPA static routes & 404 fallback...");
  await buildWebsiteArtifacts({
    outputDir: "website",
    cname: "opencode2api.rovoid.tech",
  });
  console.log("[OpenCode2API] Website build completed successfully with direct routes for deploy, docs, download and 404 fallback!\n");
}

main().catch((err) => {
  console.error("[OpenCode2API] Website build failed:", err);
  process.exit(1);
});
