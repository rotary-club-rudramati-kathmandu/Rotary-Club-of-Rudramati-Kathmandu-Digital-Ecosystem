import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { resolveMediaSrc } from "@/lib/media";
import { clubContent } from "@/content/homepage";
import { ProjectDetail } from "@/components/site/project-detail";
import { formatClubDate, getPublishedNewsBySlug } from "@/lib/content";

type RouteProps = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedNewsBySlug(slug);
  if (article) {
    return { title: article.title, description: article.summary };
  }
  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function NewsArticlePage({ params }: RouteProps) {
  await connection();
  const { slug } = await params;
  const article = await getPublishedNewsBySlug(slug);

  if (article) {
    return (
      <main id="main">
        <section className="bg-navy py-14 text-white lg:py-20">
          <div className="shell max-w-4xl">
            <p className="eyebrow eyebrow--light">{article.category}</p>
            <h1 className="mt-5 text-[clamp(2rem,4.5vw,2.75rem)] font-bold leading-tight">
              {article.title}
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-inverse-muted">
              {article.summary}
            </p>
            {article.published_at ? (
              <p className="mt-4 text-[13px] text-inverse-muted">
                Published {formatClubDate(article.published_at)}
              </p>
            ) : null}
          </div>
        </section>
        <article className="shell max-w-3xl py-12 lg:py-16">
          {resolveMediaSrc(article.cover_image_url) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveMediaSrc(article.cover_image_url)!}
              alt={article.title}
              className="mb-8 aspect-video w-full rounded-card object-cover"
            />
          ) : null}
          <div className="whitespace-pre-line text-[16px] leading-[1.75] text-body">
            {article.body || article.summary}
          </div>
          <p className="mt-10">
            <Link href="/news" className="font-semibold text-royal underline-offset-4 hover:underline">
              ← All news
            </Link>
          </p>
        </article>
      </main>
    );
  }

  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) notFound();

  return <ProjectDetail project={project} kind="update" />;
}
