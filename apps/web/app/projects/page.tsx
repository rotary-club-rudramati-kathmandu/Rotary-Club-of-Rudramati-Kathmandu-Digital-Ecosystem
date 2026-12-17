import type { Metadata } from "next";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";
import { ProjectCard } from "@/components/site/project-card";

export const metadata: Metadata = {
  title: "Projects and Impact",
  description:
    "Explore service projects recorded by Rotary Club of Rudramati Kathmandu.",
};

export default function ProjectsPage() {
  return (
    <main id="main">
      <PageIntro
        eyebrow="Projects & Impact"
        title="Service in action"
        description="These project summaries are based on the club's publicly available service records. Beneficiary figures are reported by the club and have not been independently audited."
      />
      <section className="shell py-12 lg:py-16">
        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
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
        <p className="mt-8 text-[12px] leading-relaxed text-muted">
          Project photographs are not displayed while authorization is pending.
          Their source URLs and status are recorded in the Phase 2 image
          manifest.
        </p>
      </section>
    </main>
  );
}
