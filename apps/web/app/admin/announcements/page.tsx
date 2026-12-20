import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AnnouncementForm } from "@/components/admin/content-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireActiveAdmin } from "@/lib/admin-access";
import { formatClubDate } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnnouncementRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Announcements administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminAnnouncementsPage() {
  return await Content();
}

async function Content() {
  await connection();
  await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });
  const announcements = (data ?? []) as AnnouncementRecord[];
  const published = announcements.filter((a) => a.status === "published").length;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Club operations"
        title="Announcements"
        description="Create notices for members or the public. Drafts stay private until published."
        action={<AdminStatusBadge tone="neutral">{announcements.length} total</AdminStatusBadge>}
      />

      {error ? (
        <div className="mb-6">
          <AdminAlert>Announcements could not be loaded. Check your administrator access and try again.</AdminAlert>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <AdminSection title="New announcement" description="Keep the message clear and factual. Use visibility to control who can read it.">
          <AnnouncementForm />
        </AdminSection>
        <AdminSection title="Visibility notes" description="Announcements are access-controlled by status and visibility.">
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Members only</span> means published but visible only to active signed-in members.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Public</span> means visible on the public announcements page when published.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Pinned</span> keeps an announcement at the top of lists where supported.
            </li>
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">Published: {published} · Draft/archived: {announcements.length - published}</p>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="All announcements" description="Review and edit announcements." action={<span className="text-[13px] font-medium text-muted">{announcements.length} records</span>}>
          {announcements.length === 0 ? (
            <AdminEmptyState title="No announcements yet">
              Create the first announcement using the form above. Drafts are safe to save before publishing.
            </AdminEmptyState>
          ) : (
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <caption className="sr-only">All announcements</caption>
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
                    <th scope="col" className="py-2.5 pl-1 pr-4 font-bold">Announcement</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Audience</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Status</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Last updated</th>
                    <th scope="col" className="py-2.5 pl-4 pr-1 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {announcements.map((announcement) => (
                    <tr key={announcement.id} className="border-b border-line align-top last:border-b-0">
                      <td className="py-4 pl-1 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[15px] font-bold text-navy">{announcement.title}</p>
                          {announcement.pinned ? <AdminStatusBadge tone="neutral">Pinned</AdminStatusBadge> : null}
                        </div>
                        <p className="mt-1.5 line-clamp-2 max-w-md text-[13px] leading-relaxed text-body">{announcement.body}</p>
                      </td>
                      <td className="px-4 py-4">
                        <AdminStatusBadge tone={announcement.visibility === "public" ? "positive" : "warning"}>
                          {announcement.visibility === "public" ? "Public" : "Members only"}
                        </AdminStatusBadge>
                      </td>
                      <td className="px-4 py-4">
                        <AdminStatusBadge tone={announcement.status === "published" ? "positive" : announcement.status === "archived" ? "warning" : "neutral"}>
                          {announcement.status}
                        </AdminStatusBadge>
                      </td>
                      <td className="px-4 py-4 text-[12px] text-muted">
                        <span className="block">
                          {announcement.published_at ? `Published ${formatClubDate(announcement.published_at)}` : "Not published"}
                        </span>
                        <span className="mt-1 block">Created {formatClubDate(announcement.created_at)}</span>
                      </td>
                      <td className="whitespace-nowrap py-4 pl-4 pr-1 text-right">
                        <Link
                          href={`/admin/announcements/${announcement.id}`}
                          className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
