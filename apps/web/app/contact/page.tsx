import type { Metadata } from "next";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Rotary Club of Rudramati Kathmandu using its published club email and meeting information.",
};

export default function ContactPage() {
  const { club } = clubContent;

  return (
    <main id="main">
      <PageIntro
        eyebrow="Contact"
        title="Get in touch with the club"
        description="For a public enquiry, contact the club directly. The information below comes from the club’s publicly listed profile and board pages."
      />

      <section className="shell grid gap-6 py-12 md:grid-cols-2 lg:gap-8 lg:py-16">
        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Email</p>
          <h2 className="mt-5 text-[21px] font-bold text-navy">
            Contact the club
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            The official Board of Directors page publishes this club contact
            address.
          </p>
          <a
            href={`mailto:${club.contact.email}`}
            className="mt-4 inline-flex min-h-11 items-center break-all text-[16px] font-semibold text-royal underline-offset-4 hover:underline"
          >
            {club.contact.email}
          </a>
        </article>

        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Meeting information</p>
          <h2 className="mt-5 text-[21px] font-bold text-navy">
            {club.meeting.venue}
          </h2>
          <p className="mt-2 text-[15px] text-body">{club.meeting.locality}</p>
          <p className="mt-4 text-[15px] font-semibold text-navy">
            {club.meeting.day} · {club.meeting.time}
          </p>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            The exact street address and map coordinates are{" "}
            <strong>CONTENT NEEDED</strong>. Email the club to confirm the
            current meeting details and directions before visiting.
          </p>
        </article>
      </section>

      <section className="bg-paper py-12 lg:py-16">
        <div className="shell max-w-4xl">
          <p className="eyebrow">Public enquiries</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            What to include in your message
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Briefly explain what you would like to know—for example, how to
            visit a meeting, ask about membership or learn about a service
            project. This site sends no form data and does not create a
            membership application.
          </p>
          <a
            href={`mailto:${club.contact.email}?subject=Public%20enquiry`}
            className="mt-5 inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            Write an email
          </a>
        </div>
      </section>
    </main>
  );
}
