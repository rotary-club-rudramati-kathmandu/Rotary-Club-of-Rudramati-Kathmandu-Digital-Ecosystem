import type { Metadata } from "next";
import Link from "next/link";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "About the Club",
  description:
    "Learn about the history, identity and guiding values of Rotary Club of Rudramati Kathmandu.",
};

export default function AboutPage() {
  const { club } = clubContent;

  return (
    <main id="main">
      <PageIntro
        eyebrow="About the Club"
        title="Rotary Club of Rudramati Kathmandu"
        description="A Rotary club in Kathmandu bringing people from different backgrounds together for community service."
      />

      <section className="shell grid gap-10 py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] lg:gap-16 lg:py-16">
        <div className="max-w-3xl space-y-5">
          {club.introduction.map((paragraph) => (
            <p key={paragraph} className="text-[16px] leading-[1.75] text-body">
              {paragraph}
            </p>
          ))}
          <div className="rounded-card border border-line bg-paper p-5">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-royal">
              Mission and vision
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-body">
              Club-approved mission and vision statements are{" "}
              <strong>CONTENT NEEDED</strong>; none are published on the
              official club pages reviewed.
            </p>
          </div>
        </div>

        <aside className="rounded-card bg-navy p-6 text-white sm:p-8">
          <p className="eyebrow eyebrow--light">Club at a glance</p>
          <dl className="mt-6 divide-y divide-line-dark">
            <div className="py-4">
              <dt className="text-[12px] font-semibold uppercase tracking-[0.1em] text-inverse-muted">
                Club ID
              </dt>
              <dd className="mt-1 text-[18px] font-bold">{club.clubId}</dd>
            </div>
            <div className="py-4">
              <dt className="text-[12px] font-semibold uppercase tracking-[0.1em] text-inverse-muted">
                Chartered
              </dt>
              <dd className="mt-1 text-[18px] font-bold">17 December 2003</dd>
            </div>
            <div className="py-4">
              <dt className="text-[12px] font-semibold uppercase tracking-[0.1em] text-inverse-muted">
                Charter President
              </dt>
              <dd className="mt-1 text-[18px] font-bold">
                {club.charterPresident}
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-[12px] font-semibold uppercase tracking-[0.1em] text-inverse-muted">
                Location
              </dt>
              <dd className="mt-1 text-[18px] font-bold">{club.location}</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="bg-paper py-12 lg:py-16">
        <div className="shell">
          <div className="max-w-2xl">
            <p className="eyebrow">Guiding Values</p>
            <h2 className="section-title mt-5">Principles named by the club</h2>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {club.values.map((value, index) => (
              <li
                key={value}
                className="rounded-card border border-line bg-white p-5"
              >
                <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-[18px] font-bold text-navy">{value}</h3>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell py-12 lg:py-16">
        <div className="grid gap-6 rounded-card border border-line bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <p className="eyebrow">Learn More</p>
            <h2 className="section-title mt-4 text-[1.75rem]">
              See the club’s service in action
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-body">
              Explore projects and activities recorded by the club. The
              descriptions and reported figures link back to the official
              project records.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            View projects
          </Link>
        </div>
      </section>
    </main>
  );
}
