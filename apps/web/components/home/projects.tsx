import Image from "next/image";
import { projects } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";
import { SampleLabel } from "../ui/sample-label";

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
            <li
              key={project.title}
              className="overflow-hidden rounded-card border border-line bg-white shadow-card"
            >
              <div className="relative aspect-[2/1] bg-surface">
                <Image
                  src={project.image}
                  alt={project.imageAlt}
                  width={900}
                  height={450}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="size-full object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-royal">
                  {project.category}
                </p>
                <h3 className="mt-3 text-[18px] font-bold leading-snug text-navy">
                  {project.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-body">
                  {project.description}
                </p>
                <div className="mt-4">
                  <SampleLabel>Learn more</SampleLabel>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
