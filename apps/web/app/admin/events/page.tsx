import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { EventForm } from "@/components/admin/content-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { ClubCalendar } from "@/components/admin/club-calendar";
import { requireActiveAdmin } from "@/lib/admin-access";
import {
  buildClubCalendarEventsNow,
  currentKathmanduAdDate,
} from "@/lib/club-calendar";
import { formatClubDateTime } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EventRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Events administration",
  robots: { index: false, follow: false },
};

export const instant = false;

function isUpcoming(startsAt: string) {
  const time = new Date(startsAt).getTime();
  return Number.isFinite(time) && time >= Date.now();
}

const clubDatePartFormat = new Intl.DateTimeFormat("en-NP", {
  timeZone: "Asia/Kathmandu",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function eventDateTile(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = clubDatePartFormat.formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;
  if (!day || !month || !year) return null;
  return { day, month, year };
}

export default async function AdminEventsPage() {
  return await Content();
}

async function Content() {
  await connection();
  await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: false });
  const events = (data ?? []) as EventRecord[];
  const upcoming = events.filter((e) => isUpcoming(e.starts_at)).length;
  const past = events.length - upcoming;
  const calendarEvents = buildClubCalendarEventsNow(events);
  const todayAd = currentKathmanduAdDate();

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Club operations"
        title="Events & meetings"
        description="Publish club meetings, service activities and member events. Use status and visibility to control who can see each event."
        action={<AdminStatusBadge tone="neutral">{events.length} total</AdminStatusBadge>}
      />

      {error ? (
        <div className="mb-6">
          <AdminAlert>Events could not be loaded. Check your administrator access and try again.</AdminAlert>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <AdminSection title="New event" description="Create an event or meeting. Dates use your local input and are stored as timestamps.">
          <EventForm />
        </AdminSection>
        <AdminSection title="Scheduling notes" description="How event records behave.">
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Upcoming / past</span> is based on the event start time (shown below for reference only).
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Published public events</span> appear on the website and can be read by the mobile app.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Members only</span> keeps a published event restricted to active signed-in members.
            </li>
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Upcoming (by start time): {upcoming} · Past: {past}
          </p>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Club calendar"
          description="Bikram Sambat calendar with club events from the records below. Select a date to view its events."
        >
          {error ? (
            <AdminAlert>
              Club events could not be loaded for the calendar. Try again after
              reloading the page.
            </AdminAlert>
          ) : (
            <ClubCalendar events={calendarEvents} todayAd={todayAd} />
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="All events" description="Review, edit and open live public events." action={<span className="text-[13px] font-medium text-muted">{events.length} records</span>}>
          {events.length === 0 ? (
            <AdminEmptyState title="No events yet">
              Create the first event using the form above. Drafts are safe to save before publishing.
            </AdminEmptyState>
          ) : (
            <ul className="grid gap-3">
              {events.map((event) => {
                const upcomingEvent = isUpcoming(event.starts_at);
                const tile = eventDateTile(event.starts_at);
                return (
                  <li key={event.id} className="rounded-card border border-line bg-paper p-5">
                    <div className="flex gap-4">
                      <div
                        aria-hidden="true"
                        className="flex w-[72px] shrink-0 flex-col items-center self-start rounded-card border border-line bg-white px-2 py-3 text-center sm:w-[84px]"
                      >
                        {tile ? (
                          <>
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-royal">{tile.month}</span>
                            <span className="text-[26px] font-bold leading-tight text-navy">{tile.day}</span>
                            <span className="text-[11px] font-semibold text-muted">{tile.year}</span>
                          </>
                        ) : (
                          <span className="text-[11px] font-semibold text-muted">No date</span>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[15px] font-bold text-navy">{event.title}</p>
                            <AdminStatusBadge tone={event.status === "published" ? "positive" : event.status === "archived" ? "warning" : "neutral"}>
                              {event.status}
                            </AdminStatusBadge>
                            <AdminStatusBadge tone={event.visibility === "public" ? "positive" : "warning"}>
                              {event.visibility === "public" ? "Public" : "Members only"}
                            </AdminStatusBadge>
                            <AdminStatusBadge tone={upcomingEvent ? "positive" : "neutral"}>
                              {upcomingEvent ? "Upcoming" : "Past"}
                            </AdminStatusBadge>
                          </div>
                          <p className="mt-2 text-[13px] text-body">{event.description}</p>
                          <p className="mt-2 text-[12px] text-muted">
                            {formatClubDateTime(event.starts_at)}
                            {event.ends_at ? ` – ${formatClubDateTime(event.ends_at)}` : ""}
                            {event.location ? ` · ${event.location}` : ""}
                            {" · "}/{event.slug}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 sm:shrink-0">
                          <Link href={`/admin/events/${event.id}`} className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy">Edit</Link>
                          {event.status === "published" && event.visibility === "public" ? (
                            <Link href={`/events/${event.slug}`} className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-royal hover:border-royal">View live</Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
