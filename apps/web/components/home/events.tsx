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
            More events coming soon.
          </p>
        </div>

        <ul className="border-t border-line">
          {events.items.map((event) => (
            <li
              key={`${event.day}-${event.month}-${event.title}`}
              className="flex items-center gap-4 border-b border-line py-4"
            >
              <div className="flex size-[52px] shrink-0 flex-col items-center justify-center rounded-[4px] bg-surface">
                <span className="text-[20px] font-bold leading-none text-royal">
                  {event.day}
                </span>
                <span className="mt-1 text-[10px] font-bold tracking-[0.1em] text-royal/80">
                  {event.month}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[16px] font-bold text-navy">
                    {event.title}
                  </h3>
                  <span className="rounded-[3px] border border-line-strong px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                    Sample
                  </span>
                </div>
                <p className="mt-1 text-[14px] leading-relaxed text-body">
                  {event.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
