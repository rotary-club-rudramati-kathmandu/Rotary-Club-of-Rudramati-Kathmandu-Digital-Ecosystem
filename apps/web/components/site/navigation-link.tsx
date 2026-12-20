"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavigationLinkProps = {
  href: string;
  label: string;
  className: string;
  activeClassName: string;
  onClick?: () => void;
};

export function NavigationLink({
  href,
  label,
  className,
  activeClassName,
  onClick,
}: NavigationLinkProps) {
  const pathname = usePathname();
  const isCurrent =
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className={isCurrent ? activeClassName : className}
      onClick={onClick}
    >
      {label}
    </Link>
  );
}
