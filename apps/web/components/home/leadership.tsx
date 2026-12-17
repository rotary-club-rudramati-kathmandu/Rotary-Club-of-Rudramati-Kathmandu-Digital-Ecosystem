import Image from "next/image";
import { leadership } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";

export function Leadership() {
  return (
    <section id="leadership" className="bg-paper py-14 lg:py-24">
      <div className="shell">
        <SectionHeading
          eyebrow={leadership.eyebrow}
          title={leadership.title}
          note={leadership.note}
        />

        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {leadership.items.map((role) => (
            <li
              key={role.title}
              className="rounded-card border border-line bg-white p-6 shadow-card"
            >
              <div className="flex items-start gap-4">
                {role.image ? (
                  <Image
                    src={role.image}
                    alt={`Portrait of ${role.title}`}
                    width={48}
                    height={48}
                    className="size-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-bold text-royal"
                  >
                    {role.title
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                )}
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-royal">
                    {role.role}
                  </p>
                  <h3 className="mt-1 text-[17px] font-bold leading-snug text-navy">
                    {role.title}
                  </h3>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-[13px] text-muted">
          <a
            href="/leadership"
            className="font-semibold text-royal underline-offset-4 hover:underline"
          >
            View the full 2026–27 board
          </a>
        </p>
      </div>
    </section>
  );
}
