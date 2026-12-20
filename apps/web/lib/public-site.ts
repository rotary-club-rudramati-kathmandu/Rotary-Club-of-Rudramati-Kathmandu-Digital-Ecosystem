import "server-only";

import { resolveMetadataSiteUrl } from "./site-origin";

/**
 * Metadata routes may omit absolute URLs during local builds and development.
 * Deployed production runtimes fail loudly when the configured origin is
 * missing, malformed, or not a public HTTPS origin.
 */
export function getOptionalSiteUrl(): URL | null {
  return resolveMetadataSiteUrl() ?? null;
}
