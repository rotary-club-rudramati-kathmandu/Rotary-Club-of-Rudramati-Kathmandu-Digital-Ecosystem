import Image from "next/image";
import { hero } from "@/content/homepage";
import { ButtonLink } from "../ui/button-link";

export function Hero() {
  return (
    <section className="bg-navy text-white">
      <div className="grid xl:grid-cols-[46.5fr_53.5fr]">
        <div className="flex items-center px-6 py-14 sm:px-8 sm:py-16 xl:min-h-[570px] xl:py-16 xl:pl-[max(1.5rem,calc((100vw-1248px)/2))] xl:pr-0">
          <div className="max-w-[566px]">
            <p className="eyebrow eyebrow--light">{hero.eyebrow}</p>
            <h1 className="mt-6 text-[40px] font-bold leading-[1.05] tracking-[-0.02em] sm:text-[52px] xl:text-[clamp(3.5rem,4.44vw,4rem)]">
              {hero.titleLead}{" "}
              <span className="text-gold">{hero.titleAccent}</span>
            </h1>
            <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-inverse-muted xl:text-[18px]">
              {hero.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={hero.primaryCta.href} variant="gold">
                {hero.primaryCta.label}
              </ButtonLink>
              <ButtonLink href={hero.secondaryCta.href} variant="outline-light">
                {hero.secondaryCta.label}
              </ButtonLink>
            </div>
          </div>
        </div>

        <div className="relative min-h-[300px] sm:min-h-[360px] xl:min-h-[570px]">
          <Image
            src={hero.image.src}
            alt={hero.image.alt}
            width={hero.image.width}
            height={hero.image.height}
            priority
            fetchPriority="high"
            sizes="(max-width: 1280px) 100vw, 53vw"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
