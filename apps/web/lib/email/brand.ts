import { colors } from "@rotary/shared";
import { clubContent } from "@/content/homepage";
import { parseConfiguredSiteUrl } from "@/lib/site-origin";

/**
 * Brand/source-of-truth values for transactional emails.
 *
 * Colours and typography come from the existing shared design tokens / web theme.
 * Logo uses the actual club logo asset already in the repository.
 *
 * IMPORTANT: No official standalone Rotary wheel artwork file was found in the
 * repository (searched for wheel/masterbrand/mark-of-excellence assets). The
 * club logo already contains Rotary identity; the wheel slot is omitted rather
 * than invented. If an official Rotary wheel asset is added, place it in
 * apps/web/public/brand and set EMAIL_ROTARY_WHEEL_PATH.
 */
export const emailBrand = {
  clubName: clubContent.club.name,
  shortName: clubContent.club.shortName,
  location: clubContent.club.location,
  contactEmail: clubContent.club.contact.email,
  meeting: clubContent.club.meeting,
  colors: {
    royal: colors.brand.royalBlue,
    royalDark: colors.brand.royalBlueDark,
    gold: colors.brand.gold,
    goldDark: colors.brand.goldDark,
    navy: colors.brand.navy,
    paper: colors.neutral.paper,
    surface: colors.neutral.surface,
    border: colors.neutral.border,
    borderStrong: colors.neutral.borderStrong,
    text: colors.text.primary,
    body: colors.text.body,
    muted: colors.text.muted,
    white: colors.neutral.white,
    success: colors.semantic.success,
    warning: colors.semantic.warning,
    error: colors.semantic.error,
  },
  fonts: {
    sans: "Arial, Helvetica, sans-serif",
    serif: "Georgia, 'Times New Roman', Times, serif",
  },
  logoPath: "/brand/rotary-club-logo.jpg",
  // No official standalone wheel asset is present in the repo.
  wheelPath: null as string | null,
} as const;

export type EmailBrand = typeof emailBrand;

export function getEmailSiteOrigin() {
  const configured = parseConfiguredSiteUrl()?.origin;
  return configured ?? process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "http://localhost:3000";
}

export function getBrandAssets() {
  const origin = getEmailSiteOrigin();
  return {
    logoUrl: new URL(emailBrand.logoPath, origin).toString(),
    wheelUrl: emailBrand.wheelPath
      ? new URL(emailBrand.wheelPath, origin).toString()
      : null,
    siteUrl: origin,
  };
}
