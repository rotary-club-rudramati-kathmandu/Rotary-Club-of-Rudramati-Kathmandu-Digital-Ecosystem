/**
 * Pure helpers for the administration club calendar.
 *
 * This module has no server-only imports and no browser-only imports, so the
 * server pages, the client calendar component and `node --test` can all use it.
 * All date keys are Gregorian (AD) `YYYY-MM-DD` strings derived from timestamps
 * in the club timezone, Asia/Kathmandu.
 */

import { ad2Bs, formatBsDate, isValidAdDate } from "patrojs/utils";

export const CLUB_TIME_ZONE = "Asia/Kathmandu";

/** PatroJS 1.0.2 supports BS 1978-01-01 .. 2099-12-31 (AD 1921-04-13 .. 2043-04-14). */
export const PATRO_SUPPORTED_MIN_AD = "1921-04-13";
export const PATRO_SUPPORTED_MAX_AD = "2043-04-14";

const AD_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SPAN_DAYS = 90;

export type ClubEventStatus = "draft" | "published" | "archived";
export type ClubEventVisibility = "public" | "members";

export type ClubCalendarEventInput = {
  id: string;
  slug: string;
  title: string;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  status: ClubEventStatus;
  visibility: ClubEventVisibility;
};

export type ClubCalendarEvent = {
  id: string;
  slug: string;
  title: string;
  location: string | null;
  status: ClubEventStatus;
  visibility: ClubEventVisibility;
  /** Every AD date key the event covers in Asia/Kathmandu (start through end, inclusive). */
  dateKeys: string[];
  /** True when the event covers more than one Kathmandu date. */
  multiDay: boolean;
  /** Readable AD start date, for example "Dec 21, 2026". */
  adLabel: string;
  /** Readable BS start date, for example "6 Poush 2083". */
  bsLabel: string | null;
  endAdLabel: string | null;
  endBsLabel: string | null;
  /** Time range in Asia/Kathmandu, for example "5:30 PM – 7:00 PM". */
  timeLabel: string;
  upcoming: boolean;
  /** True when the start date is outside PatroJS's supported BS range or invalid. */
  outOfRange: boolean;
};

const kathmanduPartsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: CLUB_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const kathmanduTimeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: CLUB_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

const adLabelFormat = new Intl.DateTimeFormat("en-NP", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function parseTimestamp(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateToKathmanduAdDate(date: Date): string {
  const parts = kathmanduPartsFormat.formatToParts(date);
  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isAdKey(value: string | null | undefined): value is string {
  return Boolean(value && AD_KEY_PATTERN.test(value));
}

/** Convert a timestamp to its Asia/Kathmandu Gregorian date key, "YYYY-MM-DD". */
export function toKathmanduAdDate(value: string | null | undefined): string | null {
  const date = parseTimestamp(value);
  return date ? dateToKathmanduAdDate(date) : null;
}

/** Format a timestamp's time in Asia/Kathmandu, for example "5:30 PM". */
export function toKathmanduTimeLabel(value: string | null | undefined): string | null {
  const date = parseTimestamp(value);
  return date ? kathmanduTimeFormat.format(date) : null;
}

/** Today's AD date key in Asia/Kathmandu, computed from the current clock. */
export function currentKathmanduAdDate(): string {
  return dateToKathmanduAdDate(new Date());
}

/** True when the AD key is a real date inside PatroJS's supported range. */
export function isSupportedAdDate(adKey: string | null | undefined): adKey is string {
  if (!isAdKey(adKey)) return false;
  if (adKey < PATRO_SUPPORTED_MIN_AD || adKey > PATRO_SUPPORTED_MAX_AD) return false;
  return isValidAdDate(adKey);
}

/** Convert an AD date key to a BS date key. Returns null outside the supported range. */
export function adKeyToBsKey(adKey: string | null | undefined): string | null {
  return isSupportedAdDate(adKey) ? ad2Bs(adKey) : null;
}

/** Readable AD date for an AD key, for example "Dec 21, 2026". */
export function formatAdDateLabel(adKey: string | null | undefined): string {
  if (!isAdKey(adKey)) return "Date unavailable";
  const [year, month, day] = adKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return adLabelFormat.format(date);
}

/** Readable BS date for a BS key in English with Latin numerals. */
export function formatBsDateLabel(bsKey: string | null | undefined): string | null {
  if (!bsKey) return null;
  try {
    return formatBsDate(bsKey, { locale: "en", numerals: "latin" });
  } catch {
    return null;
  }
}

/** Add whole days to an AD date key using calendar arithmetic. */
function addAdDays(adKey: string, days: number): string {
  const [year, month, day] = adKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Inclusive list of AD date keys from start to end. Capped to avoid huge ranges. */
export function expandAdDateRange(startKey: string, endKey: string | null | undefined): string[] {
  if (!isAdKey(startKey)) return [];
  if (!isAdKey(endKey) || endKey < startKey) return [startKey];
  const keys: string[] = [];
  let current = startKey;
  while (keys.length < MAX_SPAN_DAYS) {
    keys.push(current);
    if (current === endKey) break;
    current = addAdDays(current, 1);
  }
  return keys;
}

function buildTimeLabel(
  startDate: Date | null,
  endDate: Date | null,
  startAd: string | null,
  endAd: string | null,
): string {
  if (!startDate) return "Time unavailable";
  const startTime = kathmanduTimeFormat.format(startDate);
  if (!endDate || !endAd) return startTime;
  const endTime = kathmanduTimeFormat.format(endDate);
  if (startAd === endAd) return `${startTime} – ${endTime}`;
  return `${startTime} (ends ${formatAdDateLabel(endAd)} ${endTime})`;
}

/** Map one stored event record to the calendar view model. */
export function buildClubCalendarEvent(
  event: ClubCalendarEventInput,
  nowMs: number,
): ClubCalendarEvent {
  const startDate = parseTimestamp(event.starts_at);
  const endDate = parseTimestamp(event.ends_at);
  const startAd = startDate ? dateToKathmanduAdDate(startDate) : null;
  const rawEndAd = endDate ? dateToKathmanduAdDate(endDate) : null;
  const endAd = rawEndAd && startAd && rawEndAd >= startAd ? rawEndAd : null;
  const dateKeys = startAd ? expandAdDateRange(startAd, endAd) : [];
  const multiDay = endAd !== null && endAd !== startAd;

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    location: event.location,
    status: event.status,
    visibility: event.visibility,
    dateKeys,
    multiDay,
    adLabel: formatAdDateLabel(startAd),
    bsLabel: formatBsDateLabel(adKeyToBsKey(startAd)),
    endAdLabel: multiDay ? formatAdDateLabel(endAd) : null,
    endBsLabel: multiDay ? formatBsDateLabel(adKeyToBsKey(endAd)) : null,
    timeLabel: buildTimeLabel(startDate, endDate, startAd, endAd),
    upcoming: startDate !== null && startDate.getTime() >= nowMs,
    outOfRange: startAd === null || !isSupportedAdDate(startAd),
  };
}

/** Map stored events to calendar view models, sorted by start time. */
export function buildClubCalendarEvents(
  events: readonly ClubCalendarEventInput[],
  nowMs: number,
): ClubCalendarEvent[] {
  return [...events]
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map((event) => buildClubCalendarEvent(event, nowMs));
}

/** Map stored events using the current clock. */
export function buildClubCalendarEventsNow(
  events: readonly ClubCalendarEventInput[],
): ClubCalendarEvent[] {
  return buildClubCalendarEvents(events, Date.now());
}

/** Group events by every AD date key they cover. Keeps the sorted event order. */
export function mapEventsByAdDate(
  events: readonly ClubCalendarEvent[],
): Record<string, ClubCalendarEvent[]> {
  const map: Record<string, ClubCalendarEvent[]> = {};
  for (const event of events) {
    for (const key of event.dateKeys) {
      (map[key] ??= []).push(event);
    }
  }
  return map;
}

/** Events that cover the selected AD date. Keeps the sorted event order. */
export function eventsOnAdDate(
  events: readonly ClubCalendarEvent[],
  adKey: string | null | undefined,
): ClubCalendarEvent[] {
  if (!adKey) return [];
  return events.filter((event) => event.dateKeys.includes(adKey));
}

/** Next upcoming events, soonest first. Keeps the sorted event order. */
export function upcomingClubEvents(
  events: readonly ClubCalendarEvent[],
  limit = 4,
): ClubCalendarEvent[] {
  return events.filter((event) => event.upcoming).slice(0, Math.max(0, limit));
}
