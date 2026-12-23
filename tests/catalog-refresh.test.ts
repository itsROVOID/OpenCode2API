import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cloneConfig, DEFAULT_CONFIG } from "../src/config/defaults.js";
import { Gateway } from "../src/server/gateway.js";
import { CatalogRefresher } from "../src/proxy/catalog-refresh.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("CatalogRefresher", () => {
  it("keeps the models of a tier that succeeded when the other tier fails", async () => {
    const cfg = cloneConfig(DEFAULT_CONFIG);
    cfg.free_proxies.enabled = false;
    const gateway = new Gateway(cfg);
    const zenModels = `${cfg.upstream.zen.replace(/\/+$/, "")}/v1/models`;
    const goModels = `${cfg.upstream.go.replace(/\/+$/, "")}/v1/models`;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url === zenModels) {
        return jsonResponse({
          data: [{ id: "tier-model-zen", name: "Tier Model Zen" }],
        });
      }
      if (url === goModels) {
        return jsonResponse({ error: "upstream failed" }, 500);
      }
      return jsonResponse({ error: "not found" }, 404);
    }) as typeof fetch;
    try {
      const refresher = new CatalogRefresher(gateway, cfg);
      const result = await refresher.refresh();
      assert.equal(result.ok, true);
      assert.equal(result.synced, 1);
      assert.deepEqual(gateway.catalog.modelIDs(), ["tier-model-zen"]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
