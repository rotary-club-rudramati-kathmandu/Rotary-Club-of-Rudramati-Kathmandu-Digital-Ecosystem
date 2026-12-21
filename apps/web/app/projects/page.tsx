import type { Metadata } from "next";
import { connection } from "next/server";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";
import { ProjectCard } from "@/components/site/project-card";
import { formatClubDate, getPublishedProjects } from "@/lib/content";
import { resolveMediaSrc } from "@/lib/media";

export const metadata: Metadata = {
  title: "Projects and Impact",
  description:
    "Explore service projects recorded by Rotary Club of Rudramati Kathmandu.",
};

export const instant = false;

export default async function ProjectsPage() {
  await connection();
  const published = await getPublishedProjects();

  return (
    <main id="main">
      <PageIntro
        eyebrow="Projects & Impact"
        title="Service in action"
        description="Service projects published by the club, plus verified records from the club's public service register."
      />
      <section className="shell py-12 lg:py-16">
        {published.length > 0 ? (
          <>
            <p className="eyebrow">Published projects</p>
            <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {published.map((project) => (
                <li key={project.id}>
                  <ProjectCard
                    project={{
                      slug: project.slug,
                      title: project.title,
                      category: project.category,
                      description: project.summary,
                      date: project.project_date ? formatClubDate(project.project_date) : "Published update",
                      image: resolveMediaSrc(project.image_url),
                      imageAlt: resolveMediaSrc(project.image_url) ? project.title : null,
                    }}
                    actionLabel="View project details"
                  />
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <div className={published.length > 0 ? "mt-14" : ""}>
          {published.length > 0 ? <p className="eyebrow">Service register</p> : null}
          <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {clubContent.projects.map((project) => (
              <li key={project.slug}>
                <ProjectCard
                  project={{
                    ...project,
                    description: project.summary,
                  }}
                  actionLabel="View project details"
                />
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-8 text-[12px] leading-relaxed text-muted">
          Register records are based on the club&apos;s publicly available service
          records. Project photographs are not displayed while authorization is
          pending.
        </p>
      </section>
    </main>
  );
}
