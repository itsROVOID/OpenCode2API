import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WEBUI_STYLES_CHAT_TOOLS } from "../src/webui/styles-chat-tools.js";
import { WEBUI_CHAT_PROCESS } from "../src/webui/script-chat-process.js";
import { WEBUI_CHAT_VIEW } from "../src/webui/script-chat-view.js";
import { WEBUI_STYLES } from "../src/webui/styles.js";
import { WEBUI_SCRIPT, buildWebUIHTML } from "../src/webui/document.js";

describe("WebUI Chat Process & Text Shimmer Styles", () => {
  it("includes text shimmer animation and keyframes", () => {
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /@keyframes\s+chat-shimmer-sweep/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-live-status\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /mask-image:\s*linear-gradient/);
  });

  it("includes styles for tool cards, chevrons, and code blocks", () => {
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-tool-card\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-tool-header\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-tool-chevron\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-tool-code\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-tool-group\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-live-status\b/);
  });

  it("includes model list effort flyout and rounded combobox styles", () => {
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-effort-flyout\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-effort-subitem\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-model-item-effort\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-model-item-chevron\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-model-combobox\b/);
    assert.match(WEBUI_STYLES_CHAT_TOOLS, /\.chat-model-selected-effort\b/);
  });

  it("integrates styles into global WEBUI_STYLES bundle", () => {
    assert.match(WEBUI_STYLES, /chat-shimmer-sweep/);
    assert.match(WEBUI_STYLES, /\.chat-tool-card\b/);
    assert.match(WEBUI_STYLES, /\.chat-effort-flyout\b/);
  });
});

describe("WebUI Chat Process & Tool Grouping Script", () => {
  it("includes shimmer messages pool with reference message", () => {
    assert.match(WEBUI_CHAT_PROCESS, /SHIMMER_MESSAGES/);
    assert.match(WEBUI_CHAT_PROCESS, /Creating out of passion/);
    assert.match(WEBUI_CHAT_PROCESS, /getRandomShimmerMessage/);
  });

  it("renders the gyroscope sparkle logo in live status", () => {
    assert.match(WEBUI_CHAT_PROCESS, /chat-live-status-logo/);
    assert.match(WEBUI_CHAT_PROCESS, /140\.619/);
    // Ensure no placeholder glyphs remain
    assert.doesNotMatch(WEBUI_CHAT_PROCESS, /chat-live-status-glyphs/);
  });

  it("formats process durations matching reference image style", () => {
    assert.match(WEBUI_CHAT_PROCESS, /formatProcessDuration/);
  });

  it("groups consecutive tool invocations when no thought intervenes", () => {
    assert.match(WEBUI_CHAT_PROCESS, /groupProcessItems/);
    assert.match(WEBUI_CHAT_PROCESS, /verb \+ " " \+ buffer\.length \+ " " \+ noun/);

    // Test execution of groupProcessItems
    const fn = new Function(WEBUI_CHAT_PROCESS + "; return groupProcessItems;");
    const groupFn = fn();
    const testItems = [
      { type: "command", name: "cmd1", desc: "test 1" },
      { type: "command", name: "cmd2", desc: "test 2" },
      { type: "thought", name: "th1", desc: "10s" },
      { type: "command", name: "cmd3", desc: "test 3" }
    ];
    const grouped = groupFn(testItems);
    assert.equal(grouped.length, 3);
    assert.equal(grouped[0].type, "tool_group");
    assert.equal(grouped[0].name, "Ran 2 commands");
    assert.equal(grouped[0].items.length, 2);
    assert.equal(grouped[1].type, "thought");
    assert.equal(grouped[2].type, "command");
  });

  it("renders live process and collapsed thought process accordion", () => {
    assert.match(WEBUI_CHAT_PROCESS, /renderLiveProcessHtml/);
    assert.match(WEBUI_CHAT_PROCESS, /renderProcessAccordionHtml/);
    assert.match(WEBUI_CHAT_PROCESS, /Thought Process/);
  });

  it("batches live streaming updates via requestAnimationFrame and targets in-place message DOM", () => {
    assert.match(WEBUI_CHAT_VIEW, /chat-process-wrap/);
    assert.match(WEBUI_CHAT_VIEW, /chat-msg-body/);
    assert.match(WEBUI_CHAT_PROCESS, /scheduleLiveUpdate/);
    assert.match(WEBUI_CHAT_PROCESS, /flushLiveUpdate/);
    // Ensure inner streaming loop does NOT call renderChatMessages() repeatedly
    const whileStart = WEBUI_CHAT_PROCESS.indexOf("while (true)");
    const whileEnd = WEBUI_CHAT_PROCESS.indexOf("} catch (err)");
    assert.ok(whileStart > 0 && whileEnd > whileStart);
    const whileBody = WEBUI_CHAT_PROCESS.slice(whileStart, whileEnd);
    assert.doesNotMatch(whileBody, /renderChatMessages\(\)/, "Streaming while loop must not call renderChatMessages repeatedly!");
  });

  it("integrates effort flyout and process script into global WEBUI_SCRIPT bundle and HTML", () => {
    assert.match(WEBUI_SCRIPT, /chat-effort-flyout/);
    assert.match(WEBUI_SCRIPT, /chatSelectedEffort/);
    assert.match(WEBUI_SCRIPT, /chat-model-selected-effort/);
    assert.match(WEBUI_SCRIPT, /renderModelList/);
    assert.match(WEBUI_SCRIPT, /getRandomShimmerMessage/);
    assert.match(WEBUI_SCRIPT, /groupProcessItems/);
    // Ensure effort combobox is NOT next to model combobox in composer HTML
    const html = buildWebUIHTML();
    assert.match(html, /chat-shimmer-sweep/);
    assert.match(html, /chat-effort-flyout/);
    assert.match(html, /chat-model-selected-effort/);
    assert.doesNotMatch(html, /chat-effort-combobox/);
  });
});

describe("WebUI modularity & line count enforcement with chat process", () => {
  it("ensures all source files in src/webui are under 300 lines", () => {
    const dir = path.resolve("src/webui");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts"));
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const content = fs.readFileSync(fullPath, "utf8");
      const lines = content.split("\n").length;
      assert.ok(
        lines <= 300,
        `File ${file} has ${lines} lines, exceeding the 300-line limit!`,
      );
    }
  });
});
