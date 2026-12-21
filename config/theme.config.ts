import type { CSSProperties } from "react";

/**
 * Central theme configuration for Whiteboard.
 * Edit values here to update colors, typography stacks, and radii app-wide.
 *
 * To change the loaded Google Font family itself, update `app/fonts.ts`
 * (Next.js requires static literals in `next/font/google` calls).
 */
export const themeConfig = {
  colors: {
    canvas: "#f7f7f5",
    surface: "#ffffff",
    surfaceMuted: "#f2f2ee",
    ink: "#20211f",
    inkSecondary: "#5c5e58",
    inkMuted: "#767872",
    border: "#e8e8e4",
    borderStrong: "#d4d4ce",
    accent: "#20211f",
    accentHover: "#353632",
    accentSoft: "#efefeb",
    accentBorder: "#d6d6d0",
    danger: "#9f3e32",
    dangerHover: "#87342a",
    dangerSoft: "#f9efed",
    dangerBorder: "#e6cbc7",
    warning: "#8a641e",
    warningSoft: "#f9f3e5",
    warningBorder: "#e6d7b7",
    selection: "#e6e6e0",
    highlight: "#ede6c8",
    dotGridBg: "#f3f3ef",
    dotGridDot: "#d7d7d0",
  },
  radius: {
    sm: "6px",
    md: "8px",
    lg: "10px",
  },
  fonts: {
    sans: 'var(--font-sans-loaded), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: 'var(--font-mono-loaded), ui-monospace, SFMono-Regular, Menlo, monospace',
  },
} as const;

export const themeCssVars: CSSProperties = {
  "--wb-canvas": themeConfig.colors.canvas,
  "--wb-surface": themeConfig.colors.surface,
  "--wb-surface-muted": themeConfig.colors.surfaceMuted,
  "--wb-ink": themeConfig.colors.ink,
  "--wb-ink-secondary": themeConfig.colors.inkSecondary,
  "--wb-ink-muted": themeConfig.colors.inkMuted,
  "--wb-border": themeConfig.colors.border,
  "--wb-border-strong": themeConfig.colors.borderStrong,
  "--wb-accent": themeConfig.colors.accent,
  "--wb-accent-hover": themeConfig.colors.accentHover,
  "--wb-accent-soft": themeConfig.colors.accentSoft,
  "--wb-accent-border": themeConfig.colors.accentBorder,
  "--wb-danger": themeConfig.colors.danger,
  "--wb-danger-hover": themeConfig.colors.dangerHover,
  "--wb-danger-soft": themeConfig.colors.dangerSoft,
  "--wb-danger-border": themeConfig.colors.dangerBorder,
  "--wb-warning": themeConfig.colors.warning,
  "--wb-warning-soft": themeConfig.colors.warningSoft,
  "--wb-warning-border": themeConfig.colors.warningBorder,
  "--wb-selection": themeConfig.colors.selection,
  "--wb-highlight": themeConfig.colors.highlight,
  "--wb-dot-bg": themeConfig.colors.dotGridBg,
  "--wb-dot-color": themeConfig.colors.dotGridDot,
  "--wb-radius-sm": themeConfig.radius.sm,
  "--wb-radius-md": themeConfig.radius.md,
  "--wb-radius-lg": themeConfig.radius.lg,
  "--wb-font-sans": themeConfig.fonts.sans,
  "--wb-font-mono": themeConfig.fonts.mono,
} as CSSProperties;
