import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// parseEnvLines extracts key-value pairs from .env format text.
export function parseEnvLines(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

// readDotEnv attempts to read .env file from the current working directory.
export function readDotEnv(): Record<string, string> {
  try {
    const envPath = resolve(process.cwd(), ".env");
    const content = readFileSync(envPath, "utf8");
    return parseEnvLines(content);
  } catch {
    return {};
  }
}

function splitKeys(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
}

// detectUpstreamKeyTier detects whether an upstream key belongs to Zen or Go tier.
export function detectUpstreamKeyTier(key: string): "zen" | "go" {
  const norm = key.trim().toLowerCase();
  if (
    norm.startsWith("oc_sk_") ||
    norm.startsWith("zen_") ||
    norm.startsWith("zen-") ||
    norm.includes("zen")
  ) {
    return "zen";
  }
  if (
    norm.startsWith("go_") ||
    norm.startsWith("go-") ||
    norm.startsWith("go:") ||
    norm.includes("-go-") ||
    norm.includes("_go_") ||
    norm.includes("-go") ||
    norm.includes("_go") ||
    norm.includes("opencode-go") ||
    norm.includes("opencode_go")
  ) {
    return "go";
  }
  return "zen";
}

// getEnvClientKeys reads client API keys from process.env and .env.
export function getEnvClientKeys(
  envSource: Record<string, string | undefined> = process.env,
  includeFile = true,
): string[] {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const raw =
    merged["API_KEY"] ??
    merged["API_KEYS"] ??
    merged["OPENCODE2API_SERVER_KEY"] ??
    merged["SERVER_KEYS"] ??
    merged["SERVER_KEY"];
  return splitKeys(raw);
}

// getEnvZenKeys reads Zen upstream keys from process.env and .env.
export function getEnvZenKeys(
  envSource: Record<string, string | undefined> = process.env,
  includeFile = true,
): string[] {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const explicit = splitKeys(
    merged["OPENCODE_ZEN_KEYS"] ??
    merged["OPENCODE_ZEN_KEY"] ??
    merged["ZEN_KEYS"] ??
    merged["ZEN_KEY"]
  );
  const generic = splitKeys(merged["OPENCODE_KEYS"] ?? merged["OPENCODE_KEY"]);
  const autoZen = generic.filter((k) => detectUpstreamKeyTier(k) === "zen");
  return Array.from(new Set([...explicit, ...autoZen]));
}

// getEnvGoKeys reads Go upstream keys from process.env and .env.
export function getEnvGoKeys(
  envSource: Record<string, string | undefined> = process.env,
  includeFile = true,
): string[] {
  const fileEnv = includeFile ? readDotEnv() : {};
  const merged = { ...fileEnv, ...envSource };
  const explicit = splitKeys(
    merged["OPENCODE_GO_KEYS"] ??
    merged["OPENCODE_GO_KEY"] ??
    merged["GO_KEYS"] ??
    merged["GO_KEY"]
  );
  const generic = splitKeys(merged["OPENCODE_KEYS"] ?? merged["OPENCODE_KEY"]);
  const autoGo = generic.filter((k) => detectUpstreamKeyTier(k) === "go");
  return Array.from(new Set([...explicit, ...autoGo]));
}
