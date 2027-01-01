import { colors as tokens, spacing as tokenSpacing } from '@rotary/shared';
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: tokens.text.primary,
    background: tokens.neutral.white,
    backgroundElement: tokens.neutral.surface,
    backgroundSelected: tokens.neutral.surfaceStrong,
    textSecondary: tokens.text.muted,
  },
  dark: {
    text: tokens.text.inverse,
    background: tokens.brand.navy,
    backgroundElement: tokens.brand.navySoft,
    backgroundSelected: tokens.neutral.borderOnDark,
    textSecondary: tokens.text.inverseMuted,
  },
  brand: {
    royal: tokens.brand.royalBlue,
    royalDark: tokens.brand.royalBlueDark,
    gold: tokens.brand.gold,
    goldDark: tokens.brand.goldDark,
    navy: tokens.brand.navy,
    navySoft: tokens.brand.navySoft,
    paper: tokens.neutral.paper,
    surface: tokens.neutral.surface,
    border: tokens.neutral.border,
    body: tokens.text.body,
    muted: tokens.text.muted,
    white: tokens.neutral.white,
    success: tokens.semantic.success,
    successBg: tokens.semantic.successBg,
    warning: tokens.semantic.warning,
    warningBg: tokens.semantic.warningBg,
    error: tokens.semantic.error,
    errorBg: tokens.semantic.errorBg,
    onGold: tokens.text.onGold,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'sans-serif',
    serif: 'serif',
    rounded: 'sans-serif',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: tokenSpacing[1],
  two: tokenSpacing[2],
  three: tokenSpacing[4],
  four: tokenSpacing[6],
  five: tokenSpacing[8],
  six: tokenSpacing[16],
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
