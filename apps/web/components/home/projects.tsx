import Image from "next/image";
import { projects } from "@/content/homepage";
import { ArrowLink } from "../ui/arrow-link";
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

        <div className="mt-14 grid items-center gap-10 border-t border-line pt-14 lg:grid-cols-2 lg:gap-[60px]">
          <figure className="mx-auto w-full max-w-[560px] lg:mx-0">
            <div className="relative aspect-[3/4] overflow-hidden rounded-card bg-surface">
              <Image
                src={projects.story.image.src}
                alt={projects.story.image.alt}
                fill
                sizes="(max-width: 640px) calc(100vw - 48px), 560px"
                className="size-full object-cover"
              />
            </div>
          </figure>

          <div>
            <p className="eyebrow">{projects.story.eyebrow}</p>
            <h3 className="section-title mt-5">{projects.story.title}</h3>
            <div className="mt-6">
              <ArrowLink href={projects.story.link.href}>
                {projects.story.link.label}
              </ArrowLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
