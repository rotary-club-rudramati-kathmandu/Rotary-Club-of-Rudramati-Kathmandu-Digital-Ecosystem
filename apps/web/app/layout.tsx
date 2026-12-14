import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { colors } from "@rotary/shared";
import { site } from "@/content/homepage";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  isPublicHttpsOrigin,
  parseConfiguredSiteUrl,
  requiresPublicSiteOrigin,
} from "@/lib/site-origin";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

const siteOrigin = parseConfiguredSiteUrl();

if (
  requiresPublicSiteOrigin() &&
  siteOrigin &&
  !isPublicHttpsOrigin(siteOrigin)
) {
  // Local production builds and the Wrangler preview may use a loopback URL.
  // A deployed Worker has no NEXTJS_ENV=development binding, so it still
  // requires a public HTTPS origin.
  throw new Error(
    "NEXT_PUBLIC_SITE_URL must be a public HTTPS origin in production.",
  );
}

const socialImageUrl = siteOrigin
  ? new URL("/brand/rotary-club-logo.jpg", siteOrigin).toString()
  : undefined;

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: siteOrigin } : {}),
  title: {
    default: "Rotary Club of Rudramati Kathmandu",
    template: "%s | Rotary Club of Rudramati Kathmandu",
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: site.name,
    title: "Rotary Club of Rudramati Kathmandu",
    description: site.description,
    ...(socialImageUrl
      ? {
          images: [
            {
              url: socialImageUrl,
              width: 1022,
              height: 1024,
              alt: "Official Rotary Club of Rudramati Kathmandu logo.",
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: "Rotary Club of Rudramati Kathmandu",
    description: site.description,
    ...(socialImageUrl ? { images: [socialImageUrl] } : {}),
  },
  other: {
    "msapplication-TileColor": colors.brand.royalBlue,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${openSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white">
        <a
          href="#main"
          className="sr-only rounded-[4px] bg-navy px-4 py-3 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100]"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
