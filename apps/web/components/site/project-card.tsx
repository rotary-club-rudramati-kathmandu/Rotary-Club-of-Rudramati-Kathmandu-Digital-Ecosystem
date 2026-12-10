import Image from "next/image";
import Link from "next/link";

export type ProjectCardData = {
  slug: string;
  title: string;
  category: string;
  description: string;
  image: string | null;
  imageAlt: string | null;
  date?: string;
};

type ProjectCardProps = {
  project: ProjectCardData;
  hrefPrefix?: "/projects" | "/news";
  actionLabel?: string;
};

export function ProjectCard({
  project,
  hrefPrefix = "/projects",
  actionLabel = "Read project details",
}: ProjectCardProps) {
  return (
    <article className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      {project.image && project.imageAlt ? (
        <div className="relative aspect-[16/10] bg-surface">
          <Image
            src={project.image}
            alt={project.imageAlt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
      ) : (
        <div className="flex aspect-[16/10] items-end bg-surface px-6 py-5">
          <span className="rounded-full border border-line-strong bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Official project record
          </span>
        </div>
      )}
      <div className="p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
          {project.category}
          {project.date ? ` · ${project.date}` : ""}
        </p>
        <h2 className="mt-3 text-[19px] font-bold leading-snug text-navy">
          {project.title}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-body">
          {project.description}
        </p>
        <Link
          href={`${hrefPrefix}/${project.slug}`}
          className="mt-5 inline-flex min-h-11 items-center text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
        >
          {actionLabel}
        </Link>
      </div>
    </article>
  );
}
