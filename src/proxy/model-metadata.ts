import type { Protocol } from "../types/config.js";
import { isPlainObject, sliceAt, stringAt } from "../protocol/json-util.js";
import type { ModelMetadata } from "./catalog-types.js";

export type { ModelMetadata };

export interface DiscoveredModelInfo {
  id: string;
  name?: string | undefined;
  metadata: ModelMetadata;
  protocol?: Protocol | undefined;
  ownedBy?: string | undefined;
  isFree?: boolean | undefined;
}

export interface DiscoveredModelsResult {
  models: DiscoveredModelInfo[];
  ids: string[];
}

// normalizeModalities maps MIME types and aliases to canonical modality names.
export function normalizeModalities(
  value: unknown,
  preserveNonText = false,
): string[] {
  if (!Array.isArray(value)) {
    return ["text"];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }
    const lower = item.trim().toLowerCase();
    if (lower === "") {
      continue;
    }
    let canonical = lower;
    if (
      lower.startsWith("image/") ||
      lower === "vision" ||
      lower === "image" ||
      lower === "images"
    ) {
      canonical = "image";
    } else if (lower.startsWith("audio/") || lower === "audio") {
      canonical = "audio";
    } else if (lower.startsWith("video/") || lower === "video") {
      canonical = "video";
    } else if (lower === "application/pdf" || lower === "pdf") {
      canonical = "pdf";
    } else if (lower === "text" || lower === "txt") {
      canonical = "text";
    } else if (lower === "file" || lower === "document") {
      canonical = "file";
    }
    if (!seen.has(canonical)) {
      seen.add(canonical);
      result.push(canonical);
    }
  }
  if (result.length === 0) {
    return ["text"];
  }
  if (!preserveNonText && !seen.has("text")) {
    result.unshift("text");
  }
  return result;
}

// parseMetadata reads the capability and limit fields of one model in OpenCode
// or Kilo schema.
export function parseMetadata(model: Record<string, unknown>): ModelMetadata {
  const limit = model["limit"];
  const modalities = model["modalities"];
  const architecture = model["architecture"];
  const topProvider = model["top_provider"];
  const capabilities = model["capabilities"];
  const supportedParams = Array.isArray(model["supported_parameters"])
    ? (model["supported_parameters"] as unknown[])
    : [];

  const parsed: ModelMetadata = {
    contextWindow: 0,
    maxInput: 0,
    maxOutput: 0,
    reasoning: false,
    toolCall: false,
    structuredOutput: false,
    inputModalities: ["text"],
    outputModalities: ["text"],
  };

  // Limit parsing
  if (isPlainObject(limit)) {
    parsed.contextWindow = intOrZero(limit["context"]);
    parsed.maxInput = intOrZero(limit["input"]);
    parsed.maxOutput = intOrZero(limit["output"]);
  }
  if (parsed.contextWindow === 0) {
    parsed.contextWindow =
      intOrZero(model["context_length"]) ||
      intOrZero(model["context_window"]) ||
      (isPlainObject(topProvider) ? intOrZero(topProvider["context_length"]) : 0);
  }
  if (parsed.maxOutput === 0) {
    parsed.maxOutput =
      intOrZero(model["max_output"]) ||
      intOrZero(model["max_completion_tokens"]) ||
      (isPlainObject(topProvider)
        ? intOrZero(topProvider["max_completion_tokens"])
        : 0);
  }
  if (parsed.maxInput === 0 && parsed.contextWindow > 0 && parsed.maxOutput > 0) {
    parsed.maxInput = Math.max(0, parsed.contextWindow - parsed.maxOutput);
  }

  // Modalities parsing
  if (isPlainObject(modalities)) {
    parsed.inputModalities = normalizeModalities(modalities["input"]);
    parsed.outputModalities = normalizeModalities(modalities["output"], true);
  } else if (isPlainObject(architecture)) {
    parsed.inputModalities = normalizeModalities(architecture["input_modalities"]);
    parsed.outputModalities = normalizeModalities(architecture["output_modalities"], true);
  } else if (Array.isArray(model["input_modalities"])) {
    parsed.inputModalities = normalizeModalities(model["input_modalities"]);
  } else if (isPlainObject(capabilities) && isPlainObject(capabilities["input"])) {
    const capInput = Object.entries(capabilities["input"])
      .filter(([, supported]) => supported === true)
      .map(([name]) => name);
    if (capInput.length > 0) {
      parsed.inputModalities = normalizeModalities(capInput);
    }
  }

  // Capabilities parsing
  const hasToolParam = supportedParams.some((p) => p === "tools" || p === "tool_choice");
  const hasReasoningParam = supportedParams.some((p) => p === "reasoning" || p === "include_reasoning");
  const hasStructuredParam = supportedParams.some((p) => p === "structured_outputs" || p === "response_format");

  const toolsSupported =
    isPlainObject(capabilities) &&
    isPlainObject(capabilities["tools"]) &&
    capabilities["tools"]["supported"] === true;
  const reasoningObj =
    isPlainObject(capabilities) && isPlainObject(capabilities["reasoning"])
      ? capabilities["reasoning"]
      : undefined;
  const reasoningSupported = reasoningObj?.["supported"] === true;
  const structuredSupported =
    isPlainObject(capabilities) && capabilities["structured_output"] === true;

  parsed.toolCall = model["tool_call"] === true || toolsSupported || hasToolParam;
  parsed.reasoning = model["reasoning"] === true || reasoningSupported || hasReasoningParam;
  parsed.structuredOutput =
    model["structured_output"] === true || structuredSupported || hasStructuredParam;

  if (isPlainObject(capabilities)) {
    parsed.capabilities = { ...capabilities };
    if (typeof capabilities["temperature"] === "boolean") {
      parsed.temperature = capabilities["temperature"];
    }
    if (typeof capabilities["attachment"] === "boolean") {
      parsed.attachment = capabilities["attachment"];
    }
  }
  if (parsed.temperature === undefined && typeof model["temperature"] === "boolean") {
    parsed.temperature = model["temperature"];
  }
  if (parsed.attachment === undefined && typeof model["attachment"] === "boolean") {
    parsed.attachment = model["attachment"];
  }

  const efforts = extractReasoningEfforts(reasoningObj, model["reasoning_options"]);
  if (efforts.length > 0) {
    parsed.reasoningEfforts = efforts;
  }

  copyDescriptorFields(parsed, model);

  return parsed;
}

// detectProtocolFromModel inspects model api/endpoints and returns its native protocol.
export function detectProtocolFromModel(
  model: Record<string, unknown>,
): Protocol | undefined {
  const api = model["api"];
  if (isPlainObject(api)) {
    if (isPlainObject(api["chat-completions"]) || isPlainObject(api["chat"])) return "chat";
    if (isPlainObject(api["responses"])) return "responses";
    if (isPlainObject(api["messages"])) return "anthropic";
    if (isPlainObject(api["systemone"])) return "systemone";
  }
  const typeStr = stringAt(model, "type").toLowerCase();
  if (typeStr === "chat") return "chat";
  if (typeStr === "responses") return "responses";
  if (typeStr === "messages") return "anthropic";
  if (typeStr === "systemone") return "systemone";
  return undefined;
}

const NON_LLM_MODEL_TYPES = new Set([
  "embedding",
  "embeddings",
  "video",
  "videos",
  "image",
  "images",
  "speech",
  "tts",
  "transcription",
  "transcriptions",
  "audio",
]);

function isUnsupportedNonLlmModel(model: Record<string, unknown>): boolean {
  const api = model["api"];
  if (isPlainObject(api)) {
    if (
      isPlainObject(api["chat-completions"]) ||
      isPlainObject(api["chat"]) ||
      isPlainObject(api["responses"]) ||
      isPlainObject(api["messages"]) ||
      isPlainObject(api["systemone"])
    ) {
      return false;
    }
  }
  const typeStr = stringAt(model, "type").toLowerCase();
  if (NON_LLM_MODEL_TYPES.has(typeStr)) {
    return true;
  }
  const recApi = stringAt(model, "recommended_api").toLowerCase();
  if (NON_LLM_MODEL_TYPES.has(recApi)) {
    return true;
  }
  return false;
}

function detectIsFreeFromModel(model: Record<string, unknown>): boolean | undefined {
  const cost = model["cost"];
  if (isPlainObject(cost)) {
    const text = cost["text"];
    if (isPlainObject(text) && isPlainObject(text["input"])) {
      const price = text["input"]["price"];
      if (typeof price === "number") {
        return price === 0;
      }
    }
    const input = cost["input"];
    if (typeof input === "number") {
      return input === 0;
    }
  }
  const pricing = model["pricing"];
  if (isPlainObject(pricing)) {
    const prompt = pricing["prompt"];
    if (typeof prompt === "number") return prompt === 0;
    if (typeof prompt === "string" && prompt.trim() !== "") {
      const num = Number(prompt);
      if (!Number.isNaN(num)) return num === 0;
    }
  }
  return undefined;
}

// parseModelsWithMetadata reads a /v1/models response from OpenCode or Kilo
// into rich per-model descriptors.
export function parseModelsWithMetadata(
  body: string,
  source: "opencode" | "kilo" | "auto" = "auto",
): DiscoveredModelsResult {
  let payload: unknown;
  try {
    payload = JSON.parse(body) as unknown;
  } catch {
    throw new Error("models endpoint returned invalid JSON");
  }
  const models: DiscoveredModelInfo[] = [];
  const ids: string[] = [];

  for (const raw of sliceAt(payload, "data")) {
    if (!isPlainObject(raw)) {
      continue;
    }
    const id = stringAt(raw, "id");
    if (id === "") {
      continue;
    }
    if (isUnsupportedNonLlmModel(raw)) {
      continue;
    }
    ids.push(id);
    const metadata = parseMetadata(raw);
    const protocol = detectProtocolFromModel(raw);
    const name = stringAt(raw, "name") || undefined;
    const ownedBy =
      stringAt(raw, "owned_by") ||
      (source === "kilo" || id.includes("/") ? "kilo" : "opencode");
    const isFree = detectIsFreeFromModel(raw);
    models.push({ id, name, metadata, protocol, ownedBy, isFree });
  }

  return { models, ids };
}

// formatModelEntry creates a rich OpenAI/OpenCode model descriptor carrying
// detected context window, limits, input/output modalities, and capabilities.
export function formatModelEntry(
  id: string,
  metadata: ModelMetadata,
  protocol: Protocol = "chat",
  ownedBy = "opencode",
  created: number = Math.floor(Date.now() / 1000),
): Record<string, unknown> {
  const inputModalities =
    metadata.inputModalities.length > 0 ? metadata.inputModalities : ["text"];
  const outputModalities =
    metadata.outputModalities.length > 0 ? metadata.outputModalities : ["text"];
  const hasVision = inputModalities.includes("image");
  const hasAudio = inputModalities.includes("audio");
  const hasVideo = inputModalities.includes("video");
  const hasPdf = inputModalities.includes("pdf");
  const hasFile = inputModalities.includes("file");
  const hasAttachment =
    metadata.attachment === true || hasVision || hasAudio || hasVideo || hasPdf || hasFile;

  const entry: Record<string, unknown> = {
    id,
    object: "model",
    created,
    owned_by: ownedBy,
  };

  if (metadata.contextWindow > 0) {
    entry["context_window"] = metadata.contextWindow;
    entry["context_length"] = metadata.contextWindow;
  }
  if (metadata.maxInput > 0) entry["max_input"] = metadata.maxInput;
  if (metadata.maxOutput > 0) {
    entry["max_output"] = metadata.maxOutput;
    entry["max_completion_tokens"] = metadata.maxOutput;
  }

  entry["limit"] = {
    context: metadata.contextWindow,
    input: metadata.maxInput,
    output: metadata.maxOutput,
  };

  entry["modalities"] = {
    input: inputModalities,
    output: outputModalities,
  };
  entry["input_modalities"] = inputModalities;
  entry["output_modalities"] = outputModalities;

  entry["architecture"] = {
    modality: `${inputModalities.join("+")}->${outputModalities.join("+")}`,
    input_modalities: inputModalities,
    output_modalities: outputModalities,
    tokenizer: "Other",
  };

  const baseCaps = isPlainObject(metadata.capabilities)
    ? metadata.capabilities
    : {};
  const baseTools = isPlainObject(baseCaps["tools"]) ? baseCaps["tools"] : {};
  const baseReasoning = isPlainObject(baseCaps["reasoning"])
    ? baseCaps["reasoning"]
    : {};
  const capabilitiesObj: Record<string, unknown> = {
    ...baseCaps,
    tools: { ...baseTools, supported: metadata.toolCall },
    reasoning: { ...baseReasoning, supported: metadata.reasoning },
    structured_output: metadata.structuredOutput,
    temperature: metadata.temperature ?? true,
    attachment: hasAttachment,
    input: {
      text: inputModalities.includes("text"),
      image: hasVision,
      audio: hasAudio,
      video: hasVideo,
      pdf: hasPdf,
      ...(hasFile ? { file: true } : {}),
    },
    output: Object.fromEntries(outputModalities.map((m) => [m, true])),
  };
  entry["capabilities"] = capabilitiesObj;

  if (metadata.reasoning) {
    entry["reasoning"] = true;
    entry["supports_reasoning"] = true;
    entry["reasoning_efforts"] =
      metadata.reasoningEfforts && metadata.reasoningEfforts.length > 0
        ? metadata.reasoningEfforts
        : ["minimal", "low", "medium", "high", "xhigh", "max"];
  }
  if (metadata.toolCall) entry["tool_call"] = true;
  if (metadata.structuredOutput) entry["structured_output"] = true;
  if (hasVision) {
    entry["vision"] = true;
    entry["supports_images"] = true;
  }
  if (hasAttachment) entry["attachment"] = true;

  applyDescriptorFields(entry, metadata);

  entry["native_protocol"] = protocol;
  entry["supported_endpoints"] = [
    "/v1/chat/completions",
    "/v1/responses",
    "/v1/messages",
  ];

  return entry;
}

function extractReasoningEfforts(
  reasoningObj: Record<string, unknown> | undefined,
  reasoningOptions: unknown,
): string[] {
  const fromCap = reasoningObj?.["effort"];
  if (Array.isArray(fromCap)) {
    return fromCap.filter((v): v is string => typeof v === "string" && v !== "");
  }
  if (Array.isArray(reasoningOptions)) {
    for (const opt of reasoningOptions) {
      if (isPlainObject(opt) && opt["type"] === "effort" && Array.isArray(opt["values"])) {
        return opt["values"].filter((v): v is string => typeof v === "string" && v !== "");
      }
    }
  }
  return [];
}

function copyDescriptorFields(target: ModelMetadata, model: Record<string, unknown>): void {
  const strMap: Array<[keyof ModelMetadata, string]> = [
    ["name", "name"],
    ["description", "description"],
    ["family", "family"],
    ["canonicalId", "canonical_id"],
    ["knowledge", "knowledge"],
    ["releaseDate", "release_date"],
    ["lastUpdated", "last_updated"],
    ["recommendedApi", "recommended_api"],
    ["type", "type"],
    ["status", "status"],
  ];
  for (const [dest, src] of strMap) {
    const val = stringAt(model, src);
    if (val !== "") {
      (target as unknown as Record<string, unknown>)[dest] = val;
    }
  }
  if (!target.canonicalId) {
    const alt = stringAt(model, "canonical_model_id");
    if (alt !== "") target.canonicalId = alt;
  }
  if (typeof model["open_weights"] === "boolean") target.openWeights = model["open_weights"];
  if (isPlainObject(model["cost"])) target.cost = model["cost"];
  if (isPlainObject(model["api"])) target.api = model["api"];
  if (model["interleaved"] !== undefined) target.interleaved = model["interleaved"];
}

function applyDescriptorFields(entry: Record<string, unknown>, metadata: ModelMetadata): void {
  if (metadata.name) entry["name"] = metadata.name;
  if (metadata.description) entry["description"] = metadata.description;
  if (metadata.family) entry["family"] = metadata.family;
  if (metadata.canonicalId) entry["canonical_id"] = metadata.canonicalId;
  if (typeof metadata.openWeights === "boolean") entry["open_weights"] = metadata.openWeights;
  if (metadata.knowledge) entry["knowledge"] = metadata.knowledge;
  if (metadata.releaseDate) entry["release_date"] = metadata.releaseDate;
  if (metadata.lastUpdated) entry["last_updated"] = metadata.lastUpdated;
  if (metadata.cost) entry["cost"] = metadata.cost;
  if (metadata.api) entry["api"] = metadata.api;
  if (metadata.recommendedApi) entry["recommended_api"] = metadata.recommendedApi;
  if (metadata.type) entry["type"] = metadata.type;
  if (metadata.status) entry["status"] = metadata.status;
  if (metadata.interleaved !== undefined) entry["interleaved"] = metadata.interleaved;
}

function intOrZero(value: unknown): number {
  return typeof value === "number" ? Math.trunc(value) : 0;
}
