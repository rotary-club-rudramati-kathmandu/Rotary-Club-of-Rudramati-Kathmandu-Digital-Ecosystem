import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";

export const metadata: Metadata = {
  title: "Events",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubEventsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const access = await getClubAccess(slug);

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "no-access") {
    redirect("/access-denied");
  }

  return await ClubEventsContent(access);
}

async function ClubEventsContent(access: {
  kind: string;
  club: { id: string; name: string; slug: string };
}) {
  const supabase = await (await import("@/lib/supabase/server")).createSupabaseServerClient();

  const { data: events, error } = await supabase
    .from("events")
    .select(
      "id,slug,title,description,location,starts_at,ends_at,status,visibility",
    )
    .eq("club_id", access.club.id)
    .eq("status", "published")
    .order("starts_at", { ascending: true });

  if (error) {
    throw new Error("Unable to load events.");
  }

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow">Club events</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Events &amp; meetings
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Upcoming and past events for {access.club.name}.
          </p>
        </div>
        <Link
          href={`/clubs/${access.club.slug}`}
          className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
        >
          Back to dashboard
        </Link>
      </div>

      {events?.length ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((item) => (
            <li key={item.id} className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8 flex flex-col">
              <p className="text-[12px] font-semibold text-muted tracking-wider uppercase mb-2">
                {new Date(item.starts_at).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <h2 className="mt-1 mb-3 text-[18px] font-bold text-navy line-clamp-2">
                {item.title}
              </h2>
              {item.location && (
                <p className="mt-auto mb-3 text-[14px] text-body">
                  {item.location}
                </p>
              )}
              <p className="mt-auto text-[14px] leading-relaxed text-body">
                {item.description.slice(0, 200)}
              </p>
              <Link
                href={`/clubs/${access.club.slug}/events/${item.slug}`}
                className="mt-4 inline-flex min-h-10 items-center rounded-[4px] bg-surface px-3 text-[13px] font-semibold text-royal hover:bg-surfaceStrong transition-colors"
              >
                Details
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="rounded-card border border-line bg-white p-12 shadow-card text-center">
          <p className="text-[15px] text-body">No published events.</p>
        </section>
      )}
    </main>
  );
}
