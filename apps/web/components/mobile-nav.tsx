"use client";

import { useEffect, useId, useRef, useState } from "react";
import { navigation } from "@/content/homepage";
import { ButtonLink } from "./ui/button-link";
import { CloseIcon, MenuIcon } from "./ui/icons";
import { NavigationLink } from "./site/navigation-link";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    function onHashChange() {
      setOpen(false);
    }

    function onPointerDown(event: PointerEvent) {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [open]);

  return (
    <div ref={navRef} className="xl:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-[4px] border border-line bg-paper text-navy transition-colors hover:bg-surface"
      >
        {open ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full z-50 border-b border-line bg-white shadow-raised"
      >
        <nav aria-label="Mobile" className="shell py-4">
          <ul className="divide-y divide-line">
            {navigation.map((item) => (
              <li key={item.href}>
                <NavigationLink
                  href={item.href}
                  label={item.label}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center text-[16px] font-semibold text-navy hover:text-royal"
                  activeClassName="flex min-h-12 items-center text-[16px] font-bold text-royal"
                />
              </li>
            ))}
          </ul>
          <div className="mt-4 md:hidden">
            <ButtonLink href="/membership" className="w-full">
              Get Involved
            </ButtonLink>
          </div>
        </nav>
      </div>
    </div>
  );
}
