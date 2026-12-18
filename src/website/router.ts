// Router utilities and path normalization for public website.
export type WebsiteRoute = "landing" | "download" | "deploy" | "docs";

export interface ParsedRoute {
  route: WebsiteRoute;
  docId: string;
}

export const WEBSITE_ROUTES: readonly WebsiteRoute[] = [
  "landing",
  "download",
  "deploy",
  "docs",
] as const;

function stripRepoBasePath(pathname: string): string {
  const lower = pathname.toLowerCase();
  if (lower === "/opencode2api") return "/";
  if (lower.startsWith("/opencode2api/")) return pathname.slice("/opencode2api".length);
  return pathname;
}

// parseLocationPath parses a pathname and optional hash into a normalized route and docId.
export function parseLocationPath(
  pathname?: string,
  hash?: string,
): ParsedRoute {
  const querySplit = (pathname || "/").split("?");
  const firstQueryPart = querySplit[0] ?? "/";
  const raw = stripRepoBasePath(firstQueryPart.split("#")[0] ?? "/");
  const clean = raw.endsWith("/") && raw.length > 1 ? raw.slice(0, -1) : raw;
  const pathWithoutExt = clean.endsWith(".html") ? clean.slice(0, -5) : clean;

  if (pathWithoutExt === "/download") {
    return { route: "download", docId: "overview" };
  }
  if (pathWithoutExt === "/deploy") {
    return { route: "deploy", docId: "overview" };
  }
  if (pathWithoutExt.startsWith("/docs")) {
    const sub = pathWithoutExt.slice(5).replace(/^\/+/, "");
    const cleanSub = sub.endsWith(".html") ? sub.slice(0, -5) : sub;
    return { route: "docs", docId: cleanSub || "overview" };
  }

  if (hash) {
    const h = hash.replace(/^#/, "").replace(/^\/+/, "");
    const parts = h.split("/");
    const p0 = parts[0];
    const first = p0?.endsWith(".html") ? p0.slice(0, -5) : p0;
    if (first === "download" || first === "deploy" || first === "docs") {
      const p1 = parts[1];
      const sub = p1?.endsWith(".html") ? p1.slice(0, -5) : p1;
      return { route: first, docId: sub || "overview" };
    }
  }

  return { route: "landing", docId: "overview" };
}
