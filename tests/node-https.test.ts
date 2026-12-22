import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { OPENCODE_TLS_CIPHERS } from "../src/proxy/node-https.js";

describe("Node OpenCode TLS transport", () => {
  it("presents the official OpenCode CLI cipher list in its exact order", () => {
    // The free-tier inference gate rejects any other ClientHello with
    // 429 FreeUsageLimitError; Order and the CBC-SHA suites both matter.
    const expected = [
      "TLS_AES_128_GCM_SHA256",
      "TLS_AES_256_GCM_SHA384",
      "TLS_CHACHA20_POLY1305_SHA256",
      "ECDHE-ECDSA-AES128-GCM-SHA256",
      "ECDHE-RSA-AES128-GCM-SHA256",
      "ECDHE-ECDSA-AES256-GCM-SHA384",
      "ECDHE-RSA-AES256-GCM-SHA384",
      "ECDHE-ECDSA-CHACHA20-POLY1305",
      "ECDHE-RSA-CHACHA20-POLY1305",
      "ECDHE-ECDSA-AES128-SHA",
      "ECDHE-RSA-AES128-SHA",
      "ECDHE-ECDSA-AES256-SHA",
      "ECDHE-RSA-AES256-SHA",
      "AES128-GCM-SHA256",
      "AES256-GCM-SHA384",
      "AES128-SHA",
      "AES256-SHA",
    ].join(":");
    assert.equal(OPENCODE_TLS_CIPHERS, expected);
  });
});
