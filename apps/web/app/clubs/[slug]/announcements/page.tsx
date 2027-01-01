import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";

export const metadata: Metadata = {
  title: "Announcements",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubAnnouncementsPage({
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

  return await ClubAnnouncementsContent(access);
}

async function ClubAnnouncementsContent(access: {
  kind: string;
  club: { id: string; name: string; slug: string };
}) {
  const supabase = await (await import("@/lib/supabase/server")).createSupabaseServerClient();

  const { data: announcements, error } = await supabase
    .from("announcements")
    .select("id,title,body,pinned,published_at,created_at,status,visibility")
    .eq("club_id", access.club.id)
    .eq("status", "published")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error("Unable to load announcements.");
  }

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow">Club announcements</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Announcements
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Official announcements from {access.club.name}.
          </p>
        </div>
        <Link
          href={`/clubs/${access.club.slug}`}
          className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
        >
          Back to dashboard
        </Link>
      </div>

      {announcements?.length ? (
        <ul className="space-y-4">
          {announcements.map((item) => (
            <li key={item.id} className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
              <div className="flex items-start gap-3">
                {item.pinned && (
                  <span className="shrink-0 inline-flex items-center rounded-[4px] bg-warningBg px-2 py-0.5 text-[12px] font-semibold text-warning">
                    Pinned
                  </span>
                )}
                <div>
                  <p className="text-[12px] font-semibold text-muted tracking-wider uppercase mb-1">
                    {new Date(item.published_at || item.created_at).toLocaleDateString()}
                  </p>
                  <h2 className="mt-0 mb-2 text-[18px] font-bold text-navy">
                    {item.title}
                  </h2>
                  <p className="text-[14px] leading-relaxed text-body">
                    {item.body}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <section className="rounded-card border border-line bg-white p-12 shadow-card text-center">
          <p className="text-[15px] text-body">No published announcements.</p>
        </section>
      )}
    </main>
  );
}
