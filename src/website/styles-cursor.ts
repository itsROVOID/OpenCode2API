// Styles for Target Cursor animation from React Bits.
export const WEBSITE_STYLES_CURSOR = `
.target-cursor {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  mix-blend-mode: difference;
}

.target-cursor__corner {
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  border-style: solid;
  border-color: #ffffff;
  transform-origin: 0 0;
  will-change: transform;
  pointer-events: none;
}

.target-cursor__dot {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 50%;
  background: #ffffff;
  will-change: transform;
  pointer-events: none;
}

.target-cursor__label {
  position: absolute;
  top: 0;
  left: 0;
  color: #ffffff;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  opacity: 0;
  will-change: transform, opacity;
  pointer-events: none;
}
`;
