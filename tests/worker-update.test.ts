import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  verifyCloudflareToken,
  uploadWorkerScript,
  handleWorkerCheckUpdate,
  handleWorkerVerifyToken,
  handleWorkerApplyUpdate,
} from "../src/worker/admin-update.js";

describe("Cloudflare Worker Admin Update & Token Verification", () => {
  const corsHeaders = { "Access-Control-Allow-Origin": "*" };

  describe("verifyCloudflareToken", () => {
    it("returns invalid when token is rejected by Cloudflare tokens/verify", async () => {
      const mockFetch: typeof fetch = async () => {
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 1000, message: "Invalid API Token" }],
          }),
          { status: 401 },
        );
      };

      const result = await verifyCloudflareToken("bad-token", {
        fetchFn: mockFetch,
      });

      assert.equal(result.valid, false);
      assert.ok(result.error?.includes("Invalid API Token"));
    });

    it("verifies token and auto-discovers account and scripts", async () => {
      const mockFetch: typeof fetch = async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

        if (url.includes("/user/tokens/verify")) {
          return new Response(
            JSON.stringify({
              success: true,
              result: { id: "tok-1", status: "active" },
            }),
            { status: 200 },
          );
        }
        if (url.includes("/accounts") && !url.includes("/workers/scripts")) {
          return new Response(
            JSON.stringify({
              success: true,
              result: [{ id: "acc-12345", name: "My Account" }],
            }),
            { status: 200 },
          );
        }
        if (url.includes("/workers/scripts")) {
          return new Response(
            JSON.stringify({
              success: true,
              result: [{ id: "opencode2api-proxy" }, { id: "test-worker" }],
            }),
            { status: 200 },
          );
        }
        return new Response("Not found", { status: 404 });
      };

      const result = await verifyCloudflareToken("good-token", {
        targetScript: "opencode2api-proxy",
        fetchFn: mockFetch,
      });

      assert.equal(result.valid, true);
      assert.equal(result.account_id, "acc-12345");
      assert.equal(result.script_name, "opencode2api-proxy");
      assert.deepEqual(result.available_scripts, ["opencode2api-proxy", "test-worker"]);
    });

    it("detects lack of workers/scripts permissions when scripts listing returns 403", async () => {
      const mockFetch: typeof fetch = async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

        if (url.includes("/user/tokens/verify")) {
          return new Response(
            JSON.stringify({ success: true, result: { status: "active" } }),
            { status: 200 },
          );
        }
        if (url.includes("/accounts") && !url.includes("/workers/scripts")) {
          return new Response(
            JSON.stringify({ success: true, result: [{ id: "acc-1", name: "Acc" }] }),
            { status: 200 },
          );
        }
        if (url.includes("/workers/scripts")) {
          return new Response(
            JSON.stringify({
              success: false,
              errors: [{ code: 10000, message: "Authentication error: Missing Workers Scripts permission" }],
            }),
            { status: 403 },
          );
        }
        return new Response("Not found", { status: 404 });
      };

      const result = await verifyCloudflareToken("token-without-worker-perm", {
        fetchFn: mockFetch,
      });

      assert.equal(result.valid, false);
      assert.ok(result.error?.includes("Missing Workers Scripts permission"));
    });
  });

  describe("uploadWorkerScript", () => {
    it("sends multipart form-data with metadata and script", async () => {
      let uploadedMethod = "";
      let uploadedUrl = "";
      let authHeader = "";

      const mockFetch: typeof fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        uploadedMethod = init?.method || "GET";
        uploadedUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        authHeader = String((init?.headers as Record<string, string>)?.["Authorization"] || "");

        return new Response(
          JSON.stringify({
            success: true,
            result: { id: "opencode2api-proxy", etag: "123" },
          }),
          { status: 200 },
        );
      };

      const result = await uploadWorkerScript(
        "acc-123",
        "opencode2api-proxy",
        "good-token",
        "export default { fetch() { return new Response('v1.2.0'); } };",
        { fetchFn: mockFetch },
      );

      assert.equal(result.success, true);
      assert.equal(uploadedMethod, "PUT");
      assert.ok(uploadedUrl.includes("/accounts/acc-123/workers/scripts/opencode2api-proxy"));
      assert.equal(authHeader, "Bearer good-token");
    });
  });

  describe("handleWorkerCheckUpdate", () => {
    it("returns worker update check with cf_token_create_url and runtime=cloudflare-worker", async () => {
      const req = new Request("https://worker.test/api/update/check");
      const resp = await handleWorkerCheckUpdate(req, {}, corsHeaders);

      assert.equal(resp.status, 200);
      const json = (await resp.json()) as Record<string, unknown>;
      assert.equal(json["runtime"], "cloudflare-worker");
      assert.ok(typeof json["cf_token_create_url"] === "string");
      assert.ok(String(json["cf_token_create_url"]).includes("workers_scripts"));
    });
  });

  describe("handleWorkerVerifyToken", () => {
    it("returns error on invalid token body", async () => {
      const req = new Request("https://worker.test/api/update/verify-token", {
        method: "POST",
        body: JSON.stringify({ api_token: "" }),
      });
      const resp = await handleWorkerVerifyToken(req, {}, corsHeaders);
      assert.equal(resp.status, 400);
    });
  });

  describe("handleWorkerApplyUpdate", () => {
    it("handles failure and returns error with manual guide", async () => {
      const req = new Request("https://worker.test/api/update/apply", {
        method: "POST",
        body: JSON.stringify({ api_token: "invalid-token" }),
      });

      const mockFetch: typeof fetch = async () => {
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ message: "Invalid API token" }],
          }),
          { status: 401 },
        );
      };

      const resp = await handleWorkerApplyUpdate(req, {}, corsHeaders, {
        fetchFn: mockFetch,
      });

      assert.equal(resp.status, 200);
      const json = (await resp.json()) as Record<string, unknown>;
      assert.equal(json["updated"], false);
      assert.ok(typeof json["error"] === "string");
      assert.ok(typeof json["manual_command"] === "string");
      assert.ok(typeof json["manual_guide"] === "string");
    });

    it("handles success and returns update message", async () => {
      const req = new Request("https://worker.test/api/update/apply", {
        method: "POST",
        body: JSON.stringify({ api_token: "valid-token" }),
      });

      const mockFetch: typeof fetch = async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("/user/tokens/verify")) {
          return new Response(JSON.stringify({ success: true, result: { status: "active" } }), { status: 200 });
        }
        if (url.includes("/accounts") && !url.includes("/workers/scripts")) {
          return new Response(JSON.stringify({ success: true, result: [{ id: "acc-1" }] }), { status: 200 });
        }
        if (url.includes("/workers/scripts") && !url.includes("download")) {
          return new Response(JSON.stringify({ success: true, result: [{ id: "opencode2api-proxy" }] }), { status: 200 });
        }
        if (url.includes("download/worker.js")) {
          return new Response("// worker bundle test content\n".repeat(30), { status: 200 });
        }
        return new Response("Not found", { status: 404 });
      };

      const resp = await handleWorkerApplyUpdate(req, {}, corsHeaders, {
        fetchFn: mockFetch,
      });

      assert.equal(resp.status, 200);
      const json = (await resp.json()) as Record<string, unknown>;
      assert.equal(json["updated"], true);
      assert.ok(String(json["message"]).includes("updated successfully"));
    });
  });
});
