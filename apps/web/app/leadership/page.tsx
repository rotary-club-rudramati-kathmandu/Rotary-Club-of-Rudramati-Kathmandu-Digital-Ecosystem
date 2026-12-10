import Image from "next/image";
import type { Metadata } from "next";
import { clubContent } from "@/content/homepage";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "Leadership and Board",
  description:
    "Meet the 2026–27 Board of Directors of Rotary Club of Rudramati Kathmandu.",
};

type Person = {
  name: string;
  role: string;
  image: string | null;
};

function PersonCard({ person }: { person: Person }) {
  const initials = person.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <li className="rounded-card border border-line bg-white p-5 shadow-card">
      <div className="flex items-center gap-4">
        {person.image ? (
          <Image
            src={person.image}
            alt={`Portrait of ${person.name}`}
            width={72}
            height={72}
            className="size-[72px] shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-[72px] shrink-0 items-center justify-center rounded-full bg-surface text-lg font-bold text-royal"
          >
            {initials}
          </span>
        )}
        <div>
          <h3 className="text-[17px] font-bold leading-snug text-navy">
            {person.name}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            {person.role}
          </p>
        </div>
      </div>
    </li>
  );
}

export default function LeadershipPage() {
  const { leadership } = clubContent;

  return (
    <main id="main">
      <PageIntro
        eyebrow="Leadership"
        title="Board of Directors"
        description={`The club's official website lists this leadership team for the ${leadership.term} Rotary year (${leadership.termStart} to ${leadership.termEnd}).`}
      />

      <section className="shell py-12 lg:py-16">
        <div>
          <p className="eyebrow">Executive Team</p>
          <h2 className="section-title mt-5 text-[1.75rem]">Club officers</h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {leadership.executive.map((person) => (
              <PersonCard key={`${person.name}-${person.role}`} person={person} />
            ))}
          </ul>
        </div>

        <div className="mt-14">
          <p className="eyebrow">Directors & Committee Chairs</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Service and club leadership
          </h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {leadership.directors.map((person) => (
              <PersonCard key={`${person.name}-${person.role}`} person={person} />
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-paper py-12 lg:py-16">
        <div className="shell">
          <p className="eyebrow">Past Leadership</p>
          <h2 className="section-title mt-5 text-[1.75rem]">
            Presidents in the public archive
          </h2>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-body">
            The club’s public archive returns only the records below and skips
            years. This list is not presented as a complete history.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {leadership.pastPresidents.map((person) => (
              <li
                key={`${person.name}-${person.term}`}
                className="rounded-card border border-line bg-white p-5"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-royal">
                  Rotary year {person.term}
                </p>
                <h3 className="mt-2 text-[18px] font-bold text-navy">
                  {person.name}
                </h3>
                <p className="mt-1 text-[14px] text-body">Club President</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell py-8">
        <p className="text-[12px] leading-relaxed text-muted">
          Names, roles and portraits are reproduced from the club’s public
          website. Portrait reuse permission should be confirmed before final
          publication.
        </p>
      </section>
    </main>
  );
}
