import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseModelsWithMetadata } from "../src/proxy/model-metadata.js";
import { collectCandidates, inferProtocol } from "../src/worker/unlimited-candidates.js";
import {
  getOrDiscoverWorkerModels,
  handleAdminModels,
  handleAdminSyncModels,
} from "../src/worker/admin-models.js";

describe("Worker model import, sync, and routing defects", () => {
  it("parseModelsWithMetadata detects cost-based free flag and skips non-LLM model types", () => {
    const payload = JSON.stringify({
      data: [
        {
          id: "deepseek-v4.1-flash",
          type: "chat",
          recommended_api: "chat-completions",
          api: { "chat-completions": {} },
          cost: { text: { input: { price: 0.12 }, output: { price: 0.48 } } },
        },
        {
          id: "deepseek-v4.1-flash-free",
          type: "chat",
          recommended_api: "chat-completions",
          api: { "chat-completions": {} },
          cost: { text: { input: { price: 0 }, output: { price: 0 } } },
        },
        {
          id: "text-embedding-3-small",
          type: "embedding",
          recommended_api: "embeddings",
          api: { embeddings: {} },
        },
        {
          id: "veo-3.1",
          type: "video",
          recommended_api: "videos",
          api: { videos: {} },
        },
        {
          id: "kokoro-82m",
          type: "speech",
          recommended_api: "speech",
          api: { speech: {} },
        },
        {
          id: "whisper-large-v3",
          type: "transcription",
          recommended_api: "transcriptions",
          api: { transcriptions: {} },
        },
        {
          id: "seedream-5.5",
          type: "image",
          recommended_api: "images",
          api: { images: {} },
        },
      ],
    });

    const result = parseModelsWithMetadata(payload, "opencode");
    assert.deepEqual(result.ids, ["deepseek-v4.1-flash", "deepseek-v4.1-flash-free"]);
    assert.equal(result.models[0]?.isFree, false);
    assert.equal(result.models[1]?.isFree, true);
  });

  it("collectCandidates routes paid models to Zen keys first, not anonymous/public", () => {
    const env = { OPENCODE_ZEN_KEYS: "sk-zen-test-1" };

    const flashPaid = collectCandidates(env, "deepseek-v4.1-flash");
    assert.equal(flashPaid[0]?.key, "sk-zen-test-1");
    assert.equal(flashPaid[0]?.baseURL, "https://opencode.ai/zen");

    const flashFast = collectCandidates(env, "deepseek-v4.1-flash-fast");
    assert.equal(flashFast[0]?.key, "sk-zen-test-1");

    const flashFree = collectCandidates(env, "deepseek-v4.1-flash-free");
    assert.equal(flashFree[0]?.key, "public");
  });

  it("inferProtocol maps new OpenCode model families to their actual protocols", () => {
    assert.equal(inferProtocol("gpt-6-luna-decision"), "systemone");
    assert.equal(inferProtocol("jev-1.13"), "systemone");
    assert.equal(inferProtocol("qwen3.8-max"), "chat");
    assert.equal(inferProtocol("qwen3.8-omni-flash"), "chat");
    assert.equal(inferProtocol("qwen3.5-plus"), "anthropic");
    assert.equal(inferProtocol("grok-4.7"), "responses");
    assert.equal(inferProtocol("subq-savant-1.4-free"), "responses");
  });

  it("getOrDiscoverWorkerModels and handleAdminSyncModels return fresh non-cached models and surface errors", async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("/v1/models")) {
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: "deepseek-v4.1-flash",
                  type: "chat",
                  recommended_api: "chat-completions",
                  api: { "chat-completions": {} },
                  cost: { text: { input: { price: 0.12 }, output: { price: 0.48 } } },
                },
                {
                  id: "deepseek-v4.1-flash-free",
                  type: "chat",
                  recommended_api: "chat-completions",
                  api: { "chat-completions": {} },
                  cost: { text: { input: { price: 0 }, output: { price: 0 } } },
                },
                {
                  id: "veo-3.1",
                  type: "video",
                  recommended_api: "videos",
                  api: { videos: {} },
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("Not Found", { status: 404 });
      }) as typeof fetch;

      // Works even with no keys configured (uses public)
      const discovered = await getOrDiscoverWorkerModels({}, true);
      const flashPaid = discovered.models.find((m) => m.id === "deepseek-v4.1-flash");
      assert.ok(flashPaid);
      assert.equal(flashPaid.anonymous, false);
      assert.equal(flashPaid.provider, "DeepSeek");
      assert.equal(discovered.models.some((m) => m.id === "veo-3.1"), false);

      const syncResp = await handleAdminSyncModels({}, {});
      assert.equal(syncResp.status, 200);
      assert.equal(syncResp.headers.get("Cache-Control"), "no-store");
      const syncBody = (await syncResp.json()) as Record<string, unknown>;
      assert.equal(syncBody["synced"], true);
      assert.ok(Array.isArray(syncBody["models"]));

      const debugResp = await handleAdminModels({}, {});
      assert.equal(debugResp.headers.get("Cache-Control"), "no-store");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
