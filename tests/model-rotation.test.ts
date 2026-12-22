import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { collectCandidates } from "../src/worker/unlimited.js";

describe("Model Rotation Protection", () => {
  it("never substitutes concrete models with fallback models like beam-free in candidate list", () => {
    // Arrange
    const env = {
      UPSTREAM_ANONYMOUS: "https://opencode.ai/inference",
      UPSTREAM_ZEN: "https://opencode.ai/zen",
      UPSTREAM_GO: "https://opencode.ai/zen/go",
    };
    const concreteModel = "claude-3-7-sonnet";

    // Act
    const candidates = collectCandidates(env, concreteModel);

    // Assert: every candidate must either preserve the requested model or have no override
    for (const candidate of candidates) {
      if (candidate.modelOverride !== undefined) {
        assert.equal(
          candidate.modelOverride,
          concreteModel,
          `Candidate ${candidate.kind} (${candidate.baseURL}) substituted model to ${candidate.modelOverride}`,
        );
      }
    }
  });

  it("permits fallback models only for group aliases or empty requested model", () => {
    // Arrange
    const env = {
      UPSTREAM_ANONYMOUS: "https://opencode.ai/inference",
    };

    // Act
    const candidates = collectCandidates(env, "sota");

    // Assert: group aliases like sota resolve to a live OpenCode free model
    // (single provider chain; no cross-provider fallback).
    const resolved = candidates.some(
      (c) => c.kind === "opencode" && c.modelOverride === "beam-free",
    );
    assert.equal(resolved, true, "sota alias should resolve to an OpenCode free model");
  });
});
