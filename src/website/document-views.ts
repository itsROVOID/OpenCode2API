// HTML markup definitions for Website navbar and landing view matching Visible Grid style.

export const HEADER_NAV_HTML = `
<div class="header-wrapper-grid">
  <header id="site-header">
    <div class="header-brand-group">
      <button id="docs-sidebar-toggle" class="docs-sidebar-toggle" type="button" aria-label="Toggle documentation navigation" aria-expanded="false" title="Documentation Navigation">
        <span class="hamburger-box">
          <span class="hamburger-line line-1"></span>
          <span class="hamburger-line line-2"></span>
          <span class="hamburger-line line-3"></span>
        </span>
      </button>
      <a href="/" class="site-brand-wrap" data-navigate="/" role="button" aria-label="OpenCode2API Home">
        <div class="site-brand-logo">
          <svg width="20" height="20" viewBox="0 0 256 256" fill="none"><path d="M 16.713 140.619 A 112 112 0 0 1 125.392 16.030 L 107.759 98.989 A 52.557 52.557 0 0 1 56.350 140.619 Z M 137.676 16.419 A 112 112 0 0 1 239.287 140.619 L 153.837 140.619 A 34.464 34.464 0 0 1 120.125 98.989 Z M 80.076 229.229 A 112 112 0 0 1 18.761 152.715 L 53.779 152.715 A 34.464 34.464 0 0 1 87.491 194.345 Z M 237.239 152.715 A 112 112 0 0 1 91.455 233.870 L 99.857 194.345 A 52.557 52.557 0 0 1 151.266 152.715 Z" fill="currentColor" fill-rule="evenodd"/></svg>
        </div>
        <span>OpenCode2API</span>
      </a>
    </div>
    <nav class="site-nav">
      <a class="nav-link" href="/download" data-route="download" data-navigate="/download">Download</a>
      <span class="nav-splitter-dot">•</span>
      <a class="nav-link" href="/deploy" data-route="deploy" data-navigate="/deploy">Deploy</a>
      <span class="nav-splitter-dot">•</span>
      <a class="nav-link" href="/docs" data-route="docs" data-navigate="/docs">Documentation</a>
    </nav>
    <div class="header-actions">
      <a href="https://github.com/itsROVOID/OpenCode2API" target="_blank" rel="noopener noreferrer" class="github-repo-card" title="Star on GitHub" aria-label="Star OpenCode2API on GitHub">
        <svg class="gh-icon" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
        <span class="gh-text">STAR</span>
        <span class="github-star-badge" id="github-stars-count">...</span>
      </a>
      <div class="theme-combobox-wrapper">
        <button id="theme-toggle-btn" class="theme-toggle-btn" type="button" aria-label="Switch theme" aria-haspopup="listbox" aria-expanded="false" title="Switch theme">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
        </button>
        <div id="theme-combobox-menu" class="theme-combobox-menu" role="listbox" aria-label="Select theme" hidden>
          <button class="theme-option" type="button" role="option" data-theme-value="system">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            <span>System</span>
          </button>
          <button class="theme-option" type="button" role="option" data-theme-value="dark">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
            <span>Dark</span>
          </button>
          <button class="theme-option" type="button" role="option" data-theme-value="light">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
            <span>Light</span>
          </button>
        </div>
      </div>
      <button id="mobile-menu-toggle" class="mobile-menu-toggle" type="button" aria-label="Toggle navigation menu" aria-expanded="false" title="Toggle navigation menu">
        <span class="hamburger-box">
          <span class="hamburger-line line-1"></span>
          <span class="hamburger-line line-2"></span>
          <span class="hamburger-line line-3"></span>
        </span>
      </button>
    </div>
  </header>
  <div id="mobile-menu-drawer" class="mobile-menu-drawer" aria-hidden="true">
    <div class="mobile-menu-links">
      <a class="mobile-menu-link" href="/download" data-route="download" data-navigate="/download">Download</a>
      <a class="mobile-menu-link" href="/deploy" data-route="deploy" data-navigate="/deploy">Deploy</a>
      <a class="mobile-menu-link" href="/docs" data-route="docs" data-navigate="/docs">Documentation</a>
    </div>
    <div class="mobile-menu-footer">
      <span class="mobile-theme-label">Theme</span>
      <div class="mobile-theme-switches">
        <button class="mobile-theme-btn" data-theme-value="system">System</button>
        <button class="mobile-theme-btn" data-theme-value="dark">Dark</button>
        <button class="mobile-theme-btn" data-theme-value="light">Light</button>
      </div>
    </div>
  </div>
  </header>
</div>
`;

export const LANDING_VIEW_HTML = `
<section id="landing-view" class="site-main-view">
  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="hero-box-frame">
    <span class="corner-box box-tl" aria-hidden="true"></span>
    <span class="corner-box box-tr" aria-hidden="true"></span>
    <span class="corner-box box-bl" aria-hidden="true"></span>
    <span class="corner-box box-br" aria-hidden="true"></span>

    <div class="hero-section">
      <h1 class="hero-headline">OpenCode2API</h1>
      <div class="hero-subtitle">One Endpoint // Every Model // Zero Compromise</div>

      <div class="hero-cta-group">
        <div class="hero-download-dropdown-wrap">
          <div class="hero-download-split-btn">
            <button id="btn-hero-download" class="hero-download-main-btn" type="button">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              <span id="hero-download-label">Download for Windows</span>
            </button>
            <button id="btn-hero-download-toggle" class="hero-download-toggle-btn" type="button" aria-label="Other platforms" aria-expanded="false" title="Other platforms">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>
          </div>
          <div id="hero-platform-menu" class="hero-platform-menu" hidden>
            <button class="platform-menu-item" type="button" data-platform="win">Windows (.exe / .zip)</button>
            <button class="platform-menu-item" type="button" data-platform="mac">macOS (.dmg / arm64)</button>
            <button class="platform-menu-item" type="button" data-platform="linux">Linux (.tar.gz / deb)</button>
          </div>
        </div>
        <button id="btn-hero-deploy" class="btn-ghost hero-deploy-btn" type="button">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM19 18H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C8.08 7.14 9.94 6 12 6c2.62 0 4.88 1.86 5.39 4.43l.3 1.5 1.53.11c1.56.1 2.78 1.41 2.78 2.96 0 1.65-1.35 3-3 3z"/></svg>
          <span>Deploy on Cloudflare</span>
        </button>
      </div>

      <div class="quickstart-row">
        <span class="quickstart-label">or install using NPM</span>
        <div class="quickstart-box">
          <code class="quickstart-code">npm install -g opencode2api-proxy</code>
          <button id="btn-copy-quickstart" class="quickstart-copy-btn" title="Copy command" aria-label="Copy command">
            <svg class="copy-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="scroll-section-bar">
    <div class="ticker-text">SCROLL // SCROLL // SCROLL</div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="bottom-hero-grid">
    <div class="bottom-hero-col">
      <h3 class="bottom-col-title">OpenAI & Anthropic & Responses</h3>
      <p class="bottom-col-desc">Zero-translation latency router transcoding requests on native paths without losing streaming fidelity or context state.</p>
    </div>
    <div class="bottom-hero-col">
      <h3 class="bottom-col-title">Autonomous 429 Hopping</h3>
      <p class="bottom-col-desc">Discovers live Cloudflare IPv6 edge pools via DoH (1.1.1.1), steers subrequests, and dynamically bypasses upstream quotas.</p>
    </div>
    <div class="bottom-hero-col">
      <h3 class="bottom-col-title">Full Context Preservation</h3>
      <p class="bottom-col-desc">Preserves deep reasoning history and long-token sequences without truncation or artificial tier downgrading.</p>
    </div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="manifesto-section">
    <p class="manifesto-text">Serve OpenCode Zen and Go models from a single unified router compatible with standard OpenAI, Anthropic Claude, and Responses clients. Features automatic key rotation, DoH edge routing, and a built-in AI Chat suite.</p>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>

  <div class="section-title-wrap">
    <h2 class="section-title">Built for Performance & Precision</h2>
    <p class="section-desc">Enterprise-grade architecture crafted for continuous uptime, model auto-discovery, and seamless compatibility.</p>
  </div>

  <div class="features-grid">
    <div class="feature-card">
      <div class="feature-num">01 // PROTOCOL</div>
      <div class="feature-card-content">
        <div class="feature-card-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
        </div>
        <div class="feature-card-text">
          <h3 class="feature-title">Tri-Protocol Transcoding</h3>
          <p class="feature-body">Serves OpenAI Chat Completions, Anthropic Messages, and OpenAI Responses simultaneously on native paths without translation lag.</p>
        </div>
      </div>
    </div>
    <div class="feature-card">
      <div class="feature-num">02 // RESILIENCE</div>
      <div class="feature-card-content">
        <div class="feature-card-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
        </div>
        <div class="feature-card-text">
          <h3 class="feature-title">Unlimited Lane & DoH Edge</h3>
          <p class="feature-body">Discovers live Cloudflare IPv6 edge pools via DoH (1.1.1.1), steers subrequests, and autonomously rotates identities across 429 quota walls.</p>
        </div>
      </div>
    </div>
    <div class="feature-card">
      <div class="feature-num">03 // INTERFACE</div>
      <div class="feature-card-content">
        <div class="feature-card-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
        </div>
        <div class="feature-card-text">
          <h3 class="feature-title">WebUI Suite & AI Chat</h3>
          <p class="feature-body">Built-in control panel with 30-day stateless HMAC sessions, real-time SSE streaming chat, IDE split-pane document preview, and remote self-updater.</p>
        </div>
      </div>
    </div>
    <div class="feature-card">
      <div class="feature-num">04 // FIDELITY</div>
      <div class="feature-card-content">
        <div class="feature-card-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg>
        </div>
        <div class="feature-card-text">
          <h3 class="feature-title">1M Context Preservation</h3>
          <p class="feature-body">Auto-discovers model catalogs with full context window preservation without down-tiering in free equivalents.</p>
        </div>
      </div>
    </div>
  </div>

  <div class="connector-gap">
    <div class="connector-line"></div>
  </div>
</section>
`;
