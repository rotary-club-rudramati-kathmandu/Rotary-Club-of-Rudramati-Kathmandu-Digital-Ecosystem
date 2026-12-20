import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AnnouncementForm, DeleteContentButton } from "@/components/admin/content-forms";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireActiveAdmin } from "@/lib/admin-access";
import { formatClubDate } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnnouncementRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Edit announcement",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  return await Content({ params });
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
      <dt className="text-[12px] font-semibold text-muted">{label}</dt>
      <dd className="text-right text-[13px] text-navy">{children}</dd>
    </div>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireActiveAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("announcements").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const announcement = data as AnnouncementRecord;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/admin/announcements" className="text-[13px] font-semibold text-royal hover:underline">
        ← All announcements
      </Link>
      <div className="mt-4">
        <AdminPageHeader eyebrow="Club operations" title="Edit announcement" description="Update the announcement. Visibility and status control who can read it." />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <AdminSection title={announcement.title} description="Announcement details">
          <AnnouncementForm announcement={announcement} />
        </AdminSection>
        <AdminSection title="Publishing" description="Current state of this announcement.">
          <dl>
            <DetailRow label="Status">
              <AdminStatusBadge tone={announcement.status === "published" ? "positive" : announcement.status === "archived" ? "warning" : "neutral"}>
                {announcement.status}
              </AdminStatusBadge>
            </DetailRow>
            <DetailRow label="Visibility">
              <AdminStatusBadge tone={announcement.visibility === "public" ? "positive" : "warning"}>
                {announcement.visibility === "public" ? "Public" : "Members only"}
              </AdminStatusBadge>
            </DetailRow>
            <DetailRow label="Pinned">{announcement.pinned ? "Pinned to the top" : "Not pinned"}</DetailRow>
            <DetailRow label="Published">
              {announcement.published_at ? formatClubDate(announcement.published_at) : "Not published"}
            </DetailRow>
            <DetailRow label="Created">{formatClubDate(announcement.created_at)}</DetailRow>
            <DetailRow label="Updated">{formatClubDate(announcement.updated_at)}</DetailRow>
          </dl>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Change status and visibility in the form, then save to update the announcement.
          </p>
        </AdminSection>
      </div>
      <div className="mt-6 rounded-card border border-error/20 bg-error-bg p-5">
        <p className="text-[14px] font-semibold text-navy">Danger zone</p>
        <p className="mt-1 text-[13px] leading-relaxed text-body">Deleting removes this announcement immediately. This cannot be undone from the UI.</p>
        <div className="mt-4">
          <DeleteContentButton id={announcement.id} kind="announcements" />
        </div>
      </div>
    </main>
  );
}
