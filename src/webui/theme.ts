// HeroUI Exact Theme Customization (base=0, chroma=0, hue=0, lightness=0.9619)
// Ported from theme.css and heroui.com/en/themes dashboard template.
export const THEME_TOKENS = `
:root {
  color-scheme: light dark;
}

:root,
.dark,
[data-theme="dark"] {
  color-scheme: dark;

  /* Theme Colors (Dark Mode) */
  --accent: oklch(96.19% 0.0000 0.00);
  --accent-hover: oklch(90.00% 0.0000 0.00);
  --accent-foreground: oklch(15.00% 0.0000 0.00);
  --background: oklch(12.00% 0.0000 0.00);
  --border: oklch(28.00% 0.0000 0.00);
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --danger-foreground: #ffffff;
  --default: oklch(27.40% 0.0000 0.00);
  --default-foreground: oklch(99.11% 0 0);
  --field-background: oklch(21.03% 0.0000 0.00);
  --field-border: transparent;
  --field-foreground: oklch(99.11% 0.0000 0.00);
  --field-placeholder: oklch(70.50% 0.0000 0.00);
  --focus: oklch(96.19% 0.0000 0.00);
  --foreground: oklch(99.11% 0.0000 0.00);
  --muted: oklch(70.50% 0.0000 0.00);
  --overlay: oklch(21.03% 0.0000 0.00);
  --overlay-foreground: oklch(99.11% 0 0);
  --scrollbar: oklch(70.50% 0.0000 0.00);
  --segment: oklch(39.64% 0.0000 0.00);
  --segment-foreground: oklch(99.11% 0 0);
  --separator: oklch(25.00% 0.0000 0.00);
  --success: oklch(73.29% 0.1935 120.35);
  --success-foreground: oklch(21.03% 0.0059 120.35);
  --surface: oklch(21.03% 0.0000 0.00);
  --surface-foreground: oklch(99.11% 0.0000 0.00);
  --surface-secondary: oklch(25.70% 0.0000 0.00);
  --surface-secondary-foreground: oklch(99.11% 0.0000 0.00);
  --surface-tertiary: oklch(27.21% 0.0000 0.00);
  --surface-tertiary-foreground: oklch(99.11% 0.0000 0.00);
  --warning: oklch(82.03% 0.1388 45.88);
  --warning-foreground: oklch(21.03% 0.0059 45.88);
  --backdrop: rgba(0, 0, 0, 0.75);

  /* Border Radius */
  --radius: 1rem;
  --field-radius: 0.75rem;
  --disabled-opacity: 0.5;

  /* Backwards-compatibility aliases */
  --bg: var(--background);
  --bg-subtle: var(--surface-secondary);
  --surface-2: var(--surface-secondary);
  --text-1: var(--foreground);
  --text-2: var(--muted);
  --text-3: color-mix(in srgb, var(--muted) 65%, transparent);
  --border-1: var(--border);
  --border-2: var(--separator);
  --inverse-bg: var(--accent);
  --inverse-text: var(--accent-foreground);
  --inverse-hover: var(--accent-hover);
  --focus-ring: color-mix(in srgb, var(--accent) 30%, transparent);
  --ok: var(--success);
  --warn: var(--warning);
  --warn-bg: color-mix(in srgb, var(--warning) 15%, transparent);
  --bad: var(--danger);
  --bad-bg: color-mix(in srgb, var(--danger) 15%, transparent);

  /* Typography, scaling and layout */
  --fs-xs: 12px;
  --fs-sm: 13px;
  --fs-md: 14px;
  --fs-lg: 16px;
  --fs-xl: 20px;
  --fs-2xl: 24px;
  --fs-3xl: 30px;
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 20px;
  --sp-6: 24px;
  --sp-8: 32px;
  --sp-10: 40px;
  --sp-12: 48px;
  --r-sm: 6px;
  --r-md: 10px;
  --r-lg: 16px;
  --r-full: 9999px;
  --sidebar-w: 240px;
  --content-max: 1280px;
}

.light,
[data-theme="light"] {
  color-scheme: light;

  /* Theme Colors (Greyscale Light Mode) */
  --accent: oklch(0.20 0.0000 0.00);
  --accent-hover: oklch(0.28 0.0000 0.00);
  --accent-foreground: oklch(0.99 0.0000 0.00);
  --background: oklch(0.99 0.0000 0.00);
  --border: oklch(0.88 0.0000 0.00);
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --danger-foreground: #ffffff;
  --default: oklch(0.92 0.0000 0.00);
  --default-foreground: oklch(0.18 0.0000 0.00);
  --field-background: oklch(0.95 0.0000 0.00);
  --field-border: oklch(0.86 0.0000 0.00);
  --field-foreground: oklch(0.15 0.0000 0.00);
  --field-placeholder: oklch(0.50 0.0000 0.00);
  --focus: oklch(0.20 0.0000 0.00);
  --foreground: oklch(0.18 0.0000 0.00);
  --muted: oklch(0.48 0.0000 0.00);
  --overlay: oklch(1.00 0.0000 0.00);
  --overlay-foreground: oklch(0.18 0.0000 0.00);
  --scrollbar: oklch(0.70 0.0000 0.00);
  --segment: oklch(0.91 0.0000 0.00);
  --segment-foreground: oklch(0.18 0.0000 0.00);
  --separator: oklch(0.90 0.0000 0.00);
  --success: oklch(62.00% 0.1700 138.00);
  --success-foreground: #ffffff;
  --surface: oklch(0.96 0.0000 0.00);
  --surface-foreground: oklch(0.18 0.0000 0.00);
  --surface-secondary: oklch(0.93 0.0000 0.00);
  --surface-secondary-foreground: oklch(0.18 0.0000 0.00);
  --surface-tertiary: oklch(0.90 0.0000 0.00);
  --surface-tertiary-foreground: oklch(0.18 0.0000 0.00);
  --warning: oklch(75.00% 0.1500 55.00);
  --warning-foreground: oklch(0.20 0.0059 45.88);
  --backdrop: rgba(0, 0, 0, 0.35);

  /* Backwards-compatibility aliases for Light Mode */
  --bg: var(--background);
  --bg-subtle: var(--surface-secondary);
  --surface-2: var(--surface-secondary);
  --text-1: var(--foreground);
  --text-2: var(--muted);
  --text-3: color-mix(in srgb, var(--muted) 65%, transparent);
  --border-1: var(--border);
  --border-2: var(--separator);
  --inverse-bg: var(--accent);
  --inverse-text: var(--accent-foreground);
  --inverse-hover: var(--accent-hover);
  --focus-ring: color-mix(in srgb, var(--accent) 30%, transparent);
  --ok: var(--success);
  --warn: var(--warning);
  --warn-bg: color-mix(in srgb, var(--warning) 15%, transparent);
  --bad: var(--danger);
  --bad-bg: color-mix(in srgb, var(--danger) 15%, transparent);
}
`;
