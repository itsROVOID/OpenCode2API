import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, cloneConfig } from "../src/config/defaults.js";
import { Gateway } from "../src/server/gateway.js";
import { CatalogRefresher } from "../src/proxy/catalog-refresh.js";
import { createLaneIdentity } from "../src/unlimited/lane.js";

async function streamText(stream: AsyncIterable<Uint8Array>): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of stream) {
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

describe("free proxy fail-closed egress", () => {
  it("refuses keyed tier requests without touching the network when no proxy works", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.free_proxies.enabled = true;
    cfg.zen_keys = ["sk-zen-test-1"];
    const gateway = new Gateway(cfg);
    let fetched = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      fetched += 1;
      throw new Error("must not fall back to direct egress");
    }) as typeof fetch;
    try {
      const outcome = await gateway.runner.runTier(
        "zen",
        "chat",
        '{"model":"glm-5.3-flash-free","messages":[]}',
        createLaneIdentity("gw").ids,
        "req_free_proxy_closed",
        "glm-5.3-flash-free",
      );
      assert.equal(fetched, 0);
      assert.equal(outcome.attempts, 0);
      assert.equal(outcome.response?.status, 503);
      assert.ok(outcome.response !== undefined);
      assert.match(await streamText(outcome.response.stream), /no working proxy/i);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("refuses anonymous lane requests without touching the network when no proxy works", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.free_proxies.enabled = true;
    const gateway = new Gateway(cfg);
    let fetched = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      fetched += 1;
      throw new Error("must not fall back to direct egress");
    }) as typeof fetch;
    try {
      const outcome = await gateway.runner.runAnonymous(
        "anthropic",
        JSON.stringify({
          model: "auto",
          max_tokens: 16,
          messages: [{ role: "user", content: "hi" }],
        }),
        createLaneIdentity("gw").ids,
        "req_free_proxy_closed_anon",
        "auto",
      );
      assert.equal(fetched, 0);
      assert.equal(outcome.attempts, 0);
      assert.equal(outcome.response?.status, 503);
      assert.ok(outcome.response !== undefined);
      assert.match(await streamText(outcome.response.stream), /no working proxy/i);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("skips catalog and capability fetches while free proxies require egress", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.free_proxies.enabled = true;
    cfg.zen_keys = ["sk-zen-test-1"];
    const gateway = new Gateway(cfg);
    let fetched = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      fetched += 1;
      throw new Error("must not fall back to direct egress");
    }) as typeof fetch;
    try {
      const refresher = new CatalogRefresher(gateway, cfg);
      const result = await refresher.refresh();
      assert.equal(fetched, 0);
      assert.equal(result.ok, false);
      assert.match(result.error ?? "", /no working proxy/i);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
