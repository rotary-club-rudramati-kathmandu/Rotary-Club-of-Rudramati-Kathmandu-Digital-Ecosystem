import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { colors } from "@rotary/shared";
import { site } from "@/content/homepage";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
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
    images: [
      {
        url: "/images/hero-book-distribution.webp",
        width: 1280,
        height: 960,
        alt: "Rotary volunteers and neighbours packing books and school supplies in Kathmandu.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rotary Club of Rudramati Kathmandu",
    description: site.description,
    images: ["/images/hero-book-distribution.webp"],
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
