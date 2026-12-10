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
                <Image
                  src="/icons/avatar-placeholder.svg"
                  alt=""
                  width={48}
                  height={48}
                  className="size-12 shrink-0"
                />
                <div>
                  <h3 className="text-[17px] font-bold leading-snug text-navy">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-body">
                    {role.description}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-[13px] text-muted">
          Board designations change each Rotary year and are kept separate from
          system roles.
        </p>
      </div>
    </section>
  );
}
