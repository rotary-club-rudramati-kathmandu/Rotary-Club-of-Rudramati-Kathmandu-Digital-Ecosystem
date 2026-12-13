import { impact } from "@/content/homepage";
import { ArrowLink } from "../ui/arrow-link";
import Image from "next/image";

export function Impact() {
  return (
    <section className="bg-navy py-14 text-white lg:py-20">
      <div className="shell grid items-center gap-10 lg:grid-cols-2 lg:gap-[60px]">
        <figure>
          <div className="relative aspect-[600/370] overflow-hidden rounded-card bg-navy-soft">
            <Image
              src="/images/phase-2/projects/library-training-gallery.jpg"
              alt="Library training programme by Rotary Club of Rudramati Kathmandu"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </figure>

        <div>
          <p className="eyebrow eyebrow--light">{impact.eyebrow}</p>
          <h2 className="mt-5 text-[32px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[36px] lg:text-[40px]">
            {impact.title}
          </h2>
          <div className="mt-6 text-[16px] leading-[1.65] text-inverse-muted">
            {impact.paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={
                  index === 0 ? "" : "mt-5 border-t border-line-dark pt-5"
                }
              >
                {paragraph}
              </p>
            ))}
          </div>
          <div className="mt-6">
            <ArrowLink href={impact.link.href} tone="light">
              {impact.link.label}
            </ArrowLink>
          </div>
        </div>
      </div>
    </section>
  );
}
