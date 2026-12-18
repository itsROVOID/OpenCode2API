import { CF_API_TOKEN_CREATE_URL } from "../config/version.js";

// HTML markup definitions for Download view, Cloudflare Deploy view, Documentation view, and Footer.

export const DOWNLOAD_VIEW_HTML = `
<section id="download-view" class="site-main-view hidden">
  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="download-header-box">
    <div class="release-badge-wrap">
      <span>LATEST RELEASE:</span>
      <span class="release-tag-highlight" id="download-release-tag">v1.2.0</span>
    </div>
    <h1 class="page-grid-headline">Download OpenCode2API</h1>
    <p class="page-grid-subtitle">Prebuilt standalone packages for every platform with zero external dependencies.</p>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="platforms-grid">
    <div class="platform-card" id="platform-card-win">
      <div class="platform-head">
        <div class="platform-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M0 0h11.377v11.372H0zm12.623 0H24v11.372H12.623zM0 12.623h11.377V24H0zm12.623 0H24V24H12.623z"/></svg></div>
        <div>
          <div class="platform-title">Windows</div>
          <div class="platform-desc">Windows 10, 11, Server (x64 / arm64)</div>
        </div>
      </div>
      <div class="platform-actions">
        <a id="dl-win-x64" class="asset-download-btn primary-arch"><span>Download ZIP (x64)</span><span class="arch-meta">64-bit</span></a>
        <a id="dl-win-arm64" class="asset-download-btn"><span>Download ZIP (ARM64)</span><span class="arch-meta">ARM64</span></a>
      </div>
    </div>

    <div class="platform-card" id="platform-card-mac">
      <div class="platform-head">
        <div class="platform-icon"><svg width="24" height="24" viewBox="0 0 128 128" fill="currentColor"><path d="M97.905 67.885c.174 18.8 16.494 25.057 16.674 25.137-.138.44-2.607 8.916-8.597 17.669-5.178 7.568-10.553 15.108-19.018 15.266-8.318.152-10.993-4.934-20.504-4.934-9.508 0-12.479 4.776-20.354 5.086-8.172.31-14.395-8.185-19.616-15.724C15.822 94.961 7.669 66.8 18.616 47.791c5.438-9.44 15.158-15.417 25.707-15.571 8.024-.153 15.598 5.398 20.503 5.398 4.902 0 14.106-6.676 23.782-5.696 4.051.169 15.421 1.636 22.722 12.324-.587.365-13.566 7.921-13.425 23.639M82.272 21.719c4.338-5.251 7.258-12.563 6.462-19.836-6.254.251-13.816 4.167-18.301 9.416-4.02 4.647-7.54 12.087-6.591 19.216 6.971.54 14.091-3.542 18.43-8.796"/></svg></div>
        <div>
          <div class="platform-title">macOS</div>
          <div class="platform-desc">Apple Silicon (M1/M2/M3/M4) & Intel</div>
        </div>
      </div>
      <div class="platform-actions">
        <a id="dl-mac-arm64" class="asset-download-btn primary-arch"><span>Download ZIP (Apple Silicon)</span><span class="arch-meta">M-Series</span></a>
        <a id="dl-mac-x64" class="asset-download-btn"><span>Download ZIP (Intel)</span><span class="arch-meta">x64</span></a>
      </div>
    </div>

    <div class="platform-card" id="platform-card-linux">
      <div class="platform-head">
        <div class="platform-icon"><svg width="24" height="24" viewBox="0 0 128 128" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M113.823 104.595c-1.795-1.478-3.629-2.921-5.308-4.525-1.87-1.785-3.045-3.944-2.789-6.678.147-1.573-.216-2.926-2.113-3.452.446-1.154.864-1.928 1.033-2.753.188-.92.178-1.887.204-2.834.264-9.96-3.334-18.691-8.663-26.835-2.454-3.748-5.017-7.429-7.633-11.066-4.092-5.688-5.559-12.078-5.633-18.981a47.564 47.564 0 00-1.081-9.475C80.527 11.956 77.291 7.233 71.422 4.7c-4.497-1.942-9.152-2.327-13.901-1.084-6.901 1.805-11.074 6.934-10.996 14.088.074 6.885.417 13.779.922 20.648.288 3.893-.312 7.252-2.895 10.34-2.484 2.969-4.706 6.172-6.858 9.397-1.229 1.844-2.317 3.853-3.077 5.931-2.07 5.663-3.973 11.373-7.276 16.5-1.224 1.9-1.363 4.026-.494 6.199.225.563.363 1.429.089 1.882-2.354 3.907-5.011 7.345-10.066 8.095-3.976.591-4.172 1.314-4.051 5.413.1 3.337.061 6.705-.28 10.021-.363 3.555.008 4.521 3.442 5.373 7.924 1.968 15.913 3.647 23.492 6.854 3.227 1.365 6.465.891 9.064-1.763 2.713-2.771 6.141-3.855 9.844-3.859 6.285-.005 12.572.298 18.86.369 1.702.02 2.679.653 3.364 2.199.84 1.893 2.26 3.284 4.445 3.526 4.193.462 8.013-.16 11.19-3.359 3.918-3.948 8.436-7.066 13.615-9.227 1.482-.619 2.878-1.592 4.103-2.648 2.231-1.922 2.113-3.146-.135-5zM62.426 24.12c.758-2.601 2.537-4.289 5.243-4.801 2.276-.43 4.203.688 5.639 3.246 1.546 2.758 2.054 5.64.734 8.658-1.083 2.474-1.591 2.707-4.123 1.868-.474-.157-.937-.343-1.777-.652.708-.594 1.154-1.035 1.664-1.382 1.134-.772 1.452-1.858 1.346-3.148-.139-1.694-1.471-3.194-2.837-3.175-1.225.017-2.262 1.167-2.4 2.915-.086 1.089.095 2.199.173 3.589-3.446-1.023-4.711-3.525-3.662-7.118zm-12.75-2.251c1.274-1.928 3.197-2.314 5.101-1.024 2.029 1.376 3.547 5.256 2.763 7.576-.285.844-1.127 1.5-1.716 2.241l-.604-.374c-.23-1.253-.276-2.585-.757-3.733-.304-.728-1.257-1.184-1.919-1.762-.622.739-1.693 1.443-1.757 2.228-.088 1.084.477 2.28.969 3.331.311.661 1.001 1.145 1.713 1.916l-1.922 1.51c-3.018-2.7-3.915-8.82-1.871-11.909zM87.34 86.075c-.203 2.604-.5 2.713-3.118 3.098-1.859.272-2.359.756-2.453 2.964a101.744 101.744 0 00-.012 7.753c.061 1.77-.537 3.158-1.755 4.393-6.764 6.856-14.845 10.105-24.512 8.926-4.17-.509-6.896-3.047-9.097-6.639.98-.363 1.705-.607 2.412-.894 3.122-1.27 3.706-3.955 1.213-6.277-1.884-1.757-3.986-3.283-6.007-4.892-1.954-1.555-3.934-3.078-5.891-4.629-1.668-1.323-2.305-3.028-2.345-5.188-.094-5.182.972-10.03 3.138-14.747 1.932-4.209 3.429-8.617 5.239-12.885.935-2.202 1.906-4.455 3.278-6.388 1.319-1.854 2.134-3.669 1.988-5.94-.084-1.276-.016-2.562-.016-3.843l.707-.352c1.141.985 2.302 1.949 3.423 2.959 4.045 3.646 7.892 3.813 12.319.67 1.888-1.341 3.93-2.47 5.927-3.652.497-.294 1.092-.423 1.934-.738 2.151 5.066 4.262 10.033 6.375 15 1.072 2.524 1.932 5.167 3.264 7.547 2.671 4.775 4.092 9.813 4.07 15.272-.012 2.83.137 5.67-.081 8.482z"/></svg></div>
        <div>
          <div class="platform-title">Linux</div>
          <div class="platform-desc">Ubuntu, Debian, Fedora, Arch, Alpine</div>
        </div>
      </div>
      <div class="platform-actions">
        <a id="dl-linux-x64" class="asset-download-btn primary-arch"><span>Download ZIP (x64)</span><span class="arch-meta">glibc/musl</span></a>
        <a id="dl-linux-arm64" class="asset-download-btn"><span>Download ZIP (ARM64)</span><span class="arch-meta">aarch64</span></a>
      </div>
    </div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="other-methods-card">
    <div class="methods-row">
      <div class="method-item">
        <div class="method-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg> Cloudflare Serverless Bundle</div>
        <p class="method-desc">Deploy directly onto Cloudflare Workers with zero local dependencies and full control WebUI.</p>
        <div class="worker-bundle-actions">
          <a id="dl-worker-script" class="worker-dl-btn">Download worker.js</a>
          <button id="btn-copy-worker-script" class="worker-copy-icon-btn" title="Copy worker.js" aria-label="Copy worker.js">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          </button>
        </div>
      </div>
      <div class="method-item">
        <div class="method-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M0 7.334v8h6.666v1.332H12v-1.332h12v-8H0zm6.666 6.666H4V9.999h2.666v4.001zm4 0h-2.666V8.667h2.666v5.333zm10.668 0h-2.668v-4.001H16V8.667h5.334v5.333z"/></svg> Node.js & npm Registry</div>
        <p class="method-desc">Install globally via npm or run instantaneously with npx:</p>
        <div class="command-snippet-bar">
          <code>npm install -g opencode2api-proxy</code>
          <button id="btn-copy-npm-install" class="code-copy-icon-btn" title="Copy command" aria-label="Copy command">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          </button>
        </div>
        <div class="command-snippet-bar" style="margin-top:4px">
          <code>npx opencode2api-proxy start</code>
          <button id="btn-copy-npx-run" class="code-copy-icon-btn" title="Copy command" aria-label="Copy command">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</section>
`;

export const DEPLOY_VIEW_HTML = `
<section id="deploy-view" class="site-main-view hidden">
  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="deploy-header-box">
    <h1 class="page-grid-headline">Deploy to Cloudflare Workers</h1>
    <p class="page-grid-subtitle">Deploy a 24/7 serverless gateway with official 1-click provisioning, Wrangler CLI, or manual script installation.</p>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="deploy-card">
    <div class="deploy-card-title">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg>
      <span>1-Click Cloudflare Deploy</span>
    </div>
    <p class="deploy-guide-callout" style="margin-top:8px">Deploy directly to your Cloudflare account using Cloudflare's official Workers Deploy service. Zero setup, zero browser CORS restrictions.</p>
    <a id="btn-cf-one-click" class="btn-primary cf-one-click-btn" href="https://deploy.workers.cloudflare.com/?url=https://github.com/itsROVOID/OpenCode2API" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;margin-top:12px;font-weight:600">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/></svg>
      <span>Deploy with Cloudflare Workers ↗</span>
    </a>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="deploy-card">
    <div class="deploy-card-title">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
      <span>API Token Deployment</span>
    </div>

    <div class="deploy-step">
      <div class="step-label">
        <span class="step-number">1</span>
        <span>Create Cloudflare API Token</span>
      </div>
      <div class="deploy-guide-callout">
        Required permissions: <strong>Workers Scripts: Edit</strong> and <strong>Account Settings: Read</strong>.<br>
        <a href="${CF_API_TOKEN_CREATE_URL}" target="_blank" rel="noopener noreferrer">Open Cloudflare Token Creator ↗</a>
      </div>
    </div>

    <div class="deploy-step">
      <div class="step-label">
        <span class="step-number">2</span>
        <span>Paste API Token</span>
      </div>
      <div class="deploy-input-wrap">
        <input id="cf-deploy-token" class="deploy-input" type="password" placeholder="Paste your Cloudflare API Token here...">
        <button id="btn-paste-token" class="deploy-paste-btn" type="button" title="Paste API Token" aria-label="Paste API Token">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
        </button>
      </div>
      <div id="deploy-token-status"></div>
    </div>

    <button id="btn-auto-deploy" class="btn-primary" style="width:100%" disabled>Deploy Worker</button>
    <div id="deploy-result-container" class="deploy-result-box hidden"></div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="deploy-card">
    <div class="deploy-card-title">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
      <span>Wrangler CLI Deploy</span>
    </div>
    <p class="deploy-guide-callout" style="margin-top:8px">Clone the repository and deploy in seconds from your terminal via Cloudflare Wrangler:</p>
    <div class="command-snippet-bar" style="margin-top:8px">
      <code>git clone https://github.com/itsROVOID/OpenCode2API.git && cd OpenCode2API && npx wrangler deploy</code>
      <button id="btn-copy-wrangler-deploy" class="code-copy-icon-btn" title="Copy command" aria-label="Copy command">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      </button>
    </div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="fallback-box" id="deploy-fallback-container">
    <div class="fallback-head">
      <div class="deploy-card-title">
        <span>Manual Fallback: worker.js</span>
      </div>
      <div class="fallback-actions-group">
        <button id="btn-dl-fallback-worker" class="fallback-icon-btn" title="Download worker.js" aria-label="Download worker.js">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        </button>
        <button id="btn-copy-worker-code" class="fallback-icon-btn" title="Copy worker.js" aria-label="Copy worker.js">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        </button>
      </div>
    </div>
    <p class="fallback-desc">The latest compiled Cloudflare Worker script fetched directly from GitHub:</p>
    <div class="fallback-code-wrap">
      <pre class="fallback-code-viewer" id="fallback-worker-code">// Loading worker.js...</pre>
    </div>
    <ol class="manual-steps-list">
      <li>Log into <a href="https://dash.cloudflare.com" target="_blank" rel="noopener noreferrer" style="color:var(--foreground);text-decoration:underline">dash.cloudflare.com</a> → <strong>Workers & Pages</strong> → <strong>Create application</strong>.</li>
      <li>Name your worker <code>opencode2api-proxy</code> (or anything you like) and click <strong>Deploy</strong>.</li>
      <li>Click <strong>Edit code</strong>, paste the script above, and click <strong>Deploy</strong>.</li>
      <li>Under <strong>Settings → Variables</strong>, set <code>ADMIN_PASSWORD</code> and your keys.</li>
    </ol>
  </div>
</section>
`;

export const DOCS_VIEW_HTML = `
<section id="docs-view" class="site-main-view hidden">
  <div id="docs-sidebar-backdrop" class="docs-sidebar-backdrop"></div>
  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>
  <div class="docs-container-grid">
    <aside id="docs-sidebar">
      <div class="docs-search-wrap">
        <span class="docs-search-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></span>
        <input id="docs-search" class="docs-search-input" type="text" placeholder="Search documentation...">
        <kbd id="docs-search-shortcut" class="docs-search-kbd">Ctrl K</kbd>
      </div>
      <nav id="docs-nav"></nav>
    </aside>
    <main id="docs-main">
      <article id="docs-article"></article>
    </main>
  </div>
</section>
`;

export const FOOTER_HTML = `
<footer class="site-footer">
  <div class="footer-content">
    <div class="footer-left">
      <span>© 2026 OpenCode2API. Released under GNU GPL v3.</span>
      <span class="footer-credit">Made by <a href="https://rovoid.tech" target="_blank" rel="noopener noreferrer">ROVOID</a></span>
    </div>
    <div class="footer-links">
      <a href="https://github.com/itsROVOID/OpenCode2API" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="https://github.com/itsROVOID/OpenCode2API/issues" target="_blank" rel="noopener noreferrer">Issues</a>
      <a href="/docs" data-navigate="/docs">Documentation</a>
      <a href="/download" data-navigate="/download">Download</a>
    </div>
  </div>
</footer>
<div id="toast"></div>
`;
