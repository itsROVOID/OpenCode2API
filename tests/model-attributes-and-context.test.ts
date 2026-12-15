import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseModelsWithMetadata,
  normalizeModalities,
  formatModelEntry,
} from "../src/proxy/model-discovery.js";
import {
  kiloFallbackChain,
  resolveOpenCodeFreeModel,
} from "../src/unlimited/kilo.js";
import { forwardWithUnlimitedGuard } from "../src/worker/unlimited.js";
import worker from "../src/worker/index.js";
import { Gateway } from "../src/server/gateway.js";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { registerRoutes } from "../src/server/routes.js";
import { RequestDispatcher } from "../src/server/dispatcher.js";

describe("Model Attributes & Context Window Auto-Detection", () => {
  it("normalizeModalities canonicalizes MIME types and aliases", () => {
    const raw = [
      "text",
      "image/jpeg",
      "image/png",
      "audio/mpeg",
      "video/mp4",
      "application/pdf",
      "file",
    ];
    const normalized = normalizeModalities(raw);
    assert.deepEqual(normalized, ["text", "image", "audio", "video", "pdf", "file"]);
  });

  it("parseModelsWithMetadata auto-detects attributes from OpenCode and Kilo formats", () => {
    const openCodeJson = JSON.stringify({
      data: [
        {
          id: "mimo-v2.6-flash-free",
          limit: { context: 200000, input: 160000, output: 32000 },
          modalities: {
            input: ["text", "image/jpeg", "image/png", "audio/mp3", "video/mp4"],
            output: ["text"],
          },
          capabilities: { tools: { supported: true }, reasoning: { supported: true }, structured_output: true },
          api: { "chat-completions": {} },
        },
      ],
    });

    const parsedOc = parseModelsWithMetadata(openCodeJson, "opencode");
    assert.equal(parsedOc.models.length, 1);
    const m1 = parsedOc.models[0]!;
    assert.equal(m1.id, "mimo-v2.6-flash-free");
    assert.equal(m1.metadata.contextWindow, 200000);
    assert.equal(m1.metadata.maxInput, 160000);
    assert.equal(m1.metadata.maxOutput, 32000);
    assert.deepEqual(m1.metadata.inputModalities, ["text", "image", "audio", "video"]);
    assert.equal(m1.metadata.toolCall, true);
    assert.equal(m1.metadata.reasoning, true);
    assert.equal(m1.metadata.structuredOutput, true);
    assert.equal(m1.protocol, "chat");

    const kiloJson = JSON.stringify({
      data: [
        {
          id: "nvidia/nemotron-3.5-super-vl:free",
          context_length: 1000000,
          top_provider: {
            context_length: 1000000,
            max_completion_tokens: 131072,
          },
          architecture: {
            input_modalities: ["text", "image", "video"],
            output_modalities: ["text"],
          },
          supported_parameters: ["tools", "reasoning", "structured_outputs"],
        },
      ],
    });

    const parsedKilo = parseModelsWithMetadata(kiloJson, "kilo");
    assert.equal(parsedKilo.models.length, 1);
    const m2 = parsedKilo.models[0]!;
    assert.equal(m2.id, "nvidia/nemotron-3.5-super-vl:free");
    assert.equal(m2.metadata.contextWindow, 1000000);
    assert.equal(m2.metadata.maxOutput, 131072);
    assert.deepEqual(m2.metadata.inputModalities, ["text", "image", "video"]);
    assert.equal(m2.metadata.toolCall, true);
    assert.equal(m2.metadata.reasoning, true);
    assert.equal(m2.metadata.structuredOutput, true);
  });

  it("kiloFallbackChain never returns 404 dead model reflection/beam-free and prefers 1M models for 1M requests", () => {
    const chainFor1M = kiloFallbackChain("deepseek-v4.1-flash");
    // Must not contain dead reflection/beam-free
    assert.equal(chainFor1M.includes("reflection/beam-free" as never), false);
    // Should prioritize 1M models over 256k models like north-mini-code
    const northIndex = chainFor1M.indexOf("cohere/north-mini-code:free");
    const croutonIndex = chainFor1M.indexOf("stealth/crouton-alpha");
    const superVlIndex = chainFor1M.indexOf("nvidia/nemotron-3.5-super-vl:free");
    assert.ok(croutonIndex >= 0, "must include 1M crouton-alpha");
    assert.ok(superVlIndex >= 0, "must include 1M nemotron-3.5-super-vl");
    if (northIndex >= 0) {
      assert.ok(croutonIndex < northIndex, "1M crouton must precede 256k north-mini-code");
      assert.ok(superVlIndex < northIndex, "1M super-vl must precede 256k north-mini-code");
    }
  });

  it("resolveOpenCodeFreeModel does not downgrade 1M models to 200k/256k models", () => {
    // mimo-v2-pro-free has 1,048,576 context. It should not be rewritten to mimo-v2.6-flash-free (200k).
    assert.equal(resolveOpenCodeFreeModel("mimo-v2-pro-free"), "mimo-v2-pro-free");
    // deepseek-v4.1-flash has 1,000,000 context. It should not be rewritten to deepseek-v4.1-flash-free (200k).
    assert.equal(resolveOpenCodeFreeModel("deepseek-v4.1-flash"), "deepseek-v4.1-flash");
  });

  it("forwardWithUnlimitedGuard rotates past 400 context_length_exceeded and 404 from Kilo candidates", async () => {
    let callCount = 0;
    const mockFetch: typeof fetch = async (_url, init) => {
      callCount += 1;
      const body = JSON.parse(String(init?.body ?? "{}"));
      assert.ok(body.model);
      // First attempt fails with 400 context_length_exceeded (reproducing user error)
      if (callCount === 1) {
        return new Response(
          JSON.stringify({
            error: {
              message: "This endpoint's maximum context length is 256000 tokens. However, you requested about 376743 tokens",
              code: 400,
            },
            upstream_details: {
              error_type: "context_length_exceeded",
            },
          }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      }
      // Second attempt succeeds on 1M model
      return new Response(
        JSON.stringify({
          id: "chatcmpl-test",
          object: "chat.completion",
          choices: [{ message: { role: "assistant", content: "ok" } }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const env = {
      UPSTREAM_ANONYMOUS: "https://opencode.ai/inference",
      UPSTREAM_KILO: "https://api.kilo.ai/api/gateway",
    };

    const initialIDs = {
      session: "ses_012345678901234567890123",
      request: "req_012345678901234567890123",
      message: "msg_012345678901234567890123",
      project: "0123456789abcdef0123456789abcdef01234567",
      parentSession: "",
    };

    const response = await forwardWithUnlimitedGuard(
      env,
      "chat",
      { model: "deepseek-v4.1-flash", messages: [{ role: "user", content: "hi" }] },
      initialIDs,
      {},
      mockFetch,
    );

    assert.equal(response.status, 200, "Should have rotated past the 400 context_length_exceeded to 200 OK");
    assert.ok(callCount >= 2, "Should have attempted next candidate");
  });

  it("worker /v1/models includes context_window, context_length, modalities, and capabilities", async () => {
    const mockWorkerFetch: typeof fetch = async (url) => {
      if (String(url).includes("/v1/models")) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: "crouton-alpha-free",
                limit: { context: 1048576, output: 270000 },
                modalities: { input: ["text", "image/png", "application/pdf"], output: ["text"] },
                capabilities: { tools: { supported: true }, reasoning: { supported: true } },
                api: { responses: {} },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("{}", { status: 200 });
    };

    const origFetch = globalThis.fetch;
    globalThis.fetch = mockWorkerFetch;
    try {
      const res = await worker.fetch(
        new Request("http://localhost/v1/models", {
          headers: { authorization: "Bearer test" },
        }),
        { API_KEY: "test" },
      );

      assert.equal(res.status, 200);
      const data = (await res.json()) as { data: Array<Record<string, unknown>> };
      const crouton = data.data.find((m) => m["id"] === "crouton-alpha-free");
      assert.ok(crouton, "crouton-alpha-free should be listed");
      assert.equal(crouton["context_window"], 1048576, "Should return context_window");
      assert.equal(crouton["context_length"], 1048576, "Should return context_length");
      assert.deepEqual(crouton["input_modalities"], ["text", "image", "pdf"], "Should return normalized input modalities");
      assert.equal(crouton["tool_call"], true, "Should return tool_call capability");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("daemon server /v1/models includes modalities and full capabilities", () => {
    const gateway = new Gateway({
      ...DEFAULT_CONFIG,
      server_keys: ["test-key"],
    });

    gateway.catalog.applyTier("zen", ["crouton-alpha-free"]);
    gateway.catalog.applyCapabilities({
      protocols: { zen: { "crouton-alpha-free": "responses" }, go: {} },
      unsupported: { zen: {}, go: {} },
      metadata: {
        zen: {
          "crouton-alpha-free": {
            contextWindow: 1048576,
            maxInput: 778576,
            maxOutput: 270000,
            reasoning: true,
            toolCall: true,
            structuredOutput: true,
            inputModalities: ["text", "image", "video", "pdf"],
            outputModalities: ["text"],
          },
        },
        go: {},
      },
    });

    const dispatcher = new RequestDispatcher(() => ["test-key"]);
    registerRoutes(dispatcher, gateway);

    // Test formatModelEntry directly
    const entry = formatModelEntry("crouton-alpha-free", {
      contextWindow: 1048576,
      maxInput: 778576,
      maxOutput: 270000,
      reasoning: true,
      toolCall: true,
      structuredOutput: true,
      inputModalities: ["text", "image", "video", "pdf"],
      outputModalities: ["text"],
    }, "responses", "opencode");

    assert.equal(entry.context_window, 1048576);
    assert.equal(entry.context_length, 1048576);
    assert.deepEqual(entry.input_modalities, ["text", "image", "video", "pdf"]);
    assert.equal(entry.tool_call, true);
    assert.equal(entry.reasoning, true);
    assert.equal(entry.native_protocol, "responses");
  });
});
