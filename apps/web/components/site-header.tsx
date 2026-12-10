import Link from "next/link";
import { navigation, site } from "@/content/homepage";
import { BrandMark } from "./ui/brand-mark";
import { ButtonLink } from "./ui/button-link";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="shell relative flex h-[72px] items-center justify-between gap-4 lg:h-[84px]">
        <Link
          href="/"
          className="min-w-0 shrink rounded-[4px]"
          aria-label={`${site.shortName} ${site.location} — home`}
        >
          <BrandMark />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-6">
            {navigation.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-[15px] font-semibold text-navy transition-colors hover:text-royal"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden md:block">
            <ButtonLink href="/membership" variant="navy" className="px-5">
              Get Involved
            </ButtonLink>
          </span>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
