// Documentation content part 1: Overview, Quick Start, and Deployment methods.

export const DOC_OVERVIEW = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Getting Started / Overview</div>
  <h1 class="docs-title">Overview & Architecture</h1>
  <p class="docs-p">OpenCode2API-Proxy is a high-performance universal API router that bridges OpenCode Zen and Go models to standard OpenAI, Anthropic Claude, and OpenAI Responses specifications.</p>
  
  <div class="docs-callout tip">
    <strong>Zero Conversion Overhead on Native Paths</strong>
    <span>Requests are routed in the model tier's native wire shape. Protocol conversion occurs only when client requested formats differ from upstream targets.</span>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">The Dual-Lane Upstream Dilemma</h2>
    <p class="docs-p">OpenCode serves its model families behind separate APIs: Zen expects OpenCode 1.x structures, Go requires OpenCode 2.x CLI payload shapes, and neither format connects directly to modern coding agents or SDKs. OpenCode2API-Proxy bridges this gap seamlessly.</p>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">Core Capabilities</h2>
    <ul class="docs-p" style="padding-left: 20px; display: flex; flex-direction: column; gap: 8px;">
      <li><strong>Tri-Protocol Routing:</strong> Single endpoint serves <code>/v1/chat/completions</code>, <code>/v1/messages</code>, and <code>/v1/responses</code>.</li>
      <li><strong>SSE Streaming & Reasoning:</strong> Full preservation of thinking deltas, tool call chunks, and token usage metrics.</li>
      <li><strong>OpenCode Free-Tier Resilience:</strong> Single OpenCode provider chain with IPv6 DoH Cloudflare edge discovery rotating across 7,000+ distinct /64 prefixes (up to 12 hops per request), no Kilo fallback.</li>
      <li><strong>Rich Attributes & 1M Context:</strong> Automatic catalog capability discovery preserving 1M token contexts without downgrades.</li>
      <li><strong>WebUI Suite:</strong> Embedded 30-day stateless session control panel with real-time AI Chat and 1-click self-updating.</li>
    </ul>
  </div>
</div>
`;

export const DOC_QUICKSTART = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Getting Started / Quick Start</div>
  <h1 class="docs-title">Quick Start Guide</h1>
  <p class="docs-p">Get your universal OpenCode router running in less than 5 minutes using npm, npx, or prebuilt binaries.</p>

  <div class="docs-section">
    <h2 class="docs-h2">1. Installation via npm or npx</h2>
    <p class="docs-p">Run directly without installing via npx:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Terminal</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>npx opencode2api-proxy start</code></pre>
    </div>
    <p class="docs-p">Or install globally on your system:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>Terminal</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>npm install -g opencode2api-proxy
opencode2api-proxy start --port 8080 --key sk-local-secret</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">2. Configuration</h2>
    <p class="docs-p">Create a <code>config.json</code> in your working directory or provide environment variables:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>config.json</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>{
  "listen": "127.0.0.1:8080",
  "server_keys": ["sk-your-client-key"],
  "zen_keys": ["sk-your-opencode-zen-key"],
  "go_keys": ["sk-your-opencode-go-key"],
  "webui": {
    "enabled": true,
    "listen": "127.0.0.1:8081",
    "username": "admin",
    "password": "strong-admin-password"
  }
}</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">3. Verify Your Endpoint</h2>
    <p class="docs-p">Send an OpenAI-compatible test request:</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>cURL</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>curl http://127.0.0.1:8080/v1/chat/completions \\
  -H "Authorization: Bearer sk-your-client-key" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "deepseek-v4.1-flash", "messages": [{"role": "user", "content": "Hello world!"}]}'</code></pre>
    </div>
  </div>
</div>
`;

export const DOC_DEPLOYMENTS = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / Deployment / Deployment Methods</div>
  <h1 class="docs-title">Deployment Methods</h1>
  <p class="docs-p">OpenCode2API-Proxy supports three distinct execution models to suit any infrastructure requirements.</p>

  <div class="docs-section">
    <h2 class="docs-h2">Method 1: Local Daemon & npm</h2>
    <p class="docs-p">Runs on Node.js 26 LTS or newer. Provides dual listening ports: an API gateway port (default 8080) and an isolated administrative control WebUI (default 8081).</p>
    <table class="docs-table">
      <thead><tr><th>CLI Flag</th><th>Description</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td><code>--port, -p</code></td><td>API Gateway port</td><td><code>8080</code></td></tr>
        <tr><td><code>--host, -h</code></td><td>Listen host address</td><td><code>127.0.0.1</code></td></tr>
        <tr><td><code>--key, -k</code></td><td>Client bearer authorization key</td><td>None</td></tr>
        <tr><td><code>--config, -c</code></td><td>Path to config.json</td><td><code>config.json</code></td></tr>
        <tr><td><code>--webui-port</code></td><td>WebUI control panel port</td><td><code>8081</code></td></tr>
      </tbody>
    </table>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">Method 2: Prebuilt Binary Archives</h2>
    <p class="docs-p">Self-contained archives packaged for Linux, Windows, and macOS (Intel & ARM64). Each archive contains the bundled executable, example configuration, and documentation.</p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>PowerShell (Windows)</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>Expand-Archive opencode2api-proxy-v1.2.0-win-x64.zip -DestinationPath opencode2api
cd opencode2api
Rename-Item config.example.json config.json
node opencode2api-proxy.js</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">Method 3: Cloudflare Workers (Serverless)</h2>
    <p class="docs-p">Fully standalone serverless deployment without Node dependencies. Includes self-healing rotation, 30-day HMAC session persistence, and one-click remote self-updating.</p>
    <div class="docs-callout tip">
      <strong>Single Bundle Serverless</strong>
      <span>Copy <code>worker/worker.js</code> directly into the Cloudflare Dashboard Workers editor or use our 1-click installer.</span>
    </div>
  </div>
</div>
`;
