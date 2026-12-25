import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Admin media uploads allow up to 5 MB (MAX_UPLOAD_BYTES in
      // apps/web/app/actions/content.ts); Next.js defaults to 1 MB and rejects
      // larger multipart Server Action bodies before the action can run.
      bodySizeLimit: "6mb",
    },
    // Restoring a partially prerendered page inflates the resume data cache
    // with `maxOutputLength = 5 * maxPostponedStateSize` (500 MB by default).
    // This was originally added as a workaround for a workerd/OpenNext runtime
    // limit during Cloudflare evaluation. Keep it unchanged for now to avoid a
    // caching/resume behavior change during the Vercel hosting migration;
    // verify removal separately if/when runtime behavior is confirmed on Vercel.
    disableResumeDataCacheCompression: true,
  },
  // Auth emails redirect to NEXT_PUBLIC_SITE_URL. For local development that is
  // usually http://localhost:3000. Next.js blocks dev assets for hosts other
  // than localhost unless they are listed here, and a blocked asset means the
  // callback page never hydrates, so invitation and recovery links stall.
  allowedDevOrigins: ["127.0.0.1"],
  transpilePackages: ["@rotary/shared"],
  async headers() {
    const isProduction = process.env.NODE_ENV === "production";

    return [
      {
        // Baseline protections for every route. A strict Content-Security-Policy
        // is intentionally not set here; it needs a nonce-based rollout with the
        // Next.js runtime and must be verified before enabling.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          ...(isProduction
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
      {
        // Callback and recovery URLs carry access tokens in the fragment. Never
        // leak them by referrer or allow search engines to index these routes.
        source: "/auth/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
