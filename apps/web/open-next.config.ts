import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve the build-time route cache from Workers Static Assets. The public
// routes are prerendered and the member routes re-render at request time via
// `connection()`, so a read-only cache is enough here. Without any incremental
// cache, Cache Components forces a runtime render that never settles on
// workerd. Switch to the R2 incremental cache (plus a tag cache) before
// enabling ISR or on-demand revalidation in production.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
