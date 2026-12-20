"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Calendar } from "patrojs";
import "patrojs/style.css";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import {
  PATRO_SUPPORTED_MAX_AD,
  PATRO_SUPPORTED_MIN_AD,
  adKeyToBsKey,
  eventsOnAdDate,
  formatAdDateLabel,
  formatBsDateLabel,
  isSupportedAdDate,
  mapEventsByAdDate,
  upcomingClubEvents,
  type ClubCalendarEvent,
} from "@/lib/club-calendar";

/**
 * Rotary tokens mapped to PatroJS public custom properties.
 * Only documented public props and CSS variables are used.
 */
const calendarStyle = {
  "--patro-surface": "#ffffff",
  "--patro-text": "#082447",
  "--patro-muted": "#5c6675",
  "--patro-sub": "#4a5568",
  "--patro-faint": "#5c6675",
  "--patro-faint-sub": "#5c6675",
  "--patro-border": "#e2e5ea",
  "--patro-border-hover": "#cbd2dc",
  "--patro-hover": "#eef3fa",
  "--patro-accent": "#17458f",
  "--patro-today": "#17458f",
  "--patro-weekend": "#b42318",
  "--patro-danger": "#b42318",
  "--patro-sel-bg": "#17458f",
  "--patro-sel-sub": "#dce7f5",
  "--patro-sel-text": "#ffffff",
  "--patro-glow": "0 0 0 transparent",
  "--patro-shadow": "0 0 0 1px #e2e5ea, 0 1px 2px rgba(8, 36, 71, 0.06)",
  "--patro-radius-popover": "8px",
  "--patro-radius-cell": "6px",
  "--patro-font": "var(--font-open-sans), Arial, Helvetica, sans-serif",
  "--patro-font-devanagari":
    "var(--font-open-sans), Arial, Helvetica, sans-serif",
  width: "100%",
  maxWidth: "360px",
} as CSSProperties;

function statusTone(status: ClubCalendarEvent["status"]) {
  if (status === "published") return "positive" as const;
  if (status === "archived") return "warning" as const;
  return "neutral" as const;
}

function EventMarker() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width: 6,
        height: 6,
        borderRadius: 9999,
        backgroundColor: "#f7a81b",
        boxShadow: "0 0 0 1px rgba(8, 36, 71, 0.18)",
      }}
    />
  );
}

export function ClubCalendar({
  events,
  todayAd,
}: {
  events: ClubCalendarEvent[];
  /** Today's Gregorian date key in Asia/Kathmandu, computed on the server. */
  todayAd: string;
}) {
  const safeToday = isSupportedAdDate(todayAd) ? todayAd : PATRO_SUPPORTED_MIN_AD;
  const [selectedAd, setSelectedAd] = useState(safeToday);

  const eventsByDate = useMemo(() => mapEventsByAdDate(events), [events]);
  const upcoming = useMemo(() => upcomingClubEvents(events), [events]);
  const selectedEvents = eventsOnAdDate(events, selectedAd);
  const outOfRangeCount = events.filter((event) => event.outOfRange).length;
  const selectedBsLabel = formatBsDateLabel(adKeyToBsKey(selectedAd));
  const selectedAdLabel = formatAdDateLabel(selectedAd);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      {/* Public dayClassName hook: keep the selected fill on hover. */}
      <style>{`
        .rotary-club-calendar .rotary-cal-day-selected:hover {
          background-color: var(--patro-sel-bg);
        }
      `}</style>
      <div className="min-w-0">
        <p className="mb-3 flex items-center gap-2 text-[12px] font-medium text-muted">
          <EventMarker />
          Gold dot marks a date with club events
        </p>
        <Calendar
          calendar="BS"
          locale="en"
          numerals="latin"
          weekendDays={[6]}
          showTodayButton
          today={safeToday}
          minDate={PATRO_SUPPORTED_MIN_AD}
          maxDate={PATRO_SUPPORTED_MAX_AD}
          value={selectedAd}
          onChange={(value) => {
            if (value) setSelectedAd(value.ad);
          }}
          className="rotary-club-calendar"
          style={calendarStyle}
          dayClassName={(date) =>
            date.ad === selectedAd ? "rotary-cal-day-selected" : undefined
          }
          dayContent={(date) =>
            eventsByDate[date.ad]?.length ? <EventMarker /> : null
          }
          dayLabel={(date) => {
            const count = eventsByDate[date.ad]?.length ?? 0;
            if (count === 0) return undefined;
            return `${count} club event${count === 1 ? "" : "s"}`;
          }}
        />
        <p className="mt-3 text-[12px] leading-relaxed text-muted">
          Bikram Sambat dates are shown with the Gregorian AD date below each
          day. Supported range: 1978 to 2099 BS.
        </p>
        {outOfRangeCount > 0 ? (
          <p className="mt-2 text-[12px] leading-relaxed text-warning">
            {outOfRangeCount} event{outOfRangeCount === 1 ? "" : "s"} fall
            outside the supported calendar range and are not marked on the grid.
          </p>
        ) : null}
      </div>

      <div className="min-w-0 space-y-5">
        <div>
          <p className="eyebrow">Selected date</p>
          {selectedBsLabel ? (
            <h4 className="mt-2 text-[20px] font-bold leading-tight text-navy">
              {selectedBsLabel}
            </h4>
          ) : null}
          <p className="mt-1 text-[13px] font-semibold text-royal">
            {selectedAdLabel}
          </p>

          {selectedEvents.length === 0 ? (
            <p className="mt-4 rounded-card border border-line bg-paper px-4 py-3 text-[13px] text-muted">
              {events.length === 0
                ? "No club events are recorded yet. Create an event from the Events administration page."
                : "No club events on this date."}
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {selectedEvents.map((event) => (
                <li
                  key={event.id}
                  className="rounded-card border border-line bg-paper p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-bold text-navy">
                      {event.title}
                    </p>
                    <AdminStatusBadge tone={statusTone(event.status)}>
                      {event.status}
                    </AdminStatusBadge>
                    <AdminStatusBadge
                      tone={event.visibility === "public" ? "positive" : "warning"}
                    >
                      {event.visibility === "public" ? "Public" : "Members only"}
                    </AdminStatusBadge>
                  </div>
                  <dl className="mt-3 grid gap-x-3 gap-y-1 text-[12px] leading-relaxed text-body sm:grid-cols-[72px_minmax(0,1fr)]">
                    <dt className="font-semibold text-muted">BS date</dt>
                    <dd>
                      {event.bsLabel ?? "Outside supported range"}
                      {event.multiDay && event.endBsLabel ? ` – ${event.endBsLabel}` : ""}
                    </dd>
                    <dt className="font-semibold text-muted">AD date</dt>
                    <dd>
                      {event.adLabel}
                      {event.multiDay && event.endAdLabel ? ` – ${event.endAdLabel}` : ""}
                    </dd>
                    <dt className="font-semibold text-muted">Time</dt>
                    <dd>{event.timeLabel}</dd>
                    <dt className="font-semibold text-muted">Venue</dt>
                    <dd>{event.location?.trim() || "Venue not set"}</dd>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/admin/events/${event.id}`}
                      className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong bg-white px-3 text-[12px] font-semibold text-navy hover:border-navy"
                    >
                      Open event record
                    </Link>
                    {event.status === "published" && event.visibility === "public" ? (
                      <Link
                        href={`/events/${event.slug}`}
                        className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong bg-white px-3 text-[12px] font-semibold text-royal hover:border-royal"
                      >
                        View live
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-line pt-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
            Upcoming events
          </p>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">
              No upcoming events in the club records.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcoming.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-navy">
                      {event.title}
                    </p>
                    <p className="mt-1 text-[12px] text-muted">
                      {event.bsLabel ? `${event.bsLabel} BS · ` : ""}
                      {event.adLabel} · {event.timeLabel}
                      {event.location?.trim() ? ` · ${event.location}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/admin/events/${event.id}`}
                    className="inline-flex min-h-9 shrink-0 items-center self-start rounded-[4px] border border-line-strong bg-white px-3 text-[12px] font-semibold text-royal hover:border-royal"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
