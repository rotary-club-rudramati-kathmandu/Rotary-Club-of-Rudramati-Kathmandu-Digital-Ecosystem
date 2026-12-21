import type { MetadataRoute } from "next";
import { clubContent } from "@/content/homepage";
import { getOptionalSiteUrl } from "@/lib/public-site";

const publicRoutes = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/leadership", changeFrequency: "monthly", priority: 0.7 },
  { path: "/areas-of-focus", changeFrequency: "monthly", priority: 0.7 },
  { path: "/projects", changeFrequency: "weekly", priority: 0.8 },
  { path: "/events", changeFrequency: "weekly", priority: 0.8 },
  { path: "/news", changeFrequency: "weekly", priority: 0.8 },
  { path: "/announcements", changeFrequency: "weekly", priority: 0.7 },
  { path: "/membership", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
] as const;

function parseDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getOptionalSiteUrl();
  if (!siteUrl) {
    return [];
  }

  const absolute = (path: string) => new URL(path, siteUrl).toString();

  const staticEntries: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: absolute(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Projects, news updates, and past activities all use the same published
  // project records in the Phase 2 content model.
  const detailEntries: MetadataRoute.Sitemap = clubContent.projects.flatMap(
    (project) => {
      const lastModified = parseDate(project.publishedDateIso);

      return ["/projects", "/news", "/events"].map((prefix) => ({
        url: absolute(`${prefix}/${project.slug}`),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "yearly" as const,
        priority: 0.6,
      }));
    },
  );

  return [...staticEntries, ...detailEntries];
}
