import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { resolveMediaSrc } from "@/lib/media";
import { clubContent } from "@/content/homepage";
import { ProjectDetail } from "@/components/site/project-detail";
import {
  formatClubDate,
  getPublishedProjectBySlug,
} from "@/lib/content";

type RouteProps = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const published = await getPublishedProjectBySlug(slug);
  if (published) {
    return { title: published.title, description: published.summary };
  }
  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectPage({ params }: RouteProps) {
  await connection();
  const { slug } = await params;
  const published = await getPublishedProjectBySlug(slug);

  if (published) {
    return (
      <main id="main">
        <section className="bg-navy py-14 text-white lg:py-20">
          <div className="shell max-w-4xl">
            <p className="eyebrow eyebrow--light">{published.category}</p>
            <h1 className="mt-5 text-[clamp(2rem,4.5vw,2.75rem)] font-bold leading-tight">
              {published.title}
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-inverse-muted">
              {published.summary}
            </p>
            <p className="mt-4 text-[13px] text-inverse-muted">
              {published.project_date
                ? formatClubDate(published.project_date)
                : "Published project"}
              {published.location ? ` · ${published.location}` : ""}
            </p>
          </div>
        </section>
        <article className="shell max-w-3xl py-12 lg:py-16">
          {resolveMediaSrc(published.image_url) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveMediaSrc(published.image_url)!}
              alt={published.title}
              className="mb-8 aspect-video w-full rounded-card object-cover"
            />
          ) : null}
          <div className="whitespace-pre-line text-[16px] leading-[1.75] text-body">
            {published.body || published.summary}
          </div>
          <p className="mt-10">
            <Link href="/projects" className="font-semibold text-royal underline-offset-4 hover:underline">
              ← All projects
            </Link>
          </p>
        </article>
      </main>
    );
  }

  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) notFound();

  return <ProjectDetail project={project} kind="project" />;
}
