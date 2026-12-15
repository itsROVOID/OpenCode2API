// Architecture features grid and spec cards styles matching Visible Grid style.
export const WEBSITE_STYLES_FEATURES = `
.manifesto-section {
  position: relative;
  z-index: 10;
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  background: var(--grid-bg);
  padding: 44px 32px;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
}

.manifesto-text {
  max-width: 820px;
  margin: 0 auto;
  font-size: 15px;
  line-height: 1.75;
  color: var(--grid-text-muted);
  font-weight: 400;
  letter-spacing: 0.01em;
}

.section-title-wrap {
  position: relative;
  z-index: 10;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 52px 24px 30px;
  background: var(--grid-bg);
  border-top: 1px solid var(--grid-line);
}

.section-title {
  font-size: clamp(24px, 4vw, 36px);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--grid-text-main);
  text-align: center;
  line-height: 1.1;
  margin: 0;
}

.section-desc {
  font-size: 14px;
  color: var(--grid-text-muted);
  max-width: 600px;
  text-align: center;
  margin: 0 auto;
  line-height: 1.6;
}

.features-grid {
  position: relative;
  z-index: 10;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
  border-top: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  background: var(--grid-bg);
}

.feature-card {
  position: relative;
  z-index: 2;
  background: var(--grid-bg);
  border-right: 1px solid var(--grid-line);
  border-bottom: 1px solid var(--grid-line);
  border-radius: 0px !important;
  padding: 32px 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: background 0.2s ease;
}

.feature-card:nth-child(2n) {
  border-right: none;
}

.feature-card:nth-last-child(-n+2) {
  border-bottom: none;
}

.feature-card:hover {
  background: var(--grid-surface-hover);
}

.feature-num {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
  color: var(--grid-text-muted);
}

.feature-card-content {
  display: flex;
  align-items: flex-start;
  gap: 18px;
}

.feature-card-icon {
  flex-shrink: 0;
  color: var(--grid-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 2px;
}

.feature-card-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.feature-title {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--grid-text-main);
  line-height: 1.25;
}

.feature-body {
  font-size: 13px;
  color: var(--grid-text-muted);
  line-height: 1.6;
}

@media (max-width: 768px) {
  .features-grid { grid-template-columns: 1fr; }
  .feature-card { border-right: none; border-bottom: 1px solid var(--grid-line); }
  .feature-card:last-child { border-bottom: none; }
}
`;
