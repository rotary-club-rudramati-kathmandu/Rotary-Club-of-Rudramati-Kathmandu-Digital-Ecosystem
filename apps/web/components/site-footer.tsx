import { clubContent, footer, site } from "@/content/homepage";
import { BrandMark } from "./ui/brand-mark";
import { CopyrightYear } from "./ui/copyright-year";

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-navy text-white">
      <div className="shell py-12 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="max-w-sm">
            <BrandMark tone="light" size="footer" />
            <p className="mt-5 text-[14px] leading-relaxed text-inverse-muted">
              {footer.contactNote}
            </p>
            <a
              href={`mailto:${clubContent.club.contact.email}`}
              className="mt-3 inline-block text-[14px] font-semibold text-white underline-offset-4 hover:text-gold hover:underline"
            >
              {clubContent.club.contact.email}
            </a>
          </div>

          <div>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-gold">
              Explore
            </h2>
            <ul className="mt-5 grid grid-flow-col grid-rows-3 gap-x-10 gap-y-3">
              {footer.explore.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-[15px] font-medium text-white transition-colors hover:text-gold"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[13px] leading-relaxed text-inverse-muted">
              <a href="/contact" className="underline underline-offset-4">
                Contact and visit information
              </a>
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line-dark pt-6 sm:flex-row sm:items-center sm:justify-between">
          <CopyrightYear
            className="text-[13px] text-inverse-muted"
            clubName={site.name}
          />
          <p className="text-[13px] text-inverse-muted">{site.location}</p>
        </div>
      </div>
    </footer>
  );
}
