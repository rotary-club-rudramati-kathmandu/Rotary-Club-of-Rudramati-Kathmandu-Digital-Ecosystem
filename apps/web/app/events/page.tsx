import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { clubContent } from "@/content/homepage";
import { ActivityCard } from "@/components/site/activity-card";
import { PageIntro } from "@/components/site/page-intro";
import { formatClubDateTime, getPublishedEvents, splitEventsByTime } from "@/lib/content";

export const metadata: Metadata = {
  title: "Events and Activities",
  description:
    "See published club events, meeting information and verified past activities.",
};

export const instant = false;

export default async function EventsPage() {
  await connection();
  const { club, projects } = clubContent;
  const events = await getPublishedEvents();
  const { upcoming, past } = splitEventsByTime(events);

  return (
    <main id="main">
      <PageIntro
        eyebrow="Events & Activities"
        title="Be part of the service"
        description="Upcoming club events and meetings published by administrators, plus regular meeting information and past activities."
      />

      <section className="shell py-10 lg:py-14">
        <div className="grid gap-8 rounded-card bg-navy p-6 text-white sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <p className="eyebrow eyebrow--light">Regular meeting information</p>
            <h2 className="mt-4 text-[22px] font-bold">
              {club.meeting.day} at {club.meeting.time}
            </h2>
            <p className="mt-2 text-[15px] text-inverse-muted">
              {club.meeting.venue}, {club.meeting.locality}
            </p>
            <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-inverse-muted">
              This time and venue are published on the club profile. Please
              email the club to confirm a visit before travelling.
            </p>
          </div>
          <a
            href={`mailto:${club.contact.email}?subject=Visiting%20a%20club%20meeting`}
            className="inline-flex min-h-12 items-center justify-center rounded-[4px] bg-gold px-5 text-[14px] font-bold text-navy hover:bg-gold-dark"
          >
            Ask about attending
          </a>
        </div>
      </section>

      {events.length > 0 ? (
        <section className="shell pb-12 lg:pb-16">
          <p className="eyebrow">Club calendar</p>
          <h2 className="section-title mt-5 text-[1.75rem]">Upcoming events</h2>
          {upcoming.length === 0 ? (
            <p className="mt-6 rounded-card border border-line bg-paper p-5 text-[14px] leading-relaxed text-body">
              No upcoming events are currently published. Check back later.
            </p>
          ) : (
            <ul className="mt-7 grid gap-5 md:grid-cols-2">
              {upcoming.map((event) => (
                <li key={event.id} className="rounded-card border border-line bg-white p-5 shadow-card">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-royal">
                    {formatClubDateTime(event.starts_at)}
                  </p>
                  <h3 className="mt-2 text-[19px] font-bold text-navy">{event.title}</h3>
                  {event.location ? (
                    <p className="mt-1 text-[13px] text-muted">{event.location}</p>
                  ) : null}
                  <p className="mt-3 text-[14px] leading-relaxed text-body">{event.description}</p>
                  <Link
                    href={`/events/${event.slug}`}
                    className="mt-4 inline-flex text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                  >
                    View event details →
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {past.length > 0 ? (
            <>
              <h2 className="mt-12 text-[22px] font-bold text-navy">Past events</h2>
              <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {past.map((event) => (
                  <li key={event.id} className="rounded-card border border-line bg-paper p-5">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-royal">
                      {formatClubDateTime(event.starts_at)}
                    </p>
                    <h3 className="mt-2 text-[17px] font-bold text-navy">{event.title}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-body">{event.description}</p>
                    <Link
                      href={`/events/${event.slug}`}
                      className="mt-3 inline-flex text-[13px] font-semibold text-royal underline-offset-4 hover:underline"
                    >
                      View details →
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}

      <section className="shell pb-12 lg:pb-16">
        <div>
          <p className="eyebrow">From the service register</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Past activities
          </h2>
        </div>
        <ul className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <li key={project.slug}>
              <ActivityCard
                title={project.title}
                date={project.date}
                location={project.location}
                description={project.summary}
                href={`/events/${project.slug}`}
              />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
