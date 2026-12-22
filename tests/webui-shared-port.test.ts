import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { RequestDispatcher, matchesWebUIPath, startServer } from "../src/server/dispatcher.js";

describe("shared-port WebUI mount", () => {
  it("matches only the configured base path and its descendants", () => {
    assert.equal(matchesWebUIPath("/admin", "/admin"), true);
    assert.equal(matchesWebUIPath("/admin/", "/admin/"), true);
    assert.equal(matchesWebUIPath("/admin/api/auth/login", "/admin"), true);
    assert.equal(matchesWebUIPath("admin/api/auth/login", "admin"), true);
    assert.equal(matchesWebUIPath("/adminfoo", "/admin"), false);
    assert.equal(matchesWebUIPath("/v1/models", "/admin"), false);
    assert.equal(matchesWebUIPath("/admin", "/"), false);
    assert.equal(matchesWebUIPath("/admin", ""), false);
  });

  it("serves the mounted WebUI on the API port without shadowing API routes", async () => {
    const dispatcher = new RequestDispatcher(() => []);
    const hits: string[] = [];
    const server = await startServer(dispatcher, "127.0.0.1:0", {
      webui: {
        path: "/admin",
        handle: (request, response) => {
          hits.push(request.url ?? "");
          response.writeHead(200, { "Content-Type": "text/plain" });
          response.end("webui");
        },
      },
    });
    const { port } = server.address() as AddressInfo;
    const base = `http://127.0.0.1:${port}`;
    try {
      const admin = await fetch(`${base}/admin`);
      assert.equal(admin.status, 200);
      assert.equal(await admin.text(), "webui");
      const api = await fetch(`${base}/v1/models`);
      assert.equal(api.status, 404);
      assert.equal(hits.length, 1);
      assert.equal(hits[0], "/admin");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
