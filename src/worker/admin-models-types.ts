import type { Protocol } from "../types/config.js";
import {
  parseModelsWithMetadata,
  type ModelMetadata,
  type DiscoveredModelsResult,
} from "../proxy/model-metadata.js";
import { V2_USER_AGENT } from "../protocol/lanes.js";

export interface DiscoveredModelEntry {
  id: string;
  name?: string | undefined;
  model: string;
  tier: "zen" | "go" | "kilo" | "";
  protocol: Protocol;
  native_protocol: Protocol;
  nativeProtocol: Protocol;
  protocol_source: string;
  protocolSource: string;
  availableZen: boolean;
  availableGo: boolean;
  anonymous: boolean;
  route_error: string;
  routeError: string;
  provider: string;
  context_window: number;
  context_length: number;
  input_modalities: string[];
  output_modalities: string[];
  tool_call: boolean;
  reasoning: boolean;
  structured_output: boolean;
  metadata: ModelMetadata;
}

export interface CatalogStats {
  zen: number;
  go: number;
  total: number;
  exposed: number;
  stale: boolean;
}

export function resolveProviderName(id: string): string {
  const m = id.toLowerCase();
  if (m.startsWith("claude") || m.includes("anthropic")) return "Anthropic";
  if (m.startsWith("gpt") || m.startsWith("o1") || m.startsWith("o3") || m.startsWith("o4"))
    return "OpenAI";
  if (m.startsWith("gemini")) return "Google";
  if (m.startsWith("deepseek")) return "DeepSeek";
  if (m.startsWith("mistral") || m.startsWith("codestral")) return "Mistral";
  if (m.startsWith("qwen")) return "Qwen";
  if (m.startsWith("llama")) return "Meta";
  if (m.startsWith("grok")) return "xAI";
  if (m.startsWith("glm") || m.startsWith("kimi")) return "OpenCode";
  return id.includes("/") ? "Kilo" : "OpenCode";
}

export async function fetchTierModels(
  baseURL: string,
  key: string,
): Promise<DiscoveredModelsResult> {
  const url = `${baseURL.replace(/\/+$/, "")}/v1/models`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${key}`,
      "User-Agent": V2_USER_AGENT,
      "x-opencode-client": "cli",
    },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`Upstream returned ${res.status}`);
  }
  const text = await res.text();
  return parseModelsWithMetadata(text, "opencode");
}
