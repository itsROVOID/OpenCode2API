// Segmented group control styles: sliding pill, animation, active colors.
export const SEGMENTED_STYLES = `
.segmented-control {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: var(--surface-secondary);
  border: none;
  border-radius: var(--field-radius);
  padding: 3px;
  user-select: none;
  min-height: 38px;
  box-sizing: border-box;
}
.field .segmented-control,
.segmented-control.full-width {
  display: flex;
  width: 100%;
}
.field .segmented-control .segmented-btn,
.segmented-control.full-width .segmented-btn {
  flex: 1;
}
.segmented-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  width: 0;
  background: rgba(255, 255, 255, 0.14);
  border: none;
  border-radius: 7px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), width 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: none;
  z-index: 1;
}
.segmented-btn {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: transparent !important;
  border: none !important;
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  padding: 6px 14px;
  cursor: pointer;
  border-radius: 7px;
  transition: color 0.15s ease;
  text-align: center;
  outline: none;
  white-space: nowrap;
}
.segmented-btn svg { display: block; flex-shrink: 0; }
.segmented-btn:hover {
  color: var(--foreground);
}
.segmented-btn.active {
  color: #ffffff;
  font-weight: 600;
}
`;
