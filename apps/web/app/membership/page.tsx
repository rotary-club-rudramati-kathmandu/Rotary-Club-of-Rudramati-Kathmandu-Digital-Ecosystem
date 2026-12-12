import type { Metadata } from "next";
import Link from "next/link";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "Membership and Get Involved",
  description:
    "Contact Rotary Club of Rudramati Kathmandu to ask about visiting a meeting and learning about membership.",
};

export default function MembershipPage() {
  const { club, leadership } = clubContent;
  const membershipChair = leadership.directors.find((person) =>
    person.role.includes("Membership"),
  );

  return (
    <main id="main">
      <PageIntro
        eyebrow="Membership"
        title="Find out how to take part"
        description="The club brings people from different backgrounds together for community service. Contact the club to ask about meeting members and learning about Rotary."
      />

      <section className="shell grid gap-8 py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] lg:gap-14 lg:py-16">
        <div>
          <p className="eyebrow">Start a conversation</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Ask about visiting a meeting
          </h2>
          <p className="mt-4 text-[15px] leading-[1.75] text-body">
            The club’s public profile lists its regular meeting as{" "}
            {club.meeting.day} at {club.meeting.time} at {club.meeting.venue},{" "}
            {club.meeting.locality}. Please contact the club first to confirm
            the schedule and ask whether a visit is suitable.
          </p>
          <a
            href={`mailto:${club.contact.email}?subject=Membership%20enquiry`}
            className="mt-6 inline-flex min-h-12 items-center justify-center rounded-[4px] bg-gold px-6 text-[14px] font-bold text-navy hover:bg-gold-dark"
          >
            Email a membership enquiry
          </a>
        </div>

        <aside className="rounded-card border border-line bg-paper p-6 sm:p-8">
          <p className="eyebrow">Membership contact</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">
            {membershipChair?.name ?? "Club membership team"}
          </h2>
          <p className="mt-1 text-[14px] text-body">
            {membershipChair?.role ?? "Membership enquiries"}
          </p>
          <p className="mt-5 text-[14px] leading-relaxed text-body">
            The official site does not publish an application process or
            eligibility steps. Ask the club directly for current guidance.
          </p>
          <p className="mt-4 rounded-[4px] border border-line bg-white p-3 text-[12px] leading-relaxed text-muted">
            Membership application processing and account creation are not
            provided on this website.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex min-h-10 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
          >
            Existing member sign in
          </Link>
        </aside>
      </section>

      <section className="bg-paper py-12 lg:py-16">
        <div className="shell">
          <p className="eyebrow">Ways to connect</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Learn about service before you decide
          </h2>
          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            <li className="rounded-card border border-line bg-white p-5">
              <h3 className="text-[16px] font-bold text-navy">
                Explore current projects
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-body">
                Read official reports on the club’s service activities.
              </p>
              <Link
                href="/projects"
                className="mt-4 inline-flex min-h-10 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
              >
                Browse projects
              </Link>
            </li>
            <li className="rounded-card border border-line bg-white p-5">
              <h3 className="text-[16px] font-bold text-navy">
                Meet the board
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-body">
                See the club’s publicly listed 2026–27 leadership team.
              </p>
              <Link
                href="/leadership"
                className="mt-4 inline-flex min-h-10 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
              >
                View leadership
              </Link>
            </li>
            <li className="rounded-card border border-line bg-white p-5">
              <h3 className="text-[16px] font-bold text-navy">
                Ask the club
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-body">
                Confirm meeting information and the appropriate next step.
              </p>
              <Link
                href="/contact"
                className="mt-4 inline-flex min-h-10 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
              >
                Contact details
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
