// Documentation content part 2: Universal API Reference and Model Catalog & Routing.

export const DOC_API_REFERENCE = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / API & Protocols / API Reference</div>
  <h1 class="docs-title">Universal API Reference</h1>
  <p class="docs-p">OpenCode2API-Proxy speaks OpenAI Chat Completions, Anthropic Messages, and OpenAI Responses natively at the same time.</p>

  <div class="docs-section">
    <h2 class="docs-h2">1. OpenAI Chat Completions</h2>
    <p class="docs-p">Endpoint: <code>POST /v1/chat/completions</code></p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>JSON Payload</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>{
  "model": "deepseek-v4.1-flash",
  "messages": [
    { "role": "system", "content": "You are a concise programming assistant." },
    { "role": "user", "content": "Write a quicksort implementation in TypeScript." }
  ],
  "stream": true,
  "temperature": 0.2
}</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">2. Anthropic Messages</h2>
    <p class="docs-p">Endpoint: <code>POST /v1/messages</code></p>
    <div class="docs-code-block">
      <div class="docs-code-header"><span>JSON Payload</span><button class="docs-code-copy-btn" title="Copy code" aria-label="Copy code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button></div>
      <pre class="docs-code-pre"><code>{
  "model": "claude-haiku-5-5",
  "messages": [{ "role": "user", "content": "Explain SSE streaming." }],
  "max_tokens": 1024,
  "stream": true
}</code></pre>
    </div>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">3. OpenAI Responses API</h2>
    <p class="docs-p">Endpoint: <code>POST /v1/responses</code></p>
    <p class="docs-p">Full support for the modern OpenAI Responses format with multi-turn conversation threads and structured tools.</p>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">4. Model Catalog & Health Endpoints</h2>
    <table class="docs-table">
      <thead><tr><th>Route</th><th>Method</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td><code>/v1/models</code></td><td>GET</td><td>Lists all models with context windows, limits, and capabilities</td></tr>
        <tr><td><code>/v1/health</code></td><td>GET</td><td>Health check verifying router availability</td></tr>
        <tr><td><code>/v1/unlimited/doctor</code></td><td>GET</td><td>IPv6 edge pool diagnostics and hop latency metrics</td></tr>
      </tbody>
    </table>
  </div>
</div>
`;

export const DOC_MODELS = `
<div class="docs-article">
  <div class="docs-breadcrumb">Documentation / API & Protocols / Model Catalog & Routing</div>
  <h1 class="docs-title">Model Catalog & Dual-Lane Routing</h1>
  <p class="docs-p">The router automatically discovers available models across Zen and Go tiers, dynamically populates capability descriptors, and auto-routes traffic.</p>

  <div class="docs-section">
    <h2 class="docs-h2">Dynamic Model Auto-Discovery</h2>
    <p class="docs-p">Instead of relying on hardcoded static tables that easily become outdated, OpenCode2API dynamically introspects live upstream catalogs in real time:</p>
    <ul class="docs-p" style="padding-left: 20px; display: flex; flex-direction: column; gap: 8px;">
      <li><strong>Catalog Introspection:</strong> Queries <code>/v1/models</code> directly to discover newly available models across Zen and Go tiers without requiring updates or redeployment.</li>
      <li><strong>Context Window Preservation:</strong> Automatically detects full context windows (up to 1,000,000 tokens) without down-tiering or truncation.</li>
      <li><strong>Modalities & Capabilities:</strong> Introspects multimodal inputs, reasoning tokens, and structured outputs dynamically from upstream metadata.</li>
      <li><strong>Intelligent Tier Routing:</strong> Automatically steers requests to the optimal lane based on model availability, key quotas, and tier status.</li>
    </ul>
  </div>

  <div class="docs-section">
    <h2 class="docs-h2">Unlimited Dual-Lane Resilience</h2>
    <p class="docs-p">The router deploys an innovative self-healing architecture:</p>
    <ul class="docs-p" style="padding-left: 20px; display: flex; flex-direction: column; gap: 8px;">
      <li><strong>DoH IPv6 Edge Pools:</strong> Resolves live Cloudflare edge IPs via DNS-over-HTTPS (<code>1.1.1.1/dns-query</code>) to bypass burned subnets.</li>
      <li><strong>Autonomous Hop Rotation:</strong> Rotates device, session, and project identity tokens on 429 rate limit or quota triggers (up to 8 hops).</li>
      <li><strong>Kilo Free Gateway Failover:</strong> Seamless automatic failover preventing downtime during upstream tier exhaustion.</li>
    </ul>
  </div>
</div>
`;
