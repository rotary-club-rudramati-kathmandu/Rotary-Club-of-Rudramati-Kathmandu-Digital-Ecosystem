import { ChevronRightIcon } from "./icons";
import type { ReactNode } from "react";

type ArrowLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  tone?: "light" | "default";
};

export function ArrowLink({
  href,
  children,
  className = "",
  tone = "default",
}: ArrowLinkProps) {
  const color = tone === "light" ? "text-gold" : "text-royal";
  return (
    <a
      href={href}
      className={[
        "group inline-flex items-center gap-2 text-[15px] font-semibold",
        color,
        "transition-colors hover:underline hover:underline-offset-4",
        className,
      ].join(" ")}
    >
      <span>{children}</span>
      <ChevronRightIcon className="size-2.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}
