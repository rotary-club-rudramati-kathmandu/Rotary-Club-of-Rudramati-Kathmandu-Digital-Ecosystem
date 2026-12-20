import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adminNavigation,
  adminPageTitle,
  canSeeAdminItem,
} from "../content/admin-navigation.ts";
import {
  formatAuditAction,
  formatAuditTimestamp,
  membershipTotal,
  summarizePublishedContent,
} from "../lib/admin-dashboard-format.ts";

const overviewItem = adminNavigation[0].items[0];
const membersItem = adminNavigation[0].items[1];
const rolesItem = adminNavigation[2].items[0];
const plannedItem = adminNavigation[2].items[0];
const projectsItem = adminNavigation[1].items[0];

test("admin navigation visibility follows the role hierarchy", () => {
  assert.equal(canSeeAdminItem("super_admin", rolesItem), true);
  assert.equal(canSeeAdminItem("admin", rolesItem), false);
  assert.equal(canSeeAdminItem("admin", membersItem), true);
  assert.equal(canSeeAdminItem("member", membersItem), false);
  assert.equal(canSeeAdminItem(null, overviewItem), false);
});

test("planned navigation entries do not link to unfinished routes", () => {
  assert.equal(plannedItem.available, false);
  assert.equal(plannedItem.href, undefined);
  assert.ok(plannedItem.note);
});

test("implemented content navigation entries link to admin routes", () => {
  assert.equal(projectsItem.available, true);
  assert.equal(projectsItem.href, "/admin/projects");
});

test("admin page titles resolve from the navigation model", () => {
  assert.equal(adminPageTitle("/admin"), "Overview");
  assert.equal(adminPageTitle("/admin/members/123"), "Members");
  assert.equal(adminPageTitle("/admin/unknown"), "Administration");
});

test("published content summary reports only source-backed counts", () => {
  const summary = summarizePublishedContent({
    projects: [{}, {}, {}],
    events: { upcoming: [{}] },
    news: [{}, {}],
    announcements: [{}],
  });

  assert.equal(summary.projects, 3);
  assert.equal(summary.upcomingEvents, 1);
  assert.equal(summary.news, 2);
  assert.equal(summary.announcements, 1);
  assert.match(summary.note, /Live counts/);
});

test("audit helper labels known actions and handles unknown actions safely", () => {
  assert.equal(formatAuditAction("member_approved"), "Membership approved");
  assert.equal(formatAuditAction("unknown_action"), "Administrative activity");
});

test("audit timestamps handle invalid values without throwing", () => {
  assert.equal(formatAuditTimestamp("not-a-date"), "Date unavailable");
  assert.notEqual(formatAuditTimestamp("2026-12-18T12:00:00Z"), "Date unavailable");
});

test("membership totals sum every status", () => {
  assert.equal(
    membershipTotal({ active: 2, pending: 1, rejected: 0, revoked: 1 }),
    4,
  );
});
