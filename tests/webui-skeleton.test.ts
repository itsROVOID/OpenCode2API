import { describe, it } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { WEBUI_STYLES } from "../src/webui/styles.js";
import { WEBUI_HTML, WEBUI_SCRIPT } from "../src/webui/document.js";
import { WEBUI_STYLES_SKELETON } from "../src/webui/styles-skeleton.js";
import { WEBUI_SKELETON } from "../src/webui/script-skeleton.js";

describe("WebUI Skeleton Styles", () => {
  it("defines skeleton shimmer animations and placeholder styles", () => {
    assert.match(WEBUI_STYLES_SKELETON, /@keyframes skeleton-shimmer/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-box\b/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-line\b/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-card\b/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-avatar\b/);
  });

  it("removes borders from skeleton card, stat card, and chat bubble containers", () => {
    assert.doesNotMatch(WEBUI_STYLES_SKELETON, /\.skeleton-card\s*\{[^}]*border:\s*1px solid/);
    assert.doesNotMatch(WEBUI_STYLES_SKELETON, /\.skeleton-stat-card\s*\{[^}]*border:\s*1px solid/);
    assert.doesNotMatch(WEBUI_STYLES_SKELETON, /\.skeleton-chat-bubble\s*\{[^}]*border:\s*1px solid/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-card\s*\{[^}]*border:\s*none;/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-stat-card\s*\{[^}]*border:\s*none;/);
    assert.match(WEBUI_STYLES_SKELETON, /\.skeleton-chat-bubble\s*\{[^}]*border:\s*none;/);
  });

  it("includes skeleton stylesheet in bundled WEBUI_STYLES and WEBUI_HTML", () => {
    assert.match(WEBUI_STYLES, /skeleton-shimmer/);
    assert.match(WEBUI_HTML, /skeleton-shimmer/);
  });
});

describe("WebUI Skeleton Script & Layout Generators", () => {
  it("evaluates WEBUI_SKELETON script without errors", () => {
    assert.doesNotThrow(() => new Function(WEBUI_SKELETON));
  });

  it("generates page-specific skeleton layouts for all routes", () => {
    const sandbox: Record<string, unknown> = {};
    vm.createContext(sandbox);
    vm.runInContext(WEBUI_SKELETON, sandbox);

    const renderSkeletonHtml = sandbox.renderSkeletonHtml as (page: string) => string;
    assert.equal(typeof renderSkeletonHtml, "function", "renderSkeletonHtml must be exported");

    // Dashboard skeleton
    const dashHtml = renderSkeletonHtml("dashboard");
    assert.match(dashHtml, /skeleton-dashboard/);
    assert.match(dashHtml, /skeleton-stats-grid/);
    assert.match(dashHtml, /skeleton-chart-card/);

    // Models skeleton
    const modelsHtml = renderSkeletonHtml("models");
    assert.match(modelsHtml, /skeleton-toolbar/);
    assert.match(modelsHtml, /skeleton-table/);

    // API Keys skeleton
    const keysHtml = renderSkeletonHtml("keys");
    assert.match(keysHtml, /skeleton-keys/);

    // Quota skeleton
    const quotaHtml = renderSkeletonHtml("quota");
    assert.match(quotaHtml, /skeleton-quota/);

    // Playground skeleton
    const chatHtml = renderSkeletonHtml("playground");
    assert.match(chatHtml, /skeleton-chat/);
    assert.match(chatHtml, /skeleton-chat-bubble/);

    // Configuration skeleton
    const configHtml = renderSkeletonHtml("config");
    assert.match(configHtml, /skeleton-config/);
    assert.match(configHtml, /skeleton-field/);

    // Logs skeleton
    const logsHtml = renderSkeletonHtml("logs");
    assert.match(logsHtml, /skeleton-logs/);

    // Account skeleton
    const accountHtml = renderSkeletonHtml("account");
    assert.match(accountHtml, /skeleton-account/);
  });

  it("includes skeleton controller in bundled WEBUI_SCRIPT", () => {
    assert.match(WEBUI_SCRIPT, /renderSkeletonHtml/);
    assert.match(WEBUI_SCRIPT, /showSkeletonLoading/);
  });
});
