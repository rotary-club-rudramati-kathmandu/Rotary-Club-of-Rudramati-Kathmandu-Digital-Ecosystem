import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "./page-intro";
import type { clubContent } from "@/content/homepage";

type Project = (typeof clubContent.projects)[number];
type DetailKind = "project" | "activity" | "update";

export function ProjectDetail({
  project,
  kind,
}: {
  project: Project;
  kind: DetailKind;
}) {
  const eyebrow =
    kind === "activity"
      ? "Past Activity"
      : kind === "update"
        ? "Project Update"
        : project.category;

  return (
    <main id="main">
      <PageIntro
        eyebrow={eyebrow}
        title={project.title}
        description={project.summary}
      />

      <article className="shell grid gap-10 py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] lg:gap-14 lg:py-14">
        <div>
          {project.image && project.imageAlt ? (
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-surface">
                <Image
                  src={project.image}
                  alt={project.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 65vw"
                  className="object-cover"
                  priority
                />
              </div>
              <figcaption className="mt-3 text-[12px] leading-relaxed text-muted">
                Image from the project gallery on the official club website.
                Reuse permission should be confirmed before final publication.
              </figcaption>
            </figure>
          ) : (
            <div className="rounded-card border border-line bg-paper p-6">
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted">
                No project photograph available
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-body">
                The official project record did not provide a usable
                photograph.
              </p>
            </div>
          )}

          <div className="mt-8 space-y-4">
            {project.details.map((paragraph) => (
              <p key={paragraph} className="text-[15px] leading-[1.75] text-body">
                {paragraph}
              </p>
            ))}
          </div>

          <p className="mt-6 rounded-card border border-line bg-paper p-4 text-[12px] leading-relaxed text-muted">
            Dates, beneficiary counts, involvement and costs are reproduced
            from the club’s public report and are not independently audited.
          </p>
        </div>

        <aside className="h-fit rounded-card border border-line bg-white p-6 shadow-card">
          <h2 className="text-[17px] font-bold text-navy">Report details</h2>
          <dl className="mt-4 divide-y divide-line">
            <DetailRow label="Category" value={project.category} />
            <DetailRow label="Activity date" value={project.date} />
            <DetailRow label="Location" value={project.location} />
            <DetailRow
              label="Reported beneficiaries"
              value={project.beneficiaries.toLocaleString("en-US")}
            />
            <DetailRow
              label="Rotarian involvement"
              value={project.rotarianInvolvement.toLocaleString("en-US")}
            />
            <DetailRow
              label="Non-Rotarian involvement"
              value={project.nonRotarianInvolvement.toLocaleString("en-US")}
            />
            {project.grant ? (
              <DetailRow label="Grant" value={project.grant} />
            ) : null}
            {project.reportedCostNpr !== null ? (
              <DetailRow
                label="Reported project cost"
                value={`NPR ${project.reportedCostNpr.toLocaleString("en-US")}`}
              />
            ) : null}
            {kind === "update" ? (
              <DetailRow label="Report published" value={project.publishedDate} />
            ) : null}
          </dl>
          <a
            href={project.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex min-h-11 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
          >
            View the official club report
          </a>
        </aside>
      </article>

      <div className="shell pb-12">
        <Link
          href={
            kind === "activity"
              ? "/events"
              : kind === "update"
                ? "/news"
                : "/projects"
          }
          className="inline-flex min-h-11 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
        >
          ← Back to {kind === "activity" ? "events and activities" : kind === "update" ? "project updates" : "projects"}
        </Link>
      </div>
    </main>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] font-semibold leading-relaxed text-navy">
        {value}
      </dd>
    </div>
  );
}
