import { APP_VERSION, GITHUB_REPO, NPM_PACKAGE } from "../config/version.js";

export interface UpdateAsset {
  name: string;
  url: string;
  browser_download_url: string;
  size?: number | undefined;
}

export interface UpdateCheckResult {
  current_version: string;
  latest_version: string;
  update_available: boolean;
  source: "github" | "npm" | "cached" | "none";
  release_url: string;
  release_notes: string;
  checked_at: string;
  assets: UpdateAsset[];
  error?: string;
}

export interface CheckUpdateOptions {
  currentVersion?: string;
  force?: boolean;
  fetchFn?: typeof fetch;
}

let cachedResult: UpdateCheckResult | null = null;
let lastCheckTime = 0;
const CACHE_TTL_MS = 15 * 60 * 1000;

export function resetUpdateCache(): void {
  cachedResult = null;
  lastCheckTime = 0;
}

// compareSemver compares two semantic versions (v1 vs v2).
// Returns positive if v1 > v2, negative if v1 < v2, 0 if equal.
export function compareSemver(v1: string, v2: string): number {
  const clean1 = (v1 || "").trim().replace(/^[vV]/, "");
  const clean2 = (v2 || "").trim().replace(/^[vV]/, "");

  const [main1 = "", pre1 = ""] = clean1.split("-");
  const [main2 = "", pre2 = ""] = clean2.split("-");

  const parts1 = main1.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const parts2 = main2.split(".").map((n) => Number.parseInt(n, 10) || 0);

  const maxLen = Math.max(parts1.length, parts2.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const num1 = parts1[i] ?? 0;
    const num2 = parts2[i] ?? 0;
    if (num1 !== num2) {
      return num1 - num2;
    }
  }

  // Pre-release versions have lower precedence than normal releases (1.2.0-rc.1 < 1.2.0)
  if (pre1 !== "" && pre2 === "") {
    return -1;
  }
  if (pre1 === "" && pre2 !== "") {
    return 1;
  }
  if (pre1 !== "" && pre2 !== "") {
    return pre1.localeCompare(pre2);
  }

  return 0;
}

// isUpdateAvailable returns true if targetVersion is strictly newer than currentVersion.
export function isUpdateAvailable(
  currentVersion: string,
  targetVersion: string,
): boolean {
  return compareSemver(targetVersion, currentVersion) > 0;
}

// checkForUpdates queries GitHub Releases first, falling back to the NPM registry.
export async function checkForUpdates(
  options?: CheckUpdateOptions,
): Promise<UpdateCheckResult> {
  const current = options?.currentVersion || APP_VERSION;
  const now = Date.now();

  if (
    !options?.force &&
    cachedResult !== null &&
    now - lastCheckTime < CACHE_TTL_MS
  ) {
    return {
      ...cachedResult,
      source: "cached",
      current_version: current,
      update_available: isUpdateAvailable(current, cachedResult.latest_version),
    };
  }

  const f = options?.fetchFn || globalThis.fetch;
  let ghError: string | null = null;

  // 1. Try GitHub Releases API
  try {
    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
    const resp = await f(ghUrl, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": `OpenCode2API-Proxy/${current}`,
      },
    });

    if (resp.ok) {
      const data = (await resp.json()) as Record<string, unknown>;
      const rawTag = typeof data["tag_name"] === "string" ? data["tag_name"] : "";
      const latest = rawTag.replace(/^[vV]/, "");
      const releaseUrl =
        typeof data["html_url"] === "string"
          ? data["html_url"]
          : `https://github.com/${GITHUB_REPO}/releases/tag/${rawTag}`;
      const notes = typeof data["body"] === "string" ? data["body"] : "";

      const rawAssets = Array.isArray(data["assets"]) ? data["assets"] : [];
      const assets: UpdateAsset[] = rawAssets
        .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
        .map((a) => ({
          name: typeof a["name"] === "string" ? a["name"] : "",
          url: typeof a["url"] === "string" ? a["url"] : "",
          browser_download_url:
            typeof a["browser_download_url"] === "string"
              ? a["browser_download_url"]
              : "",
          size: typeof a["size"] === "number" ? a["size"] : undefined,
        }));

      const res: UpdateCheckResult = {
        current_version: current,
        latest_version: latest,
        update_available: isUpdateAvailable(current, latest),
        source: "github",
        release_url: releaseUrl,
        release_notes: notes,
        checked_at: new Date().toISOString(),
        assets,
      };

      cachedResult = res;
      lastCheckTime = now;
      return res;
    }

    ghError = `GitHub returned HTTP ${resp.status}`;
  } catch (err) {
    ghError = err instanceof Error ? err.message : String(err);
  }

  // 2. Fallback to NPM Registry
  try {
    const npmUrl = `https://registry.npmjs.org/${NPM_PACKAGE}/latest`;
    const resp = await f(npmUrl, {
      headers: {
        Accept: "application/json",
      },
    });

    if (resp.ok) {
      const data = (await resp.json()) as Record<string, unknown>;
      const latest = typeof data["version"] === "string" ? data["version"] : current;
      const releaseUrl = `https://www.npmjs.com/package/${NPM_PACKAGE}/v/${latest}`;
      const notes =
        typeof data["description"] === "string" ? data["description"] : "";

      const res: UpdateCheckResult = {
        current_version: current,
        latest_version: latest,
        update_available: isUpdateAvailable(current, latest),
        source: "npm",
        release_url: releaseUrl,
        release_notes: notes,
        checked_at: new Date().toISOString(),
        assets: [],
      };

      cachedResult = res;
      lastCheckTime = now;
      return res;
    }
  } catch (npmErr) {
    const errText = npmErr instanceof Error ? npmErr.message : String(npmErr);
    return {
      current_version: current,
      latest_version: current,
      update_available: false,
      source: "none",
      release_url: `https://github.com/${GITHUB_REPO}`,
      release_notes: "",
      checked_at: new Date().toISOString(),
      assets: [],
      error: `GitHub failed (${ghError || "unknown"}), NPM failed (${errText})`,
    };
  }

  return {
    current_version: current,
    latest_version: current,
    update_available: false,
    source: "none",
    release_url: `https://github.com/${GITHUB_REPO}`,
    release_notes: "",
    checked_at: new Date().toISOString(),
    assets: [],
    error: ghError || "Check failed",
  };
}
