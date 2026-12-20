import Link from "next/link";
import { events } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";

export function Events() {
  return (
    <section id="events" className="bg-paper py-14 lg:py-24">
      <div className="shell grid gap-10 lg:grid-cols-[minmax(0,374px)_1fr] lg:gap-12">
        <div>
          <SectionHeading
            eyebrow={events.eyebrow}
            title={events.title}
            note={events.note}
          />
          <p className="mt-6 text-[14px] font-semibold text-muted">
            No upcoming events are currently listed by the club.
          </p>
        </div>

        <ul className="border-t border-line">
          {events.items.map((event) => (
            <li
              key={event.slug}
              className="border-b border-line py-4"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-royal">
                Past activity · {event.date}
              </p>
              <h3 className="mt-2 text-[16px] font-bold text-navy">
                <a href={event.href} className="hover:text-royal">
                  {event.title}
                </a>
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-body">
                {event.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div className="shell mt-6 text-right">
        <Link
          href="/events"
          className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
        >
          View all activities
        </Link>
      </div>
    </section>
  );
}
