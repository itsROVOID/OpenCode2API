import type { Protocol } from "../types/config.js";
import { V2_USER_AGENT } from "../protocol/lanes.js";
import { BUILTIN_FREE_MODELS } from "../unlimited/index.js";
import {
  formatModelEntry,
  parseModelsWithMetadata,
  type ModelMetadata,
} from "../proxy/model-metadata.js";

const DEFAULT_ZEN = "https://opencode.ai/zen";
const DEFAULT_GO = "https://opencode.ai/zen/go";
const ANONYMOUS_CREDENTIAL = "public";

export interface WorkerEnvModels {
  OPENCODE_ZEN_KEYS?: string;
  OPENCODE_GO_KEYS?: string;
  UPSTREAM_ZEN?: string;
  UPSTREAM_GO?: string;
}

const BUILTIN_METADATA: Record<string, Partial<ModelMetadata>> = {
  "stealth/crouton-alpha": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 270000,
    inputModalities: ["text", "image", "audio", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "crouton-alpha-free": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 270000,
    inputModalities: ["text", "image", "audio", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "nvidia/nemotron-3.5-super-vl:free": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text", "image", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "nemotron-3.5-super-vl-free": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text", "image", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "nvidia/nemotron-3.5-lightning:free": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "nemotron-3.5-lightning-free": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "nvidia/nemotron-3-ultra-550b-a55b:free": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "mimo-v2-pro-free": {
    contextWindow: 1048576,
    maxInput: 778576,
    maxOutput: 270000,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "glm-5.3": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "mimo-v2.6-flash-free": {
    contextWindow: 200000,
    maxInput: 168000,
    maxOutput: 32000,
    inputModalities: ["text", "image", "audio", "video"],
    toolCall: true,
    reasoning: true,
    structuredOutput: false,
  },
  "deepseek-v4.1-flash-free": {
    contextWindow: 200000,
    maxInput: 168000,
    maxOutput: 32000,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
    reasoningEfforts: ["low", "high", "max"],
  },
  "deepseek-v4.1-flash": {
    contextWindow: 1000000,
    maxInput: 872000,
    maxOutput: 128000,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "hy4-flash-free": {
    contextWindow: 200000,
    maxInput: 168000,
    maxOutput: 32000,
    inputModalities: ["text", "image"],
    toolCall: true,
    reasoning: true,
    structuredOutput: false,
  },
  "subq-savant-1.4-free": {
    contextWindow: 200000,
    maxInput: 168000,
    maxOutput: 32000,
    inputModalities: ["text", "image", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
    temperature: false,
  },
  "muse-ember-1.1-free": {
    contextWindow: 200000,
    maxInput: 168000,
    maxOutput: 32000,
    inputModalities: ["text", "image", "video", "pdf"],
    toolCall: true,
    reasoning: true,
    structuredOutput: true,
  },
  "jev-1.13-free": {
    contextWindow: 64000,
    maxInput: 60000,
    maxOutput: 4096,
    inputModalities: ["text", "image"],
    outputModalities: ["decision"],
    toolCall: false,
    reasoning: false,
    structuredOutput: true,
    temperature: false,
  },
};

export function getBuiltinMetadata(id: string): ModelMetadata {
  const custom = BUILTIN_METADATA[id] ?? {};
  return {
    contextWindow: custom.contextWindow ?? 200000,
    maxInput: custom.maxInput ?? 160000,
    maxOutput: custom.maxOutput ?? 40000,
    inputModalities: custom.inputModalities ?? ["text"],
    outputModalities: custom.outputModalities ?? ["text"],
    toolCall: custom.toolCall ?? true,
    reasoning: custom.reasoning ?? true,
    structuredOutput: custom.structuredOutput ?? true,
    ...(custom.temperature !== undefined ? { temperature: custom.temperature } : {}),
    ...(custom.reasoningEfforts !== undefined ? { reasoningEfforts: custom.reasoningEfforts } : {}),
  };
}

export async function handleWorkerModelsResponse(
  env: WorkerEnvModels,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const zenBase = env.UPSTREAM_ZEN ?? DEFAULT_ZEN;
  const goBase = env.UPSTREAM_GO ?? DEFAULT_GO;
  const zenKey = (env.OPENCODE_ZEN_KEYS ?? "").split(/[,\n]/)[0]?.trim() || ANONYMOUS_CREDENTIAL;
  const goKey = (env.OPENCODE_GO_KEYS ?? "").split(/[,\n]/)[0]?.trim() || "";

  const discoveredMap = new Map<
    string,
    { metadata: ModelMetadata; protocol: Protocol; ownedBy: string }
  >();

  const targets: Array<{ baseURL: string; key: string }> = [{ baseURL: zenBase, key: zenKey }];
  if (zenKey !== ANONYMOUS_CREDENTIAL) {
    targets.push({ baseURL: zenBase, key: ANONYMOUS_CREDENTIAL });
  }
  if (goKey !== "") {
    targets.push({ baseURL: goBase, key: goKey });
  }

  await Promise.all(
    targets.map(async ({ baseURL, key }) => {
      try {
        const res = await fetch(`${baseURL.replace(/\/+$/, "")}/v1/models`, {
          headers: {
            Authorization: `Bearer ${key}`,
            "User-Agent": V2_USER_AGENT,
            "x-opencode-client": "cli",
          },
        });
        if (res.ok) {
          const text = await res.text();
          const parsed = parseModelsWithMetadata(text, "opencode");
          for (const m of parsed.models) {
            if (!discoveredMap.has(m.id)) {
              discoveredMap.set(m.id, {
                metadata: m.metadata,
                protocol: m.protocol ?? "chat",
                ownedBy: m.ownedBy ?? (m.id.includes("/") ? "kilo" : "opencode"),
              });
            }
          }
        }
      } catch {
        // Upstream unreachable, fall back to other tiers / built-ins
      }
    }),
  );

  if (discoveredMap.size === 0) {
    for (const id of BUILTIN_FREE_MODELS) {
      if (!discoveredMap.has(id)) {
        discoveredMap.set(id, {
          metadata: getBuiltinMetadata(id),
          protocol: id.includes("crouton") ? "responses" : "chat",
          ownedBy: id.includes("/") ? "kilo" : "opencode",
        });
      }
    }
  }

  const data = Array.from(discoveredMap.entries()).map(([id, info]) =>
    formatModelEntry(id, info.metadata, info.protocol, info.ownedBy),
  );

  return new Response(`${JSON.stringify({ object: "list", data })}\n`, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}
