import "server-only";

import { parseConfiguredSiteUrl } from "./site-origin";

/**
 * Metadata routes must still build when no production origin is configured.
 * Return null instead of failing the build; the deployment runbook requires
 * NEXT_PUBLIC_SITE_URL in production.
 */
export function getOptionalSiteUrl(): URL | null {
  try {
    return parseConfiguredSiteUrl() ?? null;
  } catch (error) {
    console.warn(
      "NEXT_PUBLIC_SITE_URL is invalid; metadata routes will omit absolute URLs.",
      error,
    );
    return null;
  }
}
