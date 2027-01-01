import Image from "next/image";
import { hero } from "@/content/homepage";
import { ButtonLink } from "../ui/button-link";

const bridgePhoto = {
  src: "/images/hero/hero-bridge-relief.jpg",
  alt: "A volunteer walks across a suspension bridge carrying relief supplies.",
} as const;

const bucketPhoto = {
  src: "/images/hero/hero-community-bucket.jpg",
  alt: "A woman walking across a suspension bridge carrying supplies beside a Rotary-branded bucket.",
} as const;

const stripItems = [
  {
    label: "Service Above Self",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-full">
        <path d="M3 13.5 9 9l6 3 5-3 9 4.5-4 7-4-2-3 1.5-3-1.5-4 2z" />
        <path d="m13 15 3 2 4-2" />
      </svg>
    ),
  },
  {
    label: "Stronger Community",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-full">
        <circle cx="16" cy="9" r="3.2" />
        <path d="M9.5 25v-2.5a6.5 6.5 0 0 1 13 0V25" />
        <circle cx="6.5" cy="12" r="2.4" />
        <path d="M3 24v-2a4 4 0 0 1 4.5-4" />
        <circle cx="25.5" cy="12" r="2.4" />
        <path d="M29 24v-2a4 4 0 0 0-4.5-4" />
      </svg>
    ),
  },
  {
    label: "A Better Tomorrow",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-full">
        <circle cx="16" cy="16" r="11" />
        <ellipse cx="16" cy="16" rx="4.8" ry="11" />
        <path d="M5.5 16h21M7 10.5h18M7 21.5h18" />
      </svg>
    ),
  },
] as const;

const skyline = (
  <svg
    viewBox="0 0 640 120"
    preserveAspectRatio="xMaxYMax slice"
    aria-hidden="true"
    className="size-full"
  >
    <g fill="var(--color-royal)" opacity="0.32">
      <path d="M430 120V84h22v36zM460 120V70h14v50zM482 120V88h26v32z" />
      <path d="M514 120V64l20-16 20 16v26l12-2v-18h16v20l14 2v28z" />
      <path d="M596 120V80h12v-8h8v8h8v40z" />
      <path d="M300 120V92l14-6 14 6v28zM336 120V78l10-8 10 8v42zM366 120V94h20v26z" />
      {/* Pagoda-style temple roofs */}
      <path d="M70 104 88 88h24l18 16-20-4H90zM94 86 108 70h4l14 16h-6l-10-8-10 8zM104 68l6-12 6 12z" />
      <path d="M158 106l16-14h20l16 14-18-4h-16zM176 90l10-12 10 12zM184 76l2-8 2 8z" />
      <path d="M236 108V86h28v22zM232 86l18-14 18 14zM246 70l4-12 4 12z" />
    </g>
  </svg>
);

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      {/* ===== Desktop and tablet (768px+): two-photo composition ===== */}
      <div className="hidden md:block">
        <div className="relative">
          {/* Subtle Himalayan ridge behind the text column */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[68%]">
            <svg viewBox="0 0 900 640" preserveAspectRatio="xMinYMax slice" className="size-full">
              <path
                d="M0 356 70 322 136 344 206 300 268 334 338 306 402 338 470 298 536 330 604 310 672 342 742 316 812 344 900 320V640H0Z"
                fill="var(--color-royal)"
                opacity="0.13"
              />
              <path
                d="M0 438 84 402 160 426 238 386 308 418 380 392 452 424 528 388 604 420 684 398 764 428 838 404 900 424V640H0Z"
                fill="var(--color-royal)"
                opacity="0.19"
              />
            </svg>
            <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/75 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy to-transparent" />
          </div>

          <div className="relative grid min-h-[540px] grid-cols-[44%_56%] lg:min-h-[600px] lg:grid-cols-[46%_54%] xl:min-h-[640px] xl:grid-cols-[47%_53%]">
            {/* Text */}
            <div className="flex items-center py-12 pl-[max(1.5rem,calc((100vw-1296px)/2+1.5rem))] pr-6 lg:py-16 lg:pr-10">
              <div className="w-full max-w-[540px]">
                <p className="eyebrow eyebrow--light gap-2 text-[10px] tracking-[0.08em] lg:gap-3 lg:text-[12px] lg:tracking-[0.12em]">{hero.eyebrow}</p>
                <h1 className="mt-4 text-[36px] font-bold leading-[1.06] tracking-[-0.02em] lg:text-[clamp(2.6rem,3.9vw,3.6rem)]">
                  <span className="block">{hero.titleLead}</span>
                  <span className="block text-gold">{hero.titleAccent}</span>
                </h1>
                <p className="mt-4 max-w-[430px] text-[15px] leading-relaxed text-inverse-muted lg:mt-5 lg:text-[17px]">{hero.description}</p>
                <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
                  <ButtonLink href={hero.primaryCta.href} variant="gold" className="px-5! text-[14px]! lg:px-6! lg:text-[15px]!">
                    {hero.primaryCta.label}
                  </ButtonLink>
                  <ButtonLink href={hero.secondaryCta.href} variant="outline-light" className="px-5! text-[14px]! lg:px-6! lg:text-[15px]!">
                    {hero.secondaryCta.label}
                  </ButtonLink>
                </div>
              </div>
            </div>

            {/* Photography */}
            <div className="relative overflow-hidden">
              {/* Photo 1: bridge relief carrier. The wrapper is fixed to the photo's 3:4 ratio so the full carrier stays in frame. */}
              <div className="absolute inset-y-0 left-0 w-[63%]">
                <Image
                  src={bridgePhoto.src}
                  alt={bridgePhoto.alt}
                  fill
                  preload
                  sizes="(min-width: 768px) 34vw"
                  className="object-cover"
                />
              </div>
              {/* Photo 2: woman with Rotary bucket, right of the diagonal */}
              <div
                className="absolute inset-y-0 right-0 w-[62%]"
                style={{ clipPath: "polygon(32.2% 0, 100% 0, 100% 100%, 9.9% 100%)" }}
              >
                <Image
                  src={bucketPhoto.src}
                  alt={bucketPhoto.alt}
                  fill
                  preload
                  sizes="(min-width: 768px) 34vw"
                  className="object-cover object-[58%_72%]"
                />
              </div>
              {/* Soft navy blend on the left edge */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[15%] lg:w-[19%]"
                style={{
                  background:
                    "linear-gradient(to right, rgba(8,36,71,1) 0%, rgba(8,36,71,0.88) 22%, rgba(8,36,71,0.5) 48%, rgba(8,36,71,0.16) 74%, rgba(8,36,71,0) 100%)",
                }}
              />
              {/* Soft navy shade under the photos, to blend into the strip */}
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#061d3a]/45 to-transparent" />
              {/* Soft navy shadow band behind the gold divider */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#061d3a]/35"
                style={{ clipPath: "polygon(56.7% 0, 59.35% 0, 45.35% 100%, 42.7% 100%)" }}
              />
              {/* Diagonal Rotary gold divider */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gold"
                style={{ clipPath: "polygon(57.8% 0, 58.25% 0, 44.25% 100%, 43.8% 100%)" }}
              />
              {/* Rotary emblem on the divider */}
              <span className="absolute left-[51%] top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-gold bg-white p-1 shadow-raised lg:size-[52px] xl:size-[60px]">
                <Image
                  src="/brand/rotary-international-emblem.png"
                  alt=""
                  width={92}
                  height={92}
                  className="size-full object-contain"
                />
              </span>
            </div>
          </div>
        </div>

        {/* Service messaging strip */}
        <div className="relative overflow-hidden border-t border-gold/60 bg-[#061d3a]">
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] lg:block">{skyline}</div>
          <div className="relative mx-auto grid max-w-[1296px] grid-cols-3 gap-2 px-6 py-3.5 lg:py-4">
            {stripItems.map((item) => (
              <div key={item.label} className="flex items-center gap-2 sm:gap-2.5">
                <span className="size-6 shrink-0 text-gold lg:size-7">{item.icon}</span>
                <span className="text-[12px] font-semibold leading-tight text-white sm:text-[13px] lg:text-[14px]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== Mobile (below 768px): full-bleed single photograph ===== */}
      <div className="relative flex h-[78svh] max-h-[720px] min-h-[560px] items-center md:hidden">
        <div
          role="img"
          aria-label={bucketPhoto.alt}
          className="absolute inset-0 bg-cover bg-no-repeat"
          style={{ backgroundImage: `url(${bucketPhoto.src})`, backgroundPosition: "56% 72%" }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-black/40" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy/55 via-transparent to-navy/45" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_where_65%_100%_at_50%_50%,rgba(8,36,71,0.5),transparent_70%)]"
        />

        <div className="relative w-full px-5 sm:px-6">
          <p className="eyebrow eyebrow--light gap-2.5 text-[11px] tracking-[0.1em]">{hero.eyebrow}</p>
          <h1 className="mt-3 text-[30px] font-bold leading-[1.08] tracking-[-0.02em] xs:text-[34px]">
            <span className="block">{hero.titleLead}</span>
            <span className="block text-gold">{hero.titleAccent}</span>
          </h1>
          <p className="mt-3 max-w-[34ch] text-[15px] leading-[1.5] text-white/85">{hero.description}</p>
          <div className="mt-6 flex flex-col gap-3">
            <ButtonLink href={hero.primaryCta.href} variant="gold" className="min-h-12 w-full">
              {hero.primaryCta.label}
            </ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} variant="outline-light" className="min-h-12 w-full border-white/80 bg-black/10 hover:bg-white/15">
              {hero.secondaryCta.label}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
