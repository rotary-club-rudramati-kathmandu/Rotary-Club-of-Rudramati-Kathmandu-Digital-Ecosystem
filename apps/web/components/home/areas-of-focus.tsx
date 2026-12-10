import Image from "next/image";
import { areasOfFocus } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";

export function AreasOfFocus() {
  return (
    <section id="our-work" className="bg-paper py-14 lg:py-24">
      <div className="shell">
        <SectionHeading
          eyebrow="Our Areas of Focus"
          title="Where we serve"
          note="Seven ways to put Rotary's commitment to service into action."
        />

        <ul className="mt-10 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {areasOfFocus.map((area, index) => {
            const isWide = index === areasOfFocus.length - 1;
            return (
              <li
                key={area.name}
                className={[
                  "h-full rounded-card border border-line bg-white p-6 shadow-card",
                  isWide ? "md:col-span-2 lg:col-span-3" : "",
                ].join(" ")}
              >
                <div
                  className={
                    isWide
                      ? "flex flex-col gap-4 md:flex-row md:items-center md:gap-6"
                      : "flex flex-col"
                  }
                >
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-surface">
                    <Image
                      src={area.icon}
                      alt=""
                      width={24}
                      height={24}
                      className="size-[24px]"
                    />
                  </span>
                  <div
                    className={
                      isWide
                        ? "md:flex md:flex-1 md:items-baseline md:gap-6"
                        : ""
                    }
                  >
                    <h3
                      className={[
                        "text-[17px] font-bold leading-snug text-navy lg:text-[18px]",
                        isWide ? "md:w-[290px] md:shrink-0" : "",
                      ].join(" ")}
                    >
                      {area.name}
                    </h3>
                    <p
                      className={[
                        "text-[15px] leading-relaxed text-body",
                        isWide ? "mt-2 md:mt-0 md:flex-1" : "mt-2",
                      ].join(" ")}
                    >
                      {area.description}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
