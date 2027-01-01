import Image from "next/image";
import { site } from "@/content/homepage";

type BrandMarkProps = {
  tone?: "dark" | "light";
  size?: "header" | "footer";
};

/**
 * Replaceable logo slot. The supplied club logo is used at its original
 * proportions and is never redrawn or recoloured. When the club provides an
 * official logo lockup, only this component needs to change.
 */
export function BrandMark({ tone = "dark", size = "header" }: BrandMarkProps) {
  const isLight = tone === "light";
  const logoSize = size === "header" ? 44 : 48;

  return (
    <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
      <span
        className={[
          "flex shrink-0 items-center justify-center rounded-full bg-white p-[3px]",
          size === "header" ? "size-11" : "size-12",
        ].join(" ")}
      >
        <Image
          src="/brand/rotary-club-logo.jpg"
          alt=""
          width={logoSize}
          height={logoSize}
          className="size-full rounded-full object-contain"
          priority={size === "header"}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span
          className={[
            "whitespace-nowrap text-[16px] font-bold leading-tight sm:text-[18px] min-[1400px]:text-[19px]",
            isLight ? "text-white" : "text-navy",
          ].join(" ")}
        >
          {site.shortName}
        </span>{" "}
        <span
          className={[
            "mt-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
            isLight ? "text-inverse-muted" : "text-muted",
          ].join(" ")}
        >
          {site.location}
        </span>
      </span>
    </span>
  );
}
