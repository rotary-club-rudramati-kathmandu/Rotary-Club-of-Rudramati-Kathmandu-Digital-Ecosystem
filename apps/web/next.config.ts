import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Auth emails redirect to NEXT_PUBLIC_SITE_URL, which is http://127.0.0.1:3001
  // for local development. Next.js blocks dev assets for hosts other than
  // localhost unless they are listed here, and a blocked asset means the
  // callback page never hydrates, so invitation and recovery links stall.
  allowedDevOrigins: ["127.0.0.1"],
  transpilePackages: ["@rotary/shared"],
  async headers() {
    return [
      {
        // Callback and recovery URLs carry access tokens in the fragment and,
        // after a PKCE exchange, a one-time code. Never leak them by referrer.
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
