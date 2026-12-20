"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { adminPageTitle } from "@/content/admin-navigation";

export type AdminHeaderUser = {
  displayName: string;
  email: string;
  roleLabel: string;
};

export function AdminHeader({
  user,
  children,
  homeHref = "/admin",
}: {
  user: AdminHeaderUser | null;
  children?: ReactNode;
  homeHref?: string;
}) {
  const pathname = usePathname();
  const title = adminPageTitle(pathname);
  const today = new Intl.DateTimeFormat("en-NP", {
    dateStyle: "full",
    timeZone: "Asia/Kathmandu",
  }).format(new Date());

  return (
    <header className="border-b border-line bg-white px-4 py-4 lg:px-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href={homeHref} className="font-semibold text-royal hover:underline">
              Administration
            </Link>
            <span aria-hidden="true" className="px-2 text-line-strong">
              /
            </span>
            <span aria-current="page" className="font-semibold text-navy">
              {title}
            </span>
          </nav>
          <p className="mt-1.5 text-[13px] text-muted">
            <span className="font-medium text-body">Rotary Club of Rudramati Kathmandu</span>
            <span aria-hidden="true" className="px-2 text-line-strong">•</span>
            <time>{today}</time>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 xl:justify-end">
          {user ? (
            <div className="min-w-0 rounded-card border border-line bg-paper px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                Signed in
              </p>
              <p className="mt-1 truncate text-[14px] font-semibold text-navy">
                {user.displayName}
              </p>
              <p className="truncate text-[12px] text-muted">
                {user.roleLabel}
                {user.email && user.email !== user.displayName ? ` · ${user.email}` : ""}
              </p>
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </header>
  );
}
