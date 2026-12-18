import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compareSemver,
  isUpdateAvailable,
  checkForUpdates,
  resetUpdateCache,
} from "../src/update/checker.js";

describe("update-checker", () => {
  describe("compareSemver", () => {
    it("compares equal versions with or without v prefix", () => {
      assert.equal(compareSemver("1.1.0", "v1.1.0"), 0);
      assert.equal(compareSemver("v2.0.0", "v2.0.0"), 0);
    });

    it("compares major, minor, patch correctly", () => {
      assert.ok(compareSemver("1.2.0", "1.1.9") > 0);
      assert.ok(compareSemver("2.0.0", "1.99.99") > 0);
      assert.ok(compareSemver("1.1.1", "1.1.0") > 0);
      assert.ok(compareSemver("1.1.0", "1.1.1") < 0);
      assert.ok(compareSemver("0.9.0", "1.0.0") < 0);
    });

    it("handles pre-release tags", () => {
      assert.ok(compareSemver("1.2.0-beta.1", "1.2.0") < 0);
      assert.ok(compareSemver("1.2.0", "1.2.0-rc.1") > 0);
      assert.ok(compareSemver("1.2.0-rc.2", "1.2.0-rc.1") > 0);
    });

    it("handles multi-digit version components", () => {
      assert.ok(compareSemver("1.10.0", "1.9.0") > 0);
      assert.ok(compareSemver("1.0.12", "1.0.9") > 0);
    });
  });

  describe("isUpdateAvailable", () => {
    it("reports true only when target is strictly newer", () => {
      assert.equal(isUpdateAvailable("1.1.0", "1.2.0"), true);
      assert.equal(isUpdateAvailable("1.1.0", "1.1.0"), false);
      assert.equal(isUpdateAvailable("1.2.0", "1.1.0"), false);
    });
  });

  describe("checkForUpdates", () => {
    it("queries GitHub Releases API successfully", async () => {
      resetUpdateCache();
      const mockFetch: typeof fetch = async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("api.github.com")) {
          return new Response(
            JSON.stringify({
              tag_name: "v1.2.0",
              html_url: "https://github.com/itsROVOID/OpenCode2API/releases/tag/v1.2.0",
              body: "## Release notes\n- Feature updates",
              assets: [
                {
                  name: "worker.js",
                  browser_download_url: "https://github.com/itsROVOID/OpenCode2API/releases/download/v1.2.0/worker.js",
                  size: 98000,
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("Not found", { status: 404 });
      };

      const result = await checkForUpdates({
        currentVersion: "1.1.0",
        force: true,
        fetchFn: mockFetch,
      });

      assert.equal(result.current_version, "1.1.0");
      assert.equal(result.latest_version, "1.2.0");
      assert.equal(result.update_available, true);
      assert.equal(result.source, "github");
      assert.equal(result.release_url, "https://github.com/itsROVOID/OpenCode2API/releases/tag/v1.2.0");
      assert.equal(result.assets.length, 1);
      assert.equal(result.assets[0]?.name, "worker.js");
    });

    it("falls back to NPM registry when GitHub API fails", async () => {
      resetUpdateCache();
      const mockFetch: typeof fetch = async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("api.github.com")) {
          return new Response(JSON.stringify({ message: "Rate limit exceeded" }), { status: 403 });
        }
        if (url.includes("registry.npmjs.org")) {
          return new Response(
            JSON.stringify({
              name: "opencode2api-proxy",
              version: "1.3.0",
              description: "Latest release",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("Not found", { status: 404 });
      };

      const result = await checkForUpdates({
        currentVersion: "1.1.0",
        force: true,
        fetchFn: mockFetch,
      });

      assert.equal(result.latest_version, "1.3.0");
      assert.equal(result.update_available, true);
      assert.equal(result.source, "npm");
      assert.ok(result.release_url.includes("npmjs.com"));
    });

    it("caches result across calls when force is false", async () => {
      resetUpdateCache();
      let networkCalls = 0;
      const mockFetch: typeof fetch = async () => {
        networkCalls += 1;
        return new Response(
          JSON.stringify({
            tag_name: "v1.2.0",
            html_url: "https://github.com/itsROVOID/OpenCode2API/releases/tag/v1.2.0",
            body: "Notes",
            assets: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      };

      const first = await checkForUpdates({
        currentVersion: "1.1.0",
        force: true,
        fetchFn: mockFetch,
      });
      assert.equal(networkCalls, 1);

      const second = await checkForUpdates({
        currentVersion: "1.1.0",
        force: false,
        fetchFn: mockFetch,
      });
      assert.equal(networkCalls, 1);
      assert.equal(second.latest_version, first.latest_version);
    });
  });
});
