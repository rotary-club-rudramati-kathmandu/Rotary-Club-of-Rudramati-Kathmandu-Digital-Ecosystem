import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PATRO_SUPPORTED_MAX_AD,
  PATRO_SUPPORTED_MIN_AD,
  adKeyToBsKey,
  buildClubCalendarEvent,
  buildClubCalendarEvents,
  eventsOnAdDate,
  expandAdDateRange,
  formatAdDateLabel,
  formatBsDateLabel,
  isSupportedAdDate,
  mapEventsByAdDate,
  toKathmanduAdDate,
  toKathmanduTimeLabel,
  upcomingClubEvents,
} from "../lib/club-calendar.ts";

const NOW = Date.parse("2026-12-20T06:00:00Z");

const meeting = {
  id: "event-meeting",
  slug: "weekly-club-meeting",
  title: "Weekly club meeting",
  location: "Hotel Yak & Yeti",
  starts_at: "2026-12-21T11:45:00Z", // 5:30 PM in Asia/Kathmandu
  ends_at: "2026-12-21T13:15:00Z", // 7:00 PM in Asia/Kathmandu
  status: "published",
  visibility: "public",
};

const cleanup = {
  id: "event-cleanup",
  slug: "community-cleanup",
  title: "Community cleanup drive",
  location: null,
  starts_at: "2026-11-15T02:00:00Z",
  ends_at: null,
  status: "draft",
  visibility: "members",
};

test("Kathmandu date keys use timezone-aware conversion, not browser-local time", () => {
  // 18:30 UTC on Dec 20 is already 00:15 on Dec 21 in Kathmandu (UTC+5:45).
  assert.equal(toKathmanduAdDate("2026-12-20T18:30:00Z"), "2026-12-21");
  // 18:00 UTC on Dec 20 is 23:45 on Dec 20 in Kathmandu.
  assert.equal(toKathmanduAdDate("2026-12-20T18:00:00Z"), "2026-12-20");
  assert.equal(toKathmanduAdDate("not-a-date"), null);
  assert.equal(toKathmanduAdDate(null), null);
});

test("Kathmandu time labels use 12-hour clock", () => {
  assert.equal(toKathmanduTimeLabel("2026-12-21T11:45:00Z"), "5:30 PM");
  assert.equal(toKathmanduTimeLabel("2026-12-21T13:15:00Z"), "7:00 PM");
  assert.equal(toKathmanduTimeLabel("invalid"), null);
});

test("supported range matches PatroJS BS 1978–2099 limits", () => {
  assert.equal(PATRO_SUPPORTED_MIN_AD, "1921-04-13");
  assert.equal(PATRO_SUPPORTED_MAX_AD, "2043-04-14");
  assert.equal(isSupportedAdDate("1921-04-13"), true);
  assert.equal(isSupportedAdDate("1921-04-12"), false);
  assert.equal(isSupportedAdDate("2043-04-14"), true);
  assert.equal(isSupportedAdDate("2043-04-15"), false);
  assert.equal(isSupportedAdDate("2026-02-30"), false);
  assert.equal(isSupportedAdDate(null), false);
});

test("AD to BS conversion returns known dates and null outside the range", () => {
  assert.equal(adKeyToBsKey("2026-12-21"), "2083-09-06");
  assert.equal(adKeyToBsKey("1921-04-12"), null);
  assert.equal(adKeyToBsKey("2043-04-15"), null);
});

test("human labels use English and Latin numerals", () => {
  assert.equal(formatAdDateLabel("2026-12-21"), "Dec 21, 2026");
  assert.equal(formatAdDateLabel(null), "Date unavailable");
  assert.equal(formatBsDateLabel("2083-09-06"), "6 Poush 2083");
  assert.equal(formatBsDateLabel(null), null);
});

test("multi-day events cover every Kathmandu date from start to end", () => {
  const event = buildClubCalendarEvent(
    {
      ...meeting,
      starts_at: "2026-12-20T18:30:00Z", // Dec 21 in Kathmandu
      ends_at: "2026-12-22T06:15:00Z", // Dec 22 in Kathmandu
    },
    NOW,
  );
  assert.deepEqual(event.dateKeys, ["2026-12-21", "2026-12-22"]);
  assert.equal(event.multiDay, true);
  assert.equal(event.bsLabel, "6 Poush 2083");
  assert.equal(event.endBsLabel, "7 Poush 2083");
  assert.equal(event.endAdLabel, "Dec 22, 2026");
  assert.match(event.timeLabel, /ends Dec 22, 2026/);
});

test("single-day event maps BS/AD dates, time, venue and status", () => {
  const event = buildClubCalendarEvent(meeting, NOW);
  assert.equal(event.dateKeys[0], "2026-12-21");
  assert.equal(event.bsLabel, "6 Poush 2083");
  assert.equal(event.adLabel, "Dec 21, 2026");
  assert.equal(event.multiDay, false);
  assert.equal(event.endAdLabel, null);
  assert.equal(event.endBsLabel, null);
  assert.equal(event.timeLabel, "5:30 PM – 7:00 PM");
  assert.equal(event.location, "Hotel Yak & Yeti");
  assert.equal(event.status, "published");
  assert.equal(event.upcoming, true);
  assert.equal(event.outOfRange, false);
  assert.deepEqual(event.dateKeys, ["2026-12-21"]);
});

test("out-of-range and invalid timestamps do not throw", () => {
  const oldEvent = buildClubCalendarEvent(
    { ...meeting, starts_at: "1910-01-01T00:00:00Z", ends_at: null },
    NOW,
  );
  assert.equal(oldEvent.bsLabel, null);
  assert.equal(oldEvent.multiDay, false);
  assert.equal(oldEvent.outOfRange, true);

  const badEvent = buildClubCalendarEvent(
    { ...meeting, starts_at: "not-a-date", ends_at: null },
    NOW,
  );
  assert.equal(badEvent.adLabel, "Date unavailable");
  assert.equal(badEvent.timeLabel, "Time unavailable");
  assert.deepEqual(badEvent.dateKeys, []);
  assert.equal(badEvent.outOfRange, true);
});

test("multiple events on the same date are grouped and sorted", () => {
  const secondMeeting = {
    ...meeting,
    id: "event-late",
    title: "Board meeting",
    starts_at: "2026-12-21T14:00:00Z",
    ends_at: null,
  };
  const events = buildClubCalendarEvents([secondMeeting, meeting, cleanup], NOW);
  const byDate = mapEventsByAdDate(events);
  assert.equal(byDate["2026-12-21"].length, 2);
  assert.deepEqual(
    byDate["2026-12-21"].map((event) => event.id),
    ["event-meeting", "event-late"],
  );
  assert.equal(eventsOnAdDate(events, "2026-12-21").length, 2);
  assert.equal(eventsOnAdDate(events, "2026-12-22").length, 0);
});

test("upcoming list excludes past events and respects the limit", () => {
  const events = buildClubCalendarEvents(
    [
      cleanup,
      meeting,
      { ...meeting, id: "e2", starts_at: "2026-12-22T11:45:00Z" },
      { ...meeting, id: "e3", starts_at: "2026-12-23T11:45:00Z" },
    ],
    NOW,
  );
  const upcoming = upcomingClubEvents(events, 2);
  assert.deepEqual(
    upcoming.map((event) => event.id),
    ["event-meeting", "e2"],
  );
  assert.deepEqual(expandAdDateRange("2026-12-30", "2027-01-02"), [
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
});
