import { projects } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";
import { ProjectCard } from "../site/project-card";

export function Projects() {
  return (
    <section id="projects" className="bg-white py-14 lg:py-24">
      <div className="shell">
        <SectionHeading
          eyebrow={projects.eyebrow}
          title={projects.title}
          note={projects.note}
        />

        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {projects.items.map((project) => (
            <li key={project.slug}>
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
