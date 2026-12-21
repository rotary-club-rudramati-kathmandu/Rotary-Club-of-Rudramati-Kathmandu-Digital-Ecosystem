import type { Metadata } from "next";
import { connection } from "next/server";
import { PageIntro } from "@/components/site/page-intro";
import { formatClubDate, getPublishedAnnouncements } from "@/lib/content";

export const metadata: Metadata = {
  title: "Announcements",
  description:
    "Public notices and announcements from Rotary Club of Rudramati Kathmandu.",
};

export const instant = false;

export default async function AnnouncementsPage() {
  await connection();
  const announcements = await getPublishedAnnouncements();

  return (
    <main id="main">
      <PageIntro
        eyebrow="Club notices"
        title="Announcements"
        description="Public notices from the club. Member-only notices are available in the member application."
      />
      <section className="shell py-12 lg:py-16">
        {announcements.length === 0 ? (
          <p className="rounded-card border border-line bg-white p-6 text-[15px] text-body">
            There are no public announcements at the moment.
          </p>
        ) : (
          <ul className="grid gap-5">
            {announcements.map((announcement) => (
              <li
                key={announcement.id}
                className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8"
              >
                <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold uppercase tracking-wide text-royal">
                  {announcement.pinned ? (
                    <span className="rounded-full bg-surface px-2.5 py-1 text-royal">
                      Pinned
                    </span>
                  ) : null}
                  {announcement.published_at ? (
                    <time dateTime={announcement.published_at}>
                      {formatClubDate(announcement.published_at)}
                    </time>
                  ) : null}
                </div>
                <h2 className="mt-3 text-[20px] font-bold text-navy">
                  {announcement.title}
                </h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-body">
                  {announcement.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
