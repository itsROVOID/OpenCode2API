import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseModelsWithMetadata,
  formatModelEntry,
} from "../src/proxy/model-metadata.js";
import { ModelCatalog } from "../src/proxy/model-catalog.js";
import {
  hasMultimodalContent,
  kiloFallbackChain,
} from "../src/unlimited/kilo.js";
import { collectCandidates } from "../src/worker/unlimited-candidates.js";
import { forwardWithUnlimitedGuard } from "../src/worker/unlimited.js";

const SAMPLE_IDS = {
  session: "ses_012345678901234567890123",
  request: "req_012345678901234567890123",
  message: "msg_012345678901234567890123",
  project: "0123456789abcdef0123456789abcdef01234567",
  parentSession: "",
};

describe("Multimodal routing & fallback regression tests", () => {
  it("hasMultimodalContent detects image, audio, video, and file parts across Chat, Responses, and Anthropic payloads", () => {
    assert.equal(
      hasMultimodalContent({
        model: "deepseek-v4.1-flash-free",
        messages: [{ role: "user", content: "hello" }],
      }),
      false,
    );

    // Chat Completions image_url
    assert.equal(
      hasMultimodalContent({
        model: "deepseek-v4.1-flash-free",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "describe this" },
              { type: "image_url", image_url: { url: "data:image/png;base64,iVBORw0KGgo=" } },
            ],
          },
        ],
      }),
      true,
    );

    // Responses API input_image
    assert.equal(
      hasMultimodalContent({
        model: "subq-savant-1.4-free",
        input: [
          {
            type: "message",
            role: "user",
            content: [
              { type: "input_text", text: "inspect" },
              { type: "input_image", image_url: "data:image/png;base64,AAAA" },
            ],
          },
        ],
      }),
      true,
    );

    // Anthropic Messages image inside tool_result
    assert.equal(
      hasMultimodalContent({
        model: "claude-sonnet-4-6",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "tool_result",
                tool_use_id: "call_1",
                content: [
                  {
                    type: "image",
                    source: { type: "base64", media_type: "image/png", data: "AAAA" },
                  },
                ],
              },
            ],
          },
        ],
      }),
      true,
    );
  });

  it("kiloFallbackChain is empty because the Kilo fallback was removed", () => {
    assert.deepEqual(kiloFallbackChain("auto", true), []);
    assert.deepEqual(kiloFallbackChain("auto"), []);
  });

  it("collectCandidates keeps a single OpenCode provider chain without Kilo candidates", () => {
    const candidates = collectCandidates(
      { UPSTREAM_ANONYMOUS: "https://opencode.ai/inference" },
      "deepseek-v4.1-flash-free",
      true,
    );
    assert.ok(candidates.length > 0);
    for (const candidate of candidates) {
      assert.equal(candidate.kind, "opencode");
      assert.equal(candidate.baseURL.includes("kilo.ai"), false);
    }
  });

  it("collectCandidates resolves multimodal group alias requests to OpenCode free models only", () => {
    const candidates = collectCandidates(
      { UPSTREAM_ANONYMOUS: "https://opencode.ai/inference" },
      "auto",
      true,
    );
    assert.ok(candidates.length > 0);
    assert.ok(candidates.every((c) => c.kind === "opencode"));
    const overrides = candidates.map((c) => c.modelOverride);
    assert.equal(overrides.includes("beam-free"), true);
    assert.equal(overrides.includes("stealth/crouton-alpha"), false);
    assert.equal(overrides.includes("nvidia/nemotron-3.5-lightning:free"), false);
    assert.equal(overrides.includes("cohere/north-mini-code:free"), false);
  });

  it("forwardWithUnlimitedGuard routes multimodal requests over OpenCode only", async () => {
    const triedModels: string[] = [];
    const mockFetch: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
      triedModels.push(String(body.model ?? ""));
      return new Response(
        JSON.stringify({
          id: "chatcmpl-mm",
          object: "chat.completion",
          choices: [{ message: { role: "assistant", content: "saw image" } }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const res = await forwardWithUnlimitedGuard(
      { UPSTREAM_ANONYMOUS: "https://opencode.ai/inference" },
      "chat",
      {
        model: "auto",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "use Rich Text table" },
              { type: "image_url", image_url: { url: "data:image/png;base64,iVBORw0KGgo=" } },
            ],
          },
        ],
      },
      SAMPLE_IDS,
      {},
      mockFetch,
    );

    assert.equal(res.status, 200);
    assert.equal(triedModels.includes("beam-free"), true);
    assert.equal(triedModels.includes("stealth/crouton-alpha"), false);
    assert.equal(triedModels.includes("nvidia/nemotron-3.5-lightning:free"), false);
    assert.equal(triedModels.includes("cohere/north-mini-code:free"), false);
  });
});

describe("OpenCode model capabilities fidelity", () => {
  it("preserves exact temperature, reasoning efforts, extra capabilities, output modalities, and descriptor fields", () => {
    const rawJson = JSON.stringify({
      data: [
        {
          id: "deepseek-v4.1-flash-free",
          name: "DeepSeek V4.1 Flash 1214 Free",
          canonical_id: "deepseek/deepseek-v4.1-flash-1214",
          type: "chat",
          description: "Improved long-horizon agentic tasks",
          family: "deepseek-flash-free",
          open_weights: true,
          knowledge: "2025-05",
          release_date: "2026-12-14",
          last_updated: "2026-12-14",
          modalities: {
            input: ["text", "image/jpeg", "image/png", "image/gif", "image/webp"],
            output: ["text"],
          },
          capabilities: {
            tools: { supported: true },
            reasoning: {
              supported: true,
              toggle: true,
              effort: ["low", "high", "max"],
            },
            structured_output: true,
            temperature: false,
            top_p: true,
            top_k: true,
            system_updates: true,
            effort_updates: false,
          },
          limit: { context: 200000, output: 32000 },
          cost: { text: { input: { price: 0 }, output: { price: 0 } } },
          recommended_api: "chat-completions",
          api: { "chat-completions": { base_url: "https://opencode.ai/inference/openai/v1" } },
        },
        {
          id: "jev-1.13-free",
          type: "decision",
          modalities: {
            input: ["text", "image/png", "image/jpeg"],
            output: ["decision"],
          },
          capabilities: {
            tools: { supported: false },
            reasoning: { supported: false },
            structured_output: true,
            temperature: false,
          },
          limit: { context: 64000, output: 4096 },
          api: { systemone: {} },
        },
      ],
    });

    const parsed = parseModelsWithMetadata(rawJson, "opencode");
    const ds = parsed.models[0]!;
    const entry = formatModelEntry(ds.id, ds.metadata, ds.protocol, ds.ownedBy);

    const caps = entry["capabilities"] as Record<string, unknown>;
    assert.equal(caps["temperature"], false, "must preserve temperature: false");
    assert.equal(caps["top_p"], true, "must preserve top_p");
    assert.equal(caps["top_k"], true, "must preserve top_k");
    assert.equal(caps["system_updates"], true, "must preserve system_updates");
    assert.equal(caps["effort_updates"], false, "must preserve effort_updates");
    assert.deepEqual(entry["reasoning_efforts"], ["low", "high", "max"]);
    assert.equal(entry["name"], "DeepSeek V4.1 Flash 1214 Free");
    assert.equal(entry["canonical_id"], "deepseek/deepseek-v4.1-flash-1214");
    assert.equal(entry["family"], "deepseek-flash-free");
    assert.equal(entry["open_weights"], true);
    assert.equal(entry["recommended_api"], "chat-completions");
    assert.deepEqual(entry["output_modalities"], ["text"]);

    const jev = parsed.models[1]!;
    assert.deepEqual(jev.metadata.outputModalities, ["decision"]);
    assert.deepEqual(jev.metadata.inputModalities, ["text", "image"]);
  });

  it("ModelCatalog.applyCapabilities merges rather than wiping richer /v1/models metadata", () => {
    const catalog = new ModelCatalog({ prefer: "zen", protocols: {}, freeOnly: false });
    catalog.applyTier("zen", ["mimo-v2.6-flash-free"]);
    catalog.applyMetadata(
      "zen",
      "mimo-v2.6-flash-free",
      {
        contextWindow: 200000,
        maxInput: 168000,
        maxOutput: 32000,
        reasoning: true,
        toolCall: true,
        structuredOutput: true,
        inputModalities: ["text", "image", "audio", "video"],
        outputModalities: ["text"],
        temperature: false,
      },
      "chat",
    );
    // Simulate a sparser api.json entry missing audio/video and structuredOutput
    catalog.applyCapabilities({
      protocols: { zen: { "mimo-v2.6-flash-free": "chat" }, go: {} },
      unsupported: { zen: {}, go: {} },
      metadata: {
        zen: {
          "mimo-v2.6-flash-free": {
            contextWindow: 200000,
            maxInput: 0,
            maxOutput: 32000,
            reasoning: true,
            toolCall: true,
            structuredOutput: false,
            inputModalities: ["text", "image"],
            outputModalities: ["text"],
          },
        },
        go: {},
      },
    });

    const meta = catalog.metadataForTier("mimo-v2.6-flash-free", "zen");
    assert.deepEqual(meta.inputModalities, ["text", "image", "audio", "video"]);
    assert.equal(meta.maxInput, 168000);
    assert.equal(meta.structuredOutput, true);
    assert.equal(meta.temperature, false);
  });
});
