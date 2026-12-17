import type { Metadata } from "next";
import { clubContent } from "@/content/homepage";
import { ActivityCard } from "@/components/site/activity-card";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "Events and Activities",
  description:
    "See published club meeting information and verified past activities.",
};

export default function EventsPage() {
  const { club, projects } = clubContent;

  return (
    <main id="main">
      <PageIntro
        eyebrow="Events & Activities"
        title="Be part of the service"
        description="No upcoming events are currently listed in the club's public calendar. Past activities below use dates published in the official project register."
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

      <section className="shell pb-12 lg:pb-16">
        <div>
          <p className="eyebrow">From the service register</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Past activities
          </h2>
        </div>
        <p className="mt-6 rounded-card border border-line bg-paper p-5 text-[14px] leading-relaxed text-body">
          The club’s event calendar currently lists no upcoming public events.
          Check back later or contact the club directly.
        </p>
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
