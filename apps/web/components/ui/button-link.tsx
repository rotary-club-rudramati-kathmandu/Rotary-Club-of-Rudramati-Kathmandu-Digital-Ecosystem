import type { ReactNode } from "react";

type ButtonVariant = "gold" | "navy" | "outline-light" | "outline-navy";

const variants: Record<ButtonVariant, string> = {
  gold: "bg-gold text-navy hover:bg-gold-dark",
  navy: "bg-royal text-white hover:bg-royal-dark",
  "outline-light": "border border-white/55 text-white hover:bg-white/10",
  "outline-navy": "border border-line-strong text-navy hover:border-navy",
};

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "gold",
  className = "",
}: ButtonLinkProps) {
  return (
    <a
      href={href}
      className={[
        "inline-flex h-12 items-center justify-center rounded-[4px] px-6 text-[15px] font-semibold",
        "transition-colors duration-150",
        variants[variant],
        className,
      ].join(" ")}
    >
      {children}
    </a>
  );
}
