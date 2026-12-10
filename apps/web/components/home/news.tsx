import Image from "next/image";
import Link from "next/link";
import { news } from "@/content/homepage";
import { SectionHeading } from "../ui/section-heading";
import { ImagePlaceholder } from "../site/image-placeholder";

export function News() {
  const featured = news.items.find((story) => story.featured) ?? news.items[0];
  const secondary = news.items.filter((story) => story !== featured);

  return (
    <section id="news" className="bg-white py-14 lg:py-24">
      <div className="shell">
        <SectionHeading
          eyebrow={news.eyebrow}
          title={news.title}
          note={news.note}
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <article className="overflow-hidden rounded-card border border-line bg-surface">
            {featured.image ? (
              <div className="relative aspect-[604/265] bg-surface-strong">
                <Image
                  src={featured.image}
                  alt={featured.imageAlt ?? ""}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="relative aspect-[604/265]">
                <ImagePlaceholder className="absolute inset-0" />
              </div>
            )}
            <div className="p-6 lg:p-7">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-royal">
                {featured.category}
              </p>
              <p className="mt-2 text-[12px] text-muted">
                Published {featured.publishedDate}
              </p>
              <h3 className="mt-3 text-[24px] font-bold leading-tight text-navy lg:text-[26px]">
                {featured.title}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-body">
                {featured.description}
              </p>
              <div className="mt-4">
                <Link
                  href={`/news/${featured.slug}`}
                  className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                >
                  Read project update
                </Link>
              </div>
            </div>
          </article>

          <div className="flex flex-col gap-6">
            {secondary.map((story) => (
              <article
                key={story.title}
                className="flex-1 rounded-card border border-line bg-white p-6 lg:p-7"
              >
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-royal">
                  {story.category}
                </p>
                <p className="mt-2 text-[12px] text-muted">
                  Published {story.publishedDate}
                </p>
                <h3 className="mt-3 text-[18px] font-bold leading-snug text-navy">
                  {story.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-body">
                  {story.description}
                </p>
                <div className="mt-4">
                  <Link
                    href={`/news/${story.slug}`}
                    className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
                  >
                    Read project update
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
