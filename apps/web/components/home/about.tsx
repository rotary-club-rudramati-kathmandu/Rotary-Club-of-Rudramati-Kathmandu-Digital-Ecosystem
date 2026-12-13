import { about } from "@/content/homepage";
import { ArrowLink } from "../ui/arrow-link";

export function About() {
  return (
    <section id="about" className="bg-white py-14 lg:py-24">
      <div className="shell grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 xl:gap-20">
        <div>
          <p className="eyebrow">{about.eyebrow}</p>
          <h2 className="section-title mt-5">
            <span className="block">{about.title[0]}</span>
            <span className="block">{about.title[1]}</span>
          </h2>
        </div>
        <div className="max-w-[588px] lg:pt-1">
          {about.paragraphs.map((paragraph, index) => (
            <p
              key={paragraph}
              className={[
                "text-[17px] leading-[1.65] text-body",
                index > 0 ? "mt-4" : "",
              ].join(" ")}
            >
              {paragraph}
            </p>
          ))}
          <ArrowLink href={about.link.href} className="mt-6">
            {about.link.label}
          </ArrowLink>
        </div>
      </div>
    </section>
  );
}
