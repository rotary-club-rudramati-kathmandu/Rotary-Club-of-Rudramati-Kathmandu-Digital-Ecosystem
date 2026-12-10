import { getInvolved } from "@/content/homepage";
import { ButtonLink } from "../ui/button-link";
import { ArrowRightIcon } from "../ui/icons";

export function GetInvolved() {
  return (
    <section id="get-involved" className="bg-royal text-white">
      <div className="shell py-10 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12">
          <div>
            <h2 className="text-[28px] font-bold leading-tight tracking-[-0.01em] sm:text-[32px]">
              {getInvolved.title}
            </h2>
            <p className="mt-2 text-[16px] text-white/85">
              {getInvolved.description}
            </p>

            <ul className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {getInvolved.paths.map((path) => (
                <li
                  key={path}
                  className="flex items-start gap-2 text-[14px] leading-relaxed text-white/90"
                >
                  <ArrowRightIcon className="mt-1 size-3.5 shrink-0 text-gold" />
                  <span>{path}</span>
                </li>
              ))}
            </ul>
          </div>

          <ButtonLink href={getInvolved.cta.href} variant="gold">
            {getInvolved.cta.label}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
