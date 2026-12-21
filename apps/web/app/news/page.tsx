import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";
import { ProjectCard } from "@/components/site/project-card";
import { formatClubDate, getPublishedNews } from "@/lib/content";
import { resolveMediaSrc } from "@/lib/media";

export const metadata: Metadata = {
  title: "News and Updates",
  description:
    "Read news and dated project updates from Rotary Club of Rudramati Kathmandu.",
};

export const instant = false;

export default async function NewsPage() {
  await connection();
  const published = await getPublishedNews();

  const projectUpdates = clubContent.projects
    .slice()
    .sort((a, b) => b.publishedDateIso.localeCompare(a.publishedDateIso));

  return (
    <main id="main">
      <PageIntro
        eyebrow="News & Updates"
        title="News and project updates"
        description="Club announcements and updates, together with dated updates from official project reports."
      />
      <section className="shell py-12 lg:py-16">
        {published.length > 0 ? (
          <>
            <p className="eyebrow">Latest from the club</p>
            <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {published.map((article) => (
                <li key={article.id} className="rounded-card border border-line bg-white p-5 shadow-card">
                  {resolveMediaSrc(article.cover_image_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMediaSrc(article.cover_image_url)!}
                      alt={article.title}
                      className="mb-4 aspect-video w-full rounded-[6px] object-cover"
                    />
                  ) : null}
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-royal">
                    {article.category}
                    {article.published_at ? ` · ${formatClubDate(article.published_at)}` : ""}
                  </p>
                  <h2 className="mt-2 text-[18px] font-bold text-navy">{article.title}</h2>
                  <p className="mt-2 text-[14px] leading-relaxed text-body">{article.summary}</p>
                  <Link
                    href={`/news/${article.slug}`}
                    className="mt-4 inline-flex text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                  >
                    Read article →
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <div className={published.length > 0 ? "mt-14" : ""}>
          {published.length > 0 ? <p className="eyebrow">From the service register</p> : null}
          <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {projectUpdates.map((project) => (
              <li key={project.slug}>
                <ProjectCard
                  project={{
                    ...project,
                    category: `Project update · Published ${project.publishedDate}`,
                    description: project.summary,
                  }}
                  hrefPrefix="/news"
                  actionLabel="Read project update"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
