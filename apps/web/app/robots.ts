import type { MetadataRoute } from "next";
import { getOptionalSiteUrl } from "@/lib/public-site";

/**
 * Keep private and authentication routes out of search results. Those pages
 * also set `robots: { index: false }`, and /auth responses carry
 * `X-Robots-Tag`, so this is the third layer of the same rule.
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getOptionalSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/member",
          "/member/",
          "/api",
          "/api/",
          "/auth",
          "/auth/",
          "/accept-invitation",
          "/pending-approval",
          "/membership-unavailable",
          "/access-denied",
          "/login",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    ...(siteUrl
      ? {
          sitemap: new URL("/sitemap.xml", siteUrl).toString(),
          host: siteUrl.origin,
        }
      : {}),
  };
}
