import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Gateway } from "../src/server/gateway.js";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { WebUIServer } from "../src/server/admin/server.js";
import { SessionStore } from "../src/server/admin/session.js";
import {
  handleCheckUpdate,
  handleApplyUpdate,
  detectNodeInstallType,
  applyNodeUpdate,
  getNodeManualInstructions,
} from "../src/server/admin/update-routes.js";
import type { ResponseLike, IncomingMessageLike } from "../src/server/admin/config-routes.js";

class MockResponse {
  status = 0;
  body = "";
  readonly headers: Record<string, string | string[]> = {};

  writeHead(status: number, headers?: Record<string, string | string[]>): this {
    this.status = status;
    for (const [name, value] of Object.entries(headers ?? {})) {
      this.headers[name.toLowerCase()] = value;
    }
    return this;
  }

  setHeader(name: string, value: string | string[]): void {
    this.headers[name.toLowerCase()] = value;
  }

  end(chunk?: string | Buffer): void {
    if (chunk !== undefined) {
      this.body = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
    }
  }
}

function mockRequest(
  method: string,
  url: string,
  headers: Record<string, string> = {},
  body?: unknown,
): IncomingMessageLike {
  return {
    method,
    url,
    headers: { host: "localhost", ...headers },
    socket: { remoteAddress: "127.0.0.1" },
    on: () => undefined,
    async *[Symbol.asyncIterator](): AsyncIterator<Buffer> {
      if (body !== undefined) {
        yield Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
      }
    },
  };
}

describe("Node.js Admin Update Routes", () => {
  const gateway = new Gateway(DEFAULT_CONFIG);
  const server = new WebUIServer(gateway, DEFAULT_CONFIG, {
    sessions: new SessionStore(),
  });

  describe("detectNodeInstallType", () => {
    it("identifies install type as git, npm, or release", () => {
      const type = detectNodeInstallType();
      assert.ok(["git", "npm", "release"].includes(type));
    });

    it("rejects automatic updates", async () => {
      await assert.rejects(
        applyNodeUpdate(),
        /Automatic updates are disabled/,
      );
    });
  });

  describe("getNodeManualInstructions", () => {
    it("returns command and guide for git", () => {
      const { command, guide } = getNodeManualInstructions("git");
      assert.ok(command.includes("git pull"));
      assert.ok(guide.length > 0);
    });

    it("returns command and guide for npm", () => {
      const { command, guide } = getNodeManualInstructions("npm");
      assert.ok(command.includes("npm install"));
      assert.ok(guide.length > 0);
    });

    it("returns command and guide for release", () => {
      const { command, guide } = getNodeManualInstructions("release");
      assert.ok(command.length > 0);
      assert.ok(guide.includes("release"));
    });
  });

  describe("handleCheckUpdate", () => {
    it("returns update info with runtime=node and manual instructions", async () => {
      const req = mockRequest("GET", "/api/update/check");
      const res = new MockResponse();

      await handleCheckUpdate(
        server,
        req,
        res as unknown as ResponseLike,
        new URL("http://localhost/api/update/check"),
      );

      assert.equal(res.status, 200);
      const parsed = JSON.parse(res.body) as Record<string, unknown>;
      assert.equal(parsed["runtime"], "node");
      assert.ok(typeof parsed["current_version"] === "string");
      assert.ok(typeof parsed["manual_command"] === "string");
      assert.ok(typeof parsed["manual_guide"] === "string");
    });
  });

  describe("handleApplyUpdate", () => {
    it("returns failure with automatic-update-disabled error and manual instructions", async () => {
      const req = mockRequest("POST", "/api/update/apply");
      const res = new MockResponse();

      await handleApplyUpdate(
        server,
        req,
        res as unknown as ResponseLike,
      );

      assert.equal(res.status, 200);
      const parsed = JSON.parse(res.body) as Record<string, unknown>;
      assert.equal(parsed["updated"], false);
      assert.ok(String(parsed["error"]).includes("Automatic updates are disabled"));
      assert.ok(typeof parsed["manual_command"] === "string");
      assert.ok(typeof parsed["manual_guide"] === "string");
    });
  });
});
