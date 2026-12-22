import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SECURITY_HEADERS } from "../src/server/admin/server.js";
import { WEBUI_HTML } from "../src/webui/document.js";

describe("WebUI CSP", () => {
  it("allows the inline styles and scripts in the single-file WebUI", () => {
    const csp = SECURITY_HEADERS["Content-Security-Policy"] ?? "";
    assert.match(csp, /style-src[^;]*'unsafe-inline'/);
    assert.match(csp, /script-src[^;]*'unsafe-inline'/);
    assert.match(WEBUI_HTML, /<style>/);
    assert.match(WEBUI_HTML, /<script>/);
  });
});
