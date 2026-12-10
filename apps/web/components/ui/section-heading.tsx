import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  note?: string;
  tone?: "light" | "dark";
  action?: ReactNode;
  className?: string;
  id?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  note,
  tone = "dark",
  action,
  className = "",
  id,
}: SectionHeadingProps) {
  const isLight = tone === "light";
  return (
    <div
      className={[
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      ].join(" ")}
    >
      <div className="max-w-2xl">
        <p className={`eyebrow ${isLight ? "eyebrow--light" : ""}`}>{eyebrow}</p>
        <h2
          id={id}
          className={[
            "section-title mt-5",
            isLight ? "text-white" : "text-navy",
          ].join(" ")}
        >
          {title}
        </h2>
        {note ? (
          <p
            className={[
              "mt-4 text-[16px] leading-relaxed",
              isLight ? "text-inverse-muted" : "text-body",
            ].join(" ")}
          >
            {note}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0 sm:pb-1">{action}</div> : null}
    </div>
  );
}
