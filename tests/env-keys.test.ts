import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseEnvLines,
  detectUpstreamKeyTier,
  getEnvClientKeys,
  getEnvZenKeys,
  getEnvGoKeys,
} from "../src/config/env-keys.js";

describe("env-keys parser", () => {
  it("parses .env lines with quotes and comments", () => {
    // Arrange
    const content = `
# Comment line
API_KEY="sk-custom-123,sk-custom-456"
OPENCODE_ZEN_KEYS='zen-one, zen-two'
OPENCODE_GO_KEYS=go-key-1
EMPTY_LINE=
`;

    // Act
    const parsed = parseEnvLines(content);

    // Assert
    assert.equal(parsed["API_KEY"], "sk-custom-123,sk-custom-456");
    assert.equal(parsed["OPENCODE_ZEN_KEYS"], "zen-one, zen-two");
    assert.equal(parsed["OPENCODE_GO_KEYS"], "go-key-1");
  });

  it("extracts client keys from envSource dictionary", () => {
    // Arrange
    const envSource = {
      API_KEY: "key-a, key-b",
    };

    // Act
    const keys = getEnvClientKeys(envSource, false);

    // Assert
    assert.deepEqual(keys, ["key-a", "key-b"]);
  });

  it("extracts zen and go keys from envSource dictionary", () => {
    // Arrange
    const envSource = {
      OPENCODE_ZEN_KEYS: "zen-1, zen-2",
      OPENCODE_GO_KEYS: "go-1",
    };

    // Act
    const zen = getEnvZenKeys(envSource, false);
    const go = getEnvGoKeys(envSource, false);

    // Assert
    assert.deepEqual(zen, ["zen-1", "zen-2"]);
    assert.deepEqual(go, ["go-1"]);
  });

  it("auto-detects Zen and Go keys based on prefix and content", () => {
    assert.equal(detectUpstreamKeyTier("oc_sk_399680facfff_zgQIuDxcczCAvtA"), "zen");
    assert.equal(detectUpstreamKeyTier("oc_sk_4dc857707878_wv83ooGOKzFxdfx6UgsRoW"), "zen");
    assert.equal(detectUpstreamKeyTier("my-zen-key"), "zen");
    assert.equal(detectUpstreamKeyTier("my-go-account-key"), "go");
    assert.equal(detectUpstreamKeyTier("opencode-go-prod"), "go");
  });

  it("auto-classifies generic OPENCODE_KEYS into Zen and Go", () => {
    const envSource = {
      OPENCODE_KEYS: "oc_sk_111, prod-go-key, oc_sk_222",
    };
    const zen = getEnvZenKeys(envSource, false);
    const go = getEnvGoKeys(envSource, false);

    assert.deepEqual(zen, ["oc_sk_111", "oc_sk_222"]);
    assert.deepEqual(go, ["prod-go-key"]);
  });
});
