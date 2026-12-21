import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { clubContent } from "@/content/homepage";
import { ProjectDetail } from "@/components/site/project-detail";
import { formatClubDateTime, getPublishedEventBySlug } from "@/lib/content";

type RouteProps = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);
  if (event) {
    return { title: `${event.title} — event`, description: event.description };
  }
  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) return {};
  return { title: `${project.title} — activity`, description: project.summary };
}

export default async function ActivityPage({ params }: RouteProps) {
  await connection();
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);

  if (event) {
    return (
      <main id="main">
        <section className="bg-navy py-14 text-white lg:py-20">
          <div className="shell max-w-4xl">
            <p className="eyebrow eyebrow--light">Club event</p>
            <h1 className="mt-5 text-[clamp(2rem,4.5vw,2.75rem)] font-bold leading-tight">
              {event.title}
            </h1>
            <p className="mt-4 text-[15px] text-inverse-muted">
              {formatClubDateTime(event.starts_at)}
              {event.ends_at ? ` – ${formatClubDateTime(event.ends_at)}` : ""}
            </p>
            {event.location ? (
              <p className="mt-1 text-[14px] text-inverse-muted">{event.location}</p>
            ) : null}
          </div>
        </section>
        <article className="shell max-w-3xl py-12 lg:py-16">
          <div className="whitespace-pre-line text-[16px] leading-[1.75] text-body">
            {event.description}
          </div>
          <p className="mt-10">
            <Link href="/events" className="font-semibold text-royal underline-offset-4 hover:underline">
              ← All events
            </Link>
          </p>
        </article>
      </main>
    );
  }

  const project = clubContent.projects.find((item) => item.slug === slug);
  if (!project) notFound();

  return <ProjectDetail project={project} kind="activity" />;
}
