import Link from "next/link";
import { navigation, site } from "@/content/homepage";
import { BrandMark } from "./ui/brand-mark";
import { ButtonLink } from "./ui/button-link";
import { MobileNav } from "./mobile-nav";
import { NavigationLink } from "./site/navigation-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="relative mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-6 lg:h-[78px] min-[1400px]:gap-6">
        <Link
          href="/"
          className="shrink-0 rounded-[4px]"
          aria-label={`${site.shortName} ${site.location} — home`}
        >
          <BrandMark />
        </Link>

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-0.5 min-[1400px]:gap-1">
            {navigation.map((item) => (
              <li key={item.href} className="shrink-0">
                <NavigationLink
                  href={item.href}
                  label={item.label}
                  className="block whitespace-nowrap rounded-[4px] px-1.5 py-1.5 text-[13px] font-semibold text-navy transition-colors hover:bg-surface hover:text-royal min-[1400px]:px-2 min-[1400px]:text-[14px]"
                  activeClassName="block whitespace-nowrap rounded-[4px] px-1.5 py-1.5 text-[13px] font-bold text-royal underline decoration-gold underline-offset-[6px] min-[1400px]:px-2 min-[1400px]:text-[14px]"
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden md:block">
            <ButtonLink
              href="/membership"
              variant="navy"
              className="h-10 px-4 text-[14px]"
            >
              Get Involved
            </ButtonLink>
          </span>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
