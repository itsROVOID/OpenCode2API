import type { Protocol } from "../types/config.js";
import { collapseStream } from "../protocol/collapse.js";
import { convertRequest } from "../protocol/convert.js";
import { V2_USER_AGENT } from "../protocol/lanes.js";
import { convertResponse, renameResponseTool } from "../protocol/response.js";
import { V1_READ_TOOL } from "../protocol/tools.js";
import type { UpstreamRequest } from "../protocol/upstream-request.js";

export const KILO_GATEWAY_BASE = "https://api.kilo.ai/api/gateway";
export const KILO_ANONYMOUS_TOKEN = "anonymous";

// Built-in free models across OpenCode Zen v2.2.5 and Kilo Free Gateway.
export const BUILTIN_FREE_MODELS = [
  "beam-free",
  "deepseek-v4.1-flash-free",
  "glm-5.3-flash-free",
  "mimo-v2.6-flash-free",
  "mimo-v2-pro-free",
  "nemotron-3.5-super-vl-free",
  "nemotron-3.5-lightning-free",
  "flint-40b-free",
  "big-pickle",
  "crouton-alpha-free",
  "iceman-free",
  "inkling-2-small-free",
  "kilo-auto/free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "cohere/north-mini-code:free",
  "dots-studio/dots-3-note-preview:free",
  "stealth/crouton-alpha",
  "stealth/glyph-cluster",
  "liquid/lfm-3-1.7b:free",
  "openrouter/free",
] as const;

const KILO_DEFAULT_CHAIN = [
  "stealth/crouton-alpha",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "dots-studio/dots-3-note-preview:free",
  "kilo-auto/free",
  "cohere/north-mini-code:free",
  "stealth/glyph-cluster",
  "openrouter/free",
] as const;

const KILO_MULTIMODAL_MODELS = new Set<string>([
  "stealth/crouton-alpha",
  "nvidia/nemotron-3.5-super-vl:free",
  "openrouter/free",
]);

const KILO_MULTIMODAL_CHAIN = [
  "stealth/crouton-alpha",
  "nvidia/nemotron-3.5-super-vl:free",
  "openrouter/free",
] as const;

const MULTIMODAL_PART_TYPES = new Set<string>([
  "image_url",
  "input_image",
  "image",
  "input_audio",
  "audio",
  "video_url",
  "input_video",
  "video",
  "file",
  "input_file",
  "document",
]);

function containsMultimodalPart(value: unknown): boolean {
  if (!Array.isArray(value)) {
    return false;
  }
  for (const item of value) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const rec = item as Record<string, unknown>;
    const type = typeof rec["type"] === "string" ? rec["type"].toLowerCase() : "";
    if (MULTIMODAL_PART_TYPES.has(type)) {
      return true;
    }
    if (type === "tool_result" && containsMultimodalPart(rec["content"])) {
      return true;
    }
    if (containsMultimodalPart(rec["content"])) {
      return true;
    }
  }
  return false;
}

// hasMultimodalContent reports whether a Chat, Responses, or Anthropic request
// payload carries non-text media parts (images, audio, video, or files).
export function hasMultimodalContent(payload: Record<string, unknown>): boolean {
  if (containsMultimodalPart(payload["messages"])) {
    return true;
  }
  if (containsMultimodalPart(payload["input"])) {
    return true;
  }
  return false;
}

const KILO_EQUIVALENTS: Readonly<Record<string, string>> = {
  "beam-free": "stealth/crouton-alpha",
  "reflection/beam-free": "stealth/crouton-alpha",
  "nemotron-3.5-lightning-free": "nvidia/nemotron-3.5-lightning:free",
  "nemotron-3.5-super-vl-free": "nvidia/nemotron-3.5-super-vl:free",
  "nemotron-3-super-free": "nvidia/nemotron-3.5-super-vl:free",
  "nemotron-3-ultra-free": "nvidia/nemotron-3-ultra-550b-a55b:free",
  "crouton-alpha-free": "stealth/crouton-alpha",
  "flint-40b-free": "openrouter/free",
  "deepseek-v4.1-flash-free": "stealth/crouton-alpha",
  "deepseek-v4.1-flash": "stealth/crouton-alpha",
  "north-mini-code-free": "cohere/north-mini-code:free",
  "glm-5.3-flash-free": "stealth/crouton-alpha",
  "glm-5.3": "stealth/crouton-alpha",
  "glm-5-free": "stealth/crouton-alpha",
  "mimo-v2.6-flash-free": "stealth/crouton-alpha",
  "mimo-v2-pro-free": "stealth/crouton-alpha",
  "mimo-v2-omni-free": "stealth/crouton-alpha",
  "minimax-m2.5-free": "stealth/crouton-alpha",
  "minimax-m2.5": "stealth/crouton-alpha",
  "big-pickle": "stealth/crouton-alpha",
  "auto": "stealth/crouton-alpha",
  "main": "stealth/crouton-alpha",
  "fast": "stealth/crouton-alpha",
  "sota": "stealth/crouton-alpha",
  "sweet": "stealth/crouton-alpha",
  "deep": "stealth/crouton-alpha",
  "code": "cohere/north-mini-code:free",
  "vision": "nvidia/nemotron-3.5-super-vl:free",
  "vl": "nvidia/nemotron-3.5-super-vl:free",
};

const OPENCODE_FREE_EQUIVALENTS: Readonly<Record<string, string>> = {
  "glm-5-free": "glm-5.3-flash-free",
  "nemotron-3-super-free": "nemotron-3.5-super-vl-free",
  "minimax-m2.5-free": "beam-free",
  "minimax-m2.5": "beam-free",
  "kimi-k2.5-free": "beam-free",
  "qwen3.6-plus-free": "beam-free",
  "auto": "beam-free",
  "main": "beam-free",
  "fast": "beam-free",
  "sota": "beam-free",
  "sweet": "beam-free",
  "deep": "deepseek-v4.1-flash-free",
  "code": "deepseek-v4.1-flash-free",
  "vision": "nemotron-3.5-super-vl-free",
  "vl": "nemotron-3.5-super-vl-free",
  "reflection/beam-free": "beam-free",
  "nvidia/nemotron-3.5-lightning:free": "nemotron-3.5-lightning-free",
  "nvidia/nemotron-3.5-super-vl:free": "nemotron-3.5-super-vl-free",
  "stealth/crouton-alpha": "crouton-alpha-free",
};

function stripModelDecorators(raw: string): string {
  let base = raw.trim();
  const parenIndex = base.lastIndexOf("(");
  if (parenIndex > 0 && base.endsWith(")")) {
    base = base.slice(0, parenIndex).trim();
  }
  if (base.startsWith("opencode/")) {
    return base.slice("opencode/".length);
  }
  if (base.startsWith("kilo/")) {
    return base.slice("kilo/".length);
  }
  return base;
}

// isKiloModelId reports whether a model ID natively targets the Kilo Free Gateway.
export function isKiloModelId(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.startsWith("kilo/")) {
    return true;
  }
  const clean = stripModelDecorators(trimmed);
  return clean.includes("/") || clean.endsWith(":free");
}

// isGroupAlias reports whether a model ID is a virtual group or routing alias.
export function isGroupAlias(raw: string): boolean {
  const clean = stripModelDecorators(raw).toLowerCase();
  return (
    clean === "" ||
    clean === "sota" ||
    clean === "sweet" ||
    clean === "auto" ||
    clean === "main" ||
    clean === "fast"
  );
}

// resolveOpenCodeFreeModel maps aliases and retired v1 free model IDs onto
// active OpenCode Zen v2.2.5 free model IDs.
export function resolveOpenCodeFreeModel(raw: string): string {
  const clean = stripModelDecorators(raw);
  return OPENCODE_FREE_EQUIVALENTS[clean] ?? clean;
}

// kiloFallbackChain returns the ordered list of Kilo Free Gateway model IDs
// to try when failing over from an OpenCode Zen quota wall.
export function kiloFallbackChain(
  raw: string,
  requireMultimodal = false,
): string[] {
  const clean = stripModelDecorators(raw);
  const chain: string[] = [];
  if (isKiloModelId(raw)) {
    if (!requireMultimodal || KILO_MULTIMODAL_MODELS.has(clean)) {
      chain.push(clean);
    }
  } else {
    const mapped = KILO_EQUIVALENTS[clean];
    if (
      mapped !== undefined &&
      (!requireMultimodal || KILO_MULTIMODAL_MODELS.has(mapped))
    ) {
      chain.push(mapped);
    }
  }
  if (isGroupAlias(clean) || clean === "" || clean in KILO_EQUIVALENTS) {
    const pool = requireMultimodal ? KILO_MULTIMODAL_CHAIN : KILO_DEFAULT_CHAIN;
    for (const fallback of pool) {
      if (!chain.includes(fallback)) {
        chain.push(fallback);
      }
    }
  }
  return chain;
}

// buildKiloUpstreamRequest formats an OpenAI-compatible request for the
// Kilo Gateway (using an explicit API key when provided, or the anonymous token).
export function buildKiloUpstreamRequest(
  kiloModel: string,
  protocol: Protocol,
  payload: Record<string, unknown>,
  stream: boolean,
  baseURL: string = KILO_GATEWAY_BASE,
  apiKey: string = KILO_ANONYMOUS_TOKEN,
): UpstreamRequest {
  const converted =
    protocol === "chat" || protocol === "systemone"
      ? { ...payload }
      : convertRequest(protocol, "chat", payload);
  const bodyObj: Record<string, unknown> = {
    ...converted,
    model: kiloModel,
    stream,
  };
  const headers = new Headers({
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    Accept: stream ? "text/event-stream" : "application/json",
    "User-Agent": V2_USER_AGENT,
  });
  const url = `${baseURL.replace(/\/+$/, "")}/v1/chat/completions`;
  return {
    url,
    headers,
    body: JSON.stringify(bodyObj),
  };
}

// normalizeUnlimitedResponse collapses SSE to JSON when the client requested
// stream: false and converts protocol shapes when served via a fallback lane.
export async function normalizeUnlimitedResponse(
  response: Response,
  upstreamProtocol: Protocol,
  clientProtocol: Protocol,
  requestedModel: string,
  alias: string,
  clientWantsStream: boolean,
): Promise<Response> {
  if (clientWantsStream) {
    return response;
  }
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trimStart();
  const isSSE =
    contentType.includes("text/event-stream") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("event:");
  let jsonText = rawText;
  if (isSSE) {
    const bytes = new TextEncoder().encode(`${rawText}\n\n`);
    const stream = {
      async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        yield bytes;
      },
    };
    jsonText = await collapseStream(stream, upstreamProtocol, requestedModel);
  }
  if (alias !== "") {
    jsonText = renameResponseTool(jsonText, upstreamProtocol, V1_READ_TOOL, alias);
  }
  if (upstreamProtocol !== clientProtocol) {
    jsonText = convertResponse(upstreamProtocol, clientProtocol, jsonText);
  }
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "application/json");
  return new Response(jsonText, { status: response.status, headers });
}
