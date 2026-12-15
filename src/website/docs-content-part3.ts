// Documentation content part 3: WebUI suite, Client integrations, and Configuration.

export const DOC_WEBUI = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Features / Control WebUI & AI Chat</div>
  <h1 class="docs-title">Control WebUI & AI Chat Suite</h1>
  <p class="docs-p">Every deployment of OpenCode2API includes an embedded administrative dashboard and full-featured AI Chat workspace.</p>

  <div class="docs-section">
    <h2 class="docs-h2">Key WebUI Capabilities</h2>
    <ul class="docs-p" style="padding-left: 20px; display: flex; flex-direction: column; gap: 8px;">
      <li><strong>30-Day Stateless Sessions:</strong> HMAC-SHA256 signed tokens in HTTP-only cookies that survive daemon restarts and Worker cold boots.</li>
      <li><strong>Real-time AI Chat:</strong> SSE streaming inference, reasoning accordion, tool execution cards, message search, and jump navigation.</li>
      <li><strong>IDE File Preview:</strong> Split-pane viewer for Markdown, HTML, CSV, and code with line gutters, format switches, and export options.</li>
      <li><strong>Live Metrics & Charts:</strong> Real-time request telemetry, token counters, error logs, and multi-unit uptime tracking (days, weeks, months, years).</li>
      <li><strong>Theme Customization:</strong> HeroUI OKLCH system palette with instant switching between System, Dark, and Light themes.</li>
      <li><strong>One-Click Self-Updater:</strong> Check GitHub Releases and remotely update Cloudflare Worker scripts via scoped API tokens.</li>
    </ul>
  </div>
</div>
`;

export const DOC_CLIENTS = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Integrations / Client Integrations</div>
  <h1 class="docs-title">Client Integrations & Copy-Paste Recipes</h1>
  <p class="docs-p">Connect OpenCode2API to coding assistants, agent tools, web UIs, and language SDKs in under two minutes.</p>

  <div class="docs-section">
    <h2 class="docs-h2">1. Cursor & Windsurf IDE</h2>
    <p class="docs-p">Use OpenCode Zen & Go models directly inside Cursor as your primary coding model:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Cursor Settings -> Models</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>OpenAI Base URL: http://127.0.0.1:8080/v1 (or https://your-worker.workers.dev/v1)
OpenAI API Key: sk-your-client-key (or dummy key if unauthenticated)
Model Names: deepseek-v4.1-flash, glm-5.3, kimi-k3, qwen3.8-max</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">2. Claude Code CLI</h2>
    <p class="docs-p">Point Anthropic's official terminal agent at your local or Cloudflare Worker router:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Terminal Environment</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_API_KEY="sk-your-client-key"
export ANTHROPIC_MODEL="claude-haiku-5-5" # or deepseek-v4.1-flash
claude</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">3. Cline, Roo Code & Continue.dev</h2>
    <p class="docs-p">Select <strong>OpenAI Compatible</strong> or <strong>Anthropic Compatible</strong> as your custom provider:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Extension Settings (JSON)</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>{
  "apiProvider": "openai",
  "openaiApiBase": "http://127.0.0.1:8080/v1",
  "openaiApiKey": "sk-your-client-key",
  "openaiModelId": "deepseek-v4.1-flash"
}</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">4. OpenWebUI, LibreChat & SillyTavern</h2>
    <p class="docs-p">Configure as an upstream OpenAI-compatible gateway with automatic <code>/v1/models</code> discovery:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Environment Configuration</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-client-key"</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">5. 1-Click Docker Self-Hosting (Coolify / Dokploy / Zeabur)</h2>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>docker-compose.yml</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>services:
  opencode2api:
    image: node:26-alpine
    command: npx -y opencode2api-proxy start
    ports:
      - "8080:8080"
      - "8081:8081"
    environment:
      - OPENCODE_ZEN_KEYS=your-zen-key
      - OPENCODE_GO_KEYS=your-go-key
      - ADMIN_USERNAME=admin
      - ADMIN_PASSWORD=admin
    restart: unless-stopped</code></pre>
    </div>
  </div>
</div>
`;

export const DOC_CONFIGURATION = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Configuration / Configuration Reference</div>
  <h1 class="docs-title">Configuration & Environment Variables</h1>
  <p class="docs-p">Full schema specifications for local daemon and serverless Cloudflare Workers.</p>

  <div class="docs-section">
    <h2 class="docs-h2">Environment Variables</h2>
    <table class="docs-table">
      <thead><tr><th>Variable</th><th>Type</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td><code>API_KEY</code></td><td>Secret</td><td>Client authorization bearer token</td></tr>
        <tr><td><code>OPENCODE_ZEN_KEYS</code></td><td>Secret</td><td>Comma-separated OpenCode Zen API keys</td></tr>
        <tr><td><code>OPENCODE_GO_KEYS</code></td><td>Secret</td><td>Comma-separated OpenCode Go API keys</td></tr>
        <tr><td><code>ADMIN_USERNAME</code></td><td>Text</td><td>WebUI dashboard username (default: admin)</td></tr>
        <tr><td><code>ADMIN_PASSWORD</code></td><td>Secret</td><td>WebUI dashboard password</td></tr>
        <tr><td><code>WEBUI_PATH</code></td><td>Text</td><td>Custom dashboard path (e.g. /admin)</td></tr>
        <tr><td><code>CF_API_TOKEN</code></td><td>Secret</td><td>Cloudflare token with Workers Scripts permissions</td></tr>
        <tr><td><code>KILO_API_KEY</code></td><td>Secret</td><td>Kilo Free Gateway zero-quota key</td></tr>
      </tbody>
    </table>
  </div>
</div>
`;
