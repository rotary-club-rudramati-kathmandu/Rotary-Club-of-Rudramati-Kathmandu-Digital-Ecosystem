import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";
import { ClubHeader } from "@/components/club/club-header";

export const metadata: Metadata = {
  title: "Club dashboard",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  return await ClubDashboardContent(slug);
}

async function ClubDashboardContent(slug: string) {
  const access = await getClubAccess(slug);

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "no-access") {
    redirect("/access-denied");
  }

  const supabase = await (await import("@/lib/supabase/server")).createSupabaseServerClient();

  const [announcements, news, events, projects] = await Promise.all([
    supabase
      .from("announcements")
      .select("id,title,body,published_at,pinned")
      .eq("club_id", access.club.id)
      .eq("status", "published")
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(5),
    supabase
      .from("news_articles")
      .select("id,title,summary,cover_image_url,published_at")
      .eq("club_id", access.club.id)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(5),
    supabase
      .from("events")
      .select("id,title,description,location,starts_at,ends_at")
      .eq("club_id", access.club.id)
      .eq("status", "published")
      .order("starts_at", { ascending: true })
      .limit(5),
    supabase
      .from("projects")
      .select("id,title,summary,image_url,project_date")
      .eq("club_id", access.club.id)
      .eq("status", "published")
      .order("project_date", { ascending: false })
      .limit(5),
  ]);

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <ClubHeader club={access.club} isAdmin={access.kind === "club-admin"} />

      <section className="mt-9 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.9fr)]">
        <div className="space-y-6">
          <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
            <p className="eyebrow">Latest announcements</p>
            <h2 className="mt-5 text-[20px] font-bold text-navy">Announcements</h2>
            {announcements.data?.length ? (
              <ul className="mt-4 space-y-3">
                {announcements.data.map((item) => (
                  <li key={item.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
                    <p className="text-[15px] font-semibold text-navy">{item.title}</p>
                    <p className="mt-1 text-[14px] text-body">{item.body.slice(0, 120)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[14px] text-muted">No published announcements.</p>
            )}
          </section>

          <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
            <p className="eyebrow">Club news</p>
            <h2 className="mt-5 text-[20px] font-bold text-navy">News &amp; updates</h2>
            {news.data?.length ? (
              <ul className="mt-4 space-y-3">
                {news.data.map((item) => (
                  <li key={item.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
                    <p className="text-[15px] font-semibold text-navy">{item.title}</p>
                    <p className="mt-1 text-[14px] text-body">{item.summary.slice(0, 120)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[14px] text-muted">No published news.</p>
            )}
          </section>
        </div>

        <aside className="rounded-card border border-line bg-paper p-6 sm:p-8">
          <p className="eyebrow">Upcoming events</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">Events</h2>
          {events.data?.length ? (
            <ul className="mt-4 space-y-3">
              {events.data.map((item) => (
                <li key={item.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
                  <p className="text-[15px] font-semibold text-navy">{item.title}</p>
                  <p className="mt-1 text-[14px] text-body">
                    {new Date(item.starts_at).toLocaleDateString()}
                    {item.location && (
                      <span> · {item.location}</span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-muted">No upcoming events.</p>
          )}

          <section className="mt-6">
            <p className="eyebrow">Current projects</p>
            <h3 className="mt-2 text-[16px] font-bold text-navy">Projects</h3>
            {projects.data?.length ? (
              <ul className="mt-3 space-y-2">
                {projects.data.map((item) => (
                  <li key={item.id} className="border-b border-line pb-2 last:border-b-0 last:pb-0">
                    <p className="text-[14px] font-semibold text-navy">{item.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[14px] text-muted">No published projects.</p>
            )}
          </section>
        </aside>
      </section>
    </main>
  );
}
