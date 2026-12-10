import Link from "next/link";

type ActivityCardProps = {
  title: string;
  date: string;
  location: string;
  description: string;
  href: string;
};

export function ActivityCard({
  title,
  date,
  location,
  description,
  href,
}: ActivityCardProps) {
  return (
    <article className="rounded-card border border-line bg-white p-6 shadow-card">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
        Past activity · {date}
      </p>
      <h2 className="mt-3 text-[19px] font-bold leading-snug text-navy">
        {title}
      </h2>
      <p className="mt-2 text-[13px] font-semibold text-muted">{location}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-body">{description}</p>
      <Link
        href={href}
        className="mt-4 inline-flex min-h-11 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
      >
        View activity details
      </Link>
    </article>
  );
}
