import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DeleteContentButton, EventForm } from "@/components/admin/content-forms";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { requireActiveAdmin } from "@/lib/admin-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EventRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Edit event",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  return await Content({ params });
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireActiveAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const event = data as EventRecord;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/admin/events" className="text-[13px] font-semibold text-royal hover:underline">
        ← All events
      </Link>
      <div className="mt-4">
        <AdminPageHeader eyebrow="Club operations" title="Edit event" description="Update the event record. Publishing and visibility follow the selected status." />
      </div>
      <AdminSection title={event.title} description={`Slug: /${event.slug}`}>
        <EventForm event={event} />
      </AdminSection>
      <div className="mt-6 rounded-card border border-error/20 bg-error-bg p-5">
        <p className="text-[14px] font-semibold text-navy">Danger zone</p>
        <p className="mt-1 text-[13px] leading-relaxed text-body">Deleting removes this event from the website and mobile app immediately. This cannot be undone from the UI.</p>
        <div className="mt-4">
          <DeleteContentButton id={event.id} kind="events" />
        </div>
      </div>
    </main>
  );
}
