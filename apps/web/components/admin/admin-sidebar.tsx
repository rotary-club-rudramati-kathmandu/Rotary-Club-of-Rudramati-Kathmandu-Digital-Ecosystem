"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AdminNavIcon, CloseIcon, MenuIcon, type AdminIconName } from "@/components/ui/icons";
import { BrandMark } from "@/components/ui/brand-mark";
import {
  adminNavigation,
  canSeeAdminItem,
  type AdminRole,
  type AdminNavigationItem,
} from "@/content/admin-navigation";

const baseLinkClass =
  "flex min-h-11 items-center gap-3 rounded-[6px] px-3 text-[14px] font-semibold text-[#d8e5f6] transition-colors hover:bg-white/8 hover:text-white";
const activeLinkClass =
  "flex min-h-11 items-center gap-3 rounded-[6px] bg-royal px-3 text-[14px] font-semibold text-white";
const disabledClass =
  "flex min-h-11 items-center justify-between gap-2 rounded-[6px] px-3 text-[14px] font-medium text-[#9fb3cc]";

function iconForItem(item: AdminNavigationItem): AdminIconName {
  switch (item.href) {
    case "/admin":
      return "overview";
    case "/admin/members":
      return "members";
    case "/admin/email-previews":
      return "email";
    case "/admin/projects":
      return "projects";
    case "/admin/events":
      return "events";
    case "/admin/news":
      return "news";
    case "/admin/announcements":
      return "announcements";
    case "/admin/media":
      return "media";
    default:
      return item.label === "Roles & Permissions" ? "roles" : "settings";
  }
}

function NavigationGroups({
  role,
  onNavigate,
}: {
  role: AdminRole;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex flex-col gap-7">
      {adminNavigation.map((group) => {
        const items = group.items.filter((item) => canSeeAdminItem(role, item));
        if (items.length === 0) {
          return null;
        }
        return (
          <nav key={group.label} aria-label={group.label} className="flex flex-col gap-1.5">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9fb3cc]">
              {group.label}
            </p>
            {items.map((item) => (
              <SidebarItem key={item.label} item={item} onNavigate={onNavigate} />
            ))}
          </nav>
        );
      })}
    </div>
  );
}

function SidebarItem({
  item,
  onNavigate,
}: {
  item: AdminNavigationItem;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const icon = iconForItem(item);

  if (!item.available || !item.href) {
    return (
      <span className={disabledClass} title={item.note}>
        <span className="flex items-center gap-3">
          <AdminNavIcon name={icon} className="size-[18px] shrink-0" />
          <span>{item.label}</span>
        </span>
        <span className="rounded-full border border-white/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c7d6e8]">
          Planned
        </span>
      </span>
    );
  }

  const isCurrent =
    item.href === "/admin"
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      aria-current={isCurrent ? "page" : undefined}
      className={isCurrent ? activeLinkClass : baseLinkClass}
      onClick={onNavigate}
    >
      <AdminNavIcon name={icon} className="size-[18px] shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

function SidebarBrand({ role }: { role: AdminRole }) {
  const home = role === "super_admin" || role === null ? "/admin" : "/admin/members";
  return (
    <div className="border-b border-white/10 px-4 py-5">
      <a href={home} className="block rounded-[4px]" aria-label="Administration home">
        <BrandMark tone="light" size="header" />
      </a>
      <p className="mt-4 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9fb3cc]">
        Administration portal
      </p>
    </div>
  );
}

export function AdminSidebar({ role }: { role: AdminRole }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ) ?? [],
      );

    focusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const items = focusable();
      if (items.length === 0) {
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !panelRef.current?.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointer);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointer);
    };
  }, [open]);

  return (
    <>
      <div className="border-b border-white/10 bg-navy px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9fb3cc]">
              Rotary Rudramati
            </p>
            <p className="mt-1 text-[15px] font-semibold text-white">Administration</p>
          </div>
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Close administration menu" : "Open administration menu"}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[4px] border border-white/20 text-white hover:bg-white/10"
          >
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label="Administration menu"
          className="lg:hidden"
        >
          <div className="border-b border-white/10 bg-navy px-4 pb-6">
            <NavigationGroups
              role={role}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <aside className="hidden w-[280px] shrink-0 border-r border-white/10 bg-navy lg:flex lg:flex-col">
        <SidebarBrand role={role} />
        <div className="flex-1 px-4 py-6">
          <NavigationGroups role={role} />
        </div>
        <div className="border-t border-white/10 px-6 py-5">
          <p className="text-[12px] font-semibold text-white">Rotary Club of Rudramati Kathmandu</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#9fb3cc]">
            Secure administration workspace
          </p>
        </div>
      </aside>
    </>
  );
}
