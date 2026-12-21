/**
 * Rotary Club of Rudramati Kathmandu — shared design tokens.
 *
 * Framework-independent source of truth for the web app (Next.js) and the
 * mobile app (Expo / React Native). Do not import React or React Native code
 * into this package.
 *
 * Web: `apps/web/app/globals.css` mirrors these values as CSS custom
 * properties consumed by Tailwind v4.
 * Mobile: import directly, e.g. `import { colors, spacing } from "@rotary/shared";`
 *
 * Colour verification note
 * ------------------------
 * Royal Blue (#17458F) and Gold (#F7A81B) match the official Rotary palette
 * and the exported wireframe. Navy, warm neutral and the UI tints are
 * supporting values taken from the wireframe. Azure and Sky Blue are the
 * published Rotary secondary colours; the Rotary Brand Center could not be
 * reached from the build environment, so re-verify them before using them for
 * brand-critical artwork.
 */

export const colors = {
  brand: {
    royalBlue: "#17458F",
    royalBlueDark: "#123A78",
    gold: "#F7A81B",
    goldDark: "#E59A12",
    navy: "#082447",
    navySoft: "#0D2D55",
    azure: "#0067A0",
    skyBlue: "#00A2E0",
  },
  neutral: {
    white: "#FFFFFF",
    paper: "#F7F6F2",
    surface: "#EEF3FA",
    surfaceStrong: "#DCE7F5",
    border: "#E2E5EA",
    borderStrong: "#CBD2DC",
    borderOnDark: "#26456B",
  },
  text: {
    primary: "#082447",
    body: "#4A5568",
    muted: "#5C6675",
    inverse: "#FFFFFF",
    inverseMuted: "#C9D6E6",
    accent: "#17458F",
    onGold: "#082447",
  },
  semantic: {
    success: "#16634A",
    successBg: "#E9F5EF",
    warning: "#825100",
    warningBg: "#FFF2D7",
    error: "#B42318",
    errorBg: "#FDF0EF",
    info: "#17458F",
  },
  overlay: {
    scrim: "rgba(8, 36, 71, 0.55)",
    scrimStrong: "rgba(8, 36, 71, 0.78)",
  },
} as const;

export const typography = {
  families: {
    primary: '"Open Sans", Arial, Helvetica, sans-serif',
    secondary: 'Georgia, "Times New Roman", Times, serif',
  },
  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    md: 18,
    lg: 20,
    xl: 24,
    "2xl": 30,
    "3xl": 36,
    "4xl": 40,
    "5xl": 48,
    "6xl": 60,
  },
  lineHeights: {
    tight: 1.1,
    snug: 1.25,
    normal: 1.5,
    relaxed: 1.65,
  },
  letterSpacing: {
    eyebrow: "0.14em",
    tight: "-0.02em",
    normal: "0em",
  },
} as const;

/** 4px base spacing scale. Values are logical pixels. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
} as const;

/** Border radii in logical pixels. */
export const radii = {
  none: 0,
  sm: 2,
  md: 4,
  lg: 6,
  xl: 8,
  "2xl": 12,
  full: 9999,
} as const;

/** Elevation values, portable to React Native (shadow* props). */
export const shadows = {
  none: {
    offsetX: 0,
    offsetY: 0,
    blurRadius: 0,
    spreadRadius: 0,
    color: "transparent",
  },
  card: {
    offsetX: 0,
    offsetY: 1,
    blurRadius: 2,
    spreadRadius: 0,
    color: "rgba(8, 36, 71, 0.06)",
  },
  raised: {
    offsetX: 0,
    offsetY: 8,
    blurRadius: 24,
    spreadRadius: 0,
    color: "rgba(8, 36, 71, 0.14)",
  },
} as const;

/** Minimum widths in logical pixels, matching Tailwind and `globals.css`. */
export const breakpoints = {
  xs: 420,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1440,
} as const;

export const layout = {
  /** Content width used by every section (1440 − 2 × 96). */
  maxWidth: 1248,
  /** Outer shell width (`maxWidth + 2 × shellGutter`). */
  shellMaxWidth: 1296,
  shellGutter: 24,
  /** Reading measure for long copy. */
  narrowWidth: 720,
  headerHeight: 84,
  heroMinHeight: 570,
  sectionSpacingDesktop: 96,
  sectionSpacingMobile: 56,
} as const;

/** Shared component dimensions. */
export const components = {
  buttonHeight: 48,
  buttonRadius: radii.md,
  iconChip: 44,
  avatar: 48,
  dateTile: 52,
  headerLogo: 44,
  footerLogo: 48,
  cardRadius: radii.xl,
  cardBorderWidth: 1,
  focusColumns: { desktop: 3, tablet: 2, mobile: 1 },
} as const;

export const designTokens = {
  colors,
  typography,
  spacing,
  radii,
  shadows,
  breakpoints,
  layout,
  components,
} as const;

export type DesignTokens = typeof designTokens;

/** CSS custom property names declared in `apps/web/app/globals.css`. */
export const cssVariables = {
  "color-royal": colors.brand.royalBlue,
  "color-royal-dark": colors.brand.royalBlueDark,
  "color-gold": colors.brand.gold,
  "color-gold-dark": colors.brand.goldDark,
  "color-navy": colors.brand.navy,
  "color-navy-soft": colors.brand.navySoft,
  "color-paper": colors.neutral.paper,
  "color-surface": colors.neutral.surface,
  "color-surface-strong": colors.neutral.surfaceStrong,
  "color-line": colors.neutral.border,
  "color-line-strong": colors.neutral.borderStrong,
  "color-line-dark": colors.neutral.borderOnDark,
  "color-body": colors.text.body,
  "color-muted": colors.text.muted,
  "color-inverse-muted": colors.text.inverseMuted,
  "color-success": colors.semantic.success,
  "color-success-bg": colors.semantic.successBg,
  "color-warning": colors.semantic.warning,
  "color-warning-bg": colors.semantic.warningBg,
  "color-error": colors.semantic.error,
  "color-error-bg": colors.semantic.errorBg,
  "radius-card": `${components.cardRadius}px`,
  "radius-button": `${components.buttonRadius}px`,
  "breakpoint-xs": `${breakpoints.xs}px`,
  "shell-max": `${layout.shellMaxWidth}px`,
  "shell-gutter": `${layout.shellGutter}px`,
  "header-height": `${layout.headerHeight}px`,
  "content-max": `${layout.maxWidth}px`,
} as const;

export type CssVariables = typeof cssVariables;
