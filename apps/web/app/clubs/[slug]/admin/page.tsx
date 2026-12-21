import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";
import { getClubAdminData } from "./actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AnnouncementRecord,
  EventRecord,
  NewsArticleRecord,
  ProjectRecord,
} from "@rotary/shared";
import { formatClubDate } from "@/lib/content";
import {
  AnnouncementForm,
  DeleteContentButton,
  EventForm,
  NewsForm,
  ProjectForm,
} from "@/components/admin/content-forms";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";

export const metadata: Metadata = {
  title: "Club administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubAdminPage({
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
  if (access.kind !== "club-admin") {
    redirect("/access-denied");
  }

  const adminData = await getClubAdminData(slug);
  const supabase = await createSupabaseServerClient();
  const [projects, news, events, announcements] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("club_id", access.club.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("news_articles")
      .select("*")
      .eq("club_id", access.club.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("events")
      .select("*")
      .eq("club_id", access.club.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("announcements")
      .select("*")
      .eq("club_id", access.club.id)
      .order("created_at", { ascending: false }),
  ]);

  const projectRecords = (projects.data ?? []) as ProjectRecord[];
  const newsRecords = (news.data ?? []) as NewsArticleRecord[];
  const eventRecords = (events.data ?? []) as EventRecord[];
  const announcementRecords = (announcements.data ?? []) as AnnouncementRecord[];

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow">Club administration</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Manage {adminData.club.name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Club-scoped membership and content administration.
          </p>
        </div>
        <Link
          href={`/clubs/${slug}`}
          className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
        >
          Back to dashboard
        </Link>
      </div>

      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Club members</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">
          Membership ({adminData.memberships.length})
        </h2>
        <table className="w-full text-left border-collapse mt-6">
          <thead>
            <tr className="border-b border-line">
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase" scope="col">
                Name
              </th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase" scope="col">
                Email
              </th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase" scope="col">
                Club role
              </th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase" scope="col">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {adminData.memberships.map((m) => (
              <tr key={m.id} className="hover:bg-surface">
                <td className="py-4 text-[14px] text-body">
                  {m.profile?.display_name ?? "Member"}
                </td>
                <td className="py-4 text-[14px] text-body">{m.profile?.email}</td>
                <td className="py-4">
                  <AdminStatusBadge
                    tone={m.role === "admin" ? "positive" : "neutral"}
                  >
                    {m.role}
                  </AdminStatusBadge>
                </td>
                <td className="py-4">
                  <AdminStatusBadge
                    tone={m.status === "active" ? "positive" : "neutral"}
                  >
                    {m.status}
                  </AdminStatusBadge>
                </td>
              </tr>
            ))}
            {!adminData.memberships.length && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-[14px] text-muted">
                  No members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Projects</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">Club projects</h2>
        <div className="mt-6">
          <ProjectForm clubId={access.club.id} clubSlug={access.club.slug} />
        </div>
        <ul className="mt-6 space-y-3">
          {projectRecords.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper px-4 py-3">
              <div>
                <p className="font-semibold text-navy">{item.title}</p>
                <p className="text-[13px] text-muted">{item.status} · {formatClubDate(item.published_at)}</p>
              </div>
              <DeleteContentButton id={item.id} kind="projects" clubId={access.club.id} clubSlug={access.club.slug} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">News</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">Club news</h2>
        <div className="mt-6">
          <NewsForm clubId={access.club.id} clubSlug={access.club.slug} />
        </div>
        <ul className="mt-6 space-y-3">
          {newsRecords.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper px-4 py-3">
              <div>
                <p className="font-semibold text-navy">{item.title}</p>
                <p className="text-[13px] text-muted">{item.status} · {formatClubDate(item.published_at)}</p>
              </div>
              <DeleteContentButton id={item.id} kind="news_articles" clubId={access.club.id} clubSlug={access.club.slug} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Events</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">Club events</h2>
        <div className="mt-6">
          <EventForm clubId={access.club.id} clubSlug={access.club.slug} />
        </div>
        <ul className="mt-6 space-y-3">
          {eventRecords.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper px-4 py-3">
              <div>
                <p className="font-semibold text-navy">{item.title}</p>
                <p className="text-[13px] text-muted">{item.status}</p>
              </div>
              <DeleteContentButton id={item.id} kind="events" clubId={access.club.id} clubSlug={access.club.slug} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Announcements</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">Club announcements</h2>
        <div className="mt-6">
          <AnnouncementForm clubId={access.club.id} clubSlug={access.club.slug} />
        </div>
        <ul className="mt-6 space-y-3">
          {announcementRecords.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper px-4 py-3">
              <div>
                <p className="font-semibold text-navy">{item.title}</p>
                <p className="text-[13px] text-muted">{item.status}</p>
              </div>
              <DeleteContentButton id={item.id} kind="announcements" clubId={access.club.id} clubSlug={access.club.slug} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
