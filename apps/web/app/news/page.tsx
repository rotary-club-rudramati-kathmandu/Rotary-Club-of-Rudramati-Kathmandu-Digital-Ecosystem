import type { Metadata } from "next";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";
import { ProjectCard } from "@/components/site/project-card";

export const metadata: Metadata = {
  title: "News and Updates",
  description:
    "Read dated project updates sourced from Rotary Club of Rudramati Kathmandu's public service register.",
};

export default function NewsPage() {
  const projectUpdates = clubContent.projects
    .slice()
    .sort((a, b) => b.publishedDateIso.localeCompare(a.publishedDateIso));

  return (
    <main id="main">
      <PageIntro
        eyebrow="News & Updates"
        title="Project updates"
        description="The club's public site does not provide a separate news archive. These dated updates are drawn from official project reports and are presented as project updates, not as independent newsroom articles."
      />
      <section className="shell py-12 lg:py-16">
        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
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
      </section>
    </main>
  );
}
