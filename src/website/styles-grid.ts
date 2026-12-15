// Visible Grid layout, continuous 4-bar spine, corner crosshairs, and retro-tech UI tokens.

export const WEBSITE_STYLES_GRID = `
:root {
  --grid-line: #3f3f46;
  --grid-line-dashed: var(--grid-line);
  --dashed-pattern: repeating-linear-gradient(to bottom, var(--grid-line) 0px, var(--grid-line) 10px, transparent 10px, transparent 24px);
  --grid-bg: #09090b;
  --grid-surface: #101014;
  --grid-surface-hover: #18181c;
  --grid-text-main: #f5f5f0;
  --grid-text-muted: #8e8e93;
}

[data-theme="light"] {
  --grid-line: #a1a1aa;
  --grid-line-dashed: #71717a;
  --dashed-pattern: repeating-linear-gradient(to bottom, var(--grid-line) 0px, var(--grid-line) 10px, transparent 10px, transparent 24px);
  --grid-bg: #f5f5f7;
  --grid-surface: #ffffff;
  --grid-surface-hover: #e4e4e7;
  --grid-text-main: #09090b;
  --grid-text-muted: #3f3f46;
}

.site-grid-wrapper {
  display: flex;
  justify-content: center;
  align-items: stretch;
  width: 100%;
  min-height: 100vh;
  background: var(--grid-bg);
  position: relative;
}

.side-dot-bar {
  width: 96px;
  flex-shrink: 0;
  position: relative;
  background: var(--grid-bg);
  align-self: stretch;
  overflow: hidden;
  min-height: 0;
}

.side-dot-bar-left {
  background-image: var(--dashed-pattern), var(--dashed-pattern);
  background-size: 1px 100%, 1px 100%;
  background-repeat: repeat-y, repeat-y;
  background-position: left top, right top;
  background-color: var(--grid-bg);
}

.side-dot-bar-right {
  background-image: var(--dashed-pattern), var(--dashed-pattern);
  background-size: 1px 100%, 1px 100%;
  background-repeat: repeat-y, repeat-y;
  background-position: left top, right top;
  background-color: var(--grid-bg);
}

.dot-grid-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.visible-grid-container {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1300px;
  flex-shrink: 1;
  background-color: var(--grid-bg);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.visible-grid-container::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 1px;
  background: var(--dashed-pattern);
  z-index: 40;
  pointer-events: none;
}

.visible-grid-container::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 1px;
  background: var(--dashed-pattern);
  z-index: 40;
  pointer-events: none;
}

/* Connecting gap with center vertical line between sections */
.connector-gap {
  position: relative;
  height: 28px;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

.connector-line {
  width: 1px;
  height: 100%;
  background: var(--grid-line);
}

/* Exact corner rounded squares matching reference image */
.corner-box {
  position: absolute;
  width: 13px;
  height: 13px;
  border: 1px solid var(--grid-line);
  border-radius: 3px;
  background-color: var(--grid-bg) !important;
  box-shadow: 0 0 0 1px var(--grid-bg);
  pointer-events: none;
  z-index: 1000;
  box-sizing: border-box;
}

.corner-box.box-tl { top: 0; left: 0; transform: translate(-50%, -50%); }
.corner-box.box-tr { top: 0; right: 0; transform: translate(50%, -50%); }
.corner-box.box-bl { bottom: 0; left: 0; transform: translate(-50%, 50%); }
.corner-box.box-br { bottom: 0; right: 0; transform: translate(50%, 50%); }

.scroll-section-bar {
  position: relative;
  z-index: 20;
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  border-left: none;
  border-right: none;
  background: var(--grid-bg);
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scroll-section-bar .ticker-text {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
}

.bottom-hero-grid {
  position: relative;
  z-index: 10;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  background: var(--grid-bg);
}

.bottom-hero-col {
  padding: 26px 28px;
  border-right: 1px solid var(--grid-line);
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--grid-bg);
}

.bottom-hero-col:last-child {
  border-right: none;
}

.bottom-col-meta {
  font-family: ui-monospace, monospace;
  font-size: 10px;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--grid-text-muted);
}

.bottom-col-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--grid-text-main);
  text-transform: uppercase;
}

.bottom-col-desc {
  font-size: 13px;
  line-height: 1.5;
  color: var(--grid-text-muted);
}

@media (max-width: 1540px) {
  .visible-grid-container {
    max-width: calc(100vw - 230px);
  }
}

@media (max-width: 900px) {
  .side-dot-bar {
    width: 60px;
  }
  .visible-grid-container {
    max-width: calc(100vw - 130px);
  }
  .bottom-hero-grid {
    grid-template-columns: 1fr;
  }
  .bottom-hero-col {
    border-right: none;
    border-bottom: 1px solid var(--grid-line);
  }
  .bottom-hero-col:last-child {
    border-bottom: none;
  }
}

@media (max-width: 640px) {
  .side-dot-bar {
    display: none;
  }
  .visible-grid-container {
    max-width: 100%;
    border-left: none;
    border-right: none;
  }
}
`;
