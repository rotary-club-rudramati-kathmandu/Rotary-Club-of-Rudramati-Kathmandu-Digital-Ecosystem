import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "Rotary Areas of Focus",
  description:
    "Explore Rotary International's seven Areas of Focus and the club projects currently recorded in each area.",
};

export default function AreasOfFocusPage() {
  const { areasOfFocus, projects } = clubContent;

  return (
    <main id="main">
      <PageIntro
        eyebrow="Rotary’s Areas of Focus"
        title="Service shaped around community needs"
        description="Rotary International identifies seven Areas of Focus. The club examples shown here are limited to projects in the public service register reviewed for this site."
      />

      <section className="shell py-12 lg:py-16">
        <ul className="grid gap-5 md:grid-cols-2">
          {areasOfFocus.map((area) => {
            const examples = projects.filter((project) =>
              area.clubExamples.includes(project.slug),
            );
            return (
              <li
                key={area.slug}
                className="rounded-card border border-line bg-white p-6 shadow-card"
              >
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-surface">
                    <Image
                      src={area.icon}
                      alt=""
                      width={24}
                      height={24}
                      className="size-6"
                    />
                  </span>
                  <div>
                    <h2 className="text-[19px] font-bold leading-snug text-navy">
                      {area.name}
                    </h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-body">
                      {area.description}
                    </p>
                    <div className="mt-4 border-t border-line pt-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                        Club records reviewed
                      </p>
                      {examples.length ? (
                        <ul className="mt-2 space-y-2">
                          {examples.map((project) => (
                            <li key={project.slug}>
                              <Link
                                href={`/projects/${project.slug}`}
                                className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                              >
                                {project.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-[13px] leading-relaxed text-muted">
                          No related project was identified in the seven public
                          service records reviewed. This does not imply the club
                          has never served in this area.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-paper py-12 lg:py-16">
        <div className="shell grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Related service category</p>
            <h2 className="section-title mt-5 text-[1.75rem]">
              Disaster response
            </h2>
          </div>
          <div>
            <p className="text-[15px] leading-relaxed text-body">
              Disaster response is also described as a Rotary cause. The club
              lists it as a service category, so its relief work is shown
              separately rather than counted as one of the seven Areas of
              Focus.
            </p>
            <ul className="mt-4 space-y-2">
              {projects
                .filter((project) => project.category === "Disaster Response")
                .map((project) => (
                  <li key={project.slug}>
                    <Link
                      href={`/projects/${project.slug}`}
                      className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                    >
                      {project.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
