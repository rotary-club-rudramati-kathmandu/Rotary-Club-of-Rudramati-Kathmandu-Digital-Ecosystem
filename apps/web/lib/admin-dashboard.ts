import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildClubCalendarEvents,
  type ClubCalendarEvent,
  type ClubCalendarEventInput,
} from "./club-calendar";
import {
  formatAuditAction,
  formatAuditTimestamp,
  membershipTotal,
  type MembershipCounts,
  type PublishedContentSummary,
} from "./admin-dashboard-format";

type MemberStatus = "active" | "pending" | "rejected" | "revoked";

export type DashboardAuditEntry = {
  id: string;
  action: string;
  label: string;
  timestamp: string;
  iso: string;
};

export type SuperAdminDashboardData = {
  membership: MembershipCounts;
  membershipTotal: number;
  invitations: {
    pending: number;
    deliveryFailed: number;
  };
  audit: DashboardAuditEntry[];
  published: PublishedContentSummary;
  calendar: {
    events: ClubCalendarEvent[];
    unavailable: boolean;
  };
};

/**
 * Reads only from existing server-side interfaces. RLS and the caller's active
 * admin role are enforced by the Supabase server client and policies.
 */
export async function getSuperAdminDashboardData(): Promise<SuperAdminDashboardData> {
  const supabase = await createSupabaseServerClient();
  const now = new Date().toISOString();

  const [
    activeResult,
    pendingResult,
    rejectedResult,
    revokedResult,
    pendingInvitationsResult,
    failedDeliveryResult,
    auditResult,
    publishedProjectsResult,
    publishedEventsResult,
    publishedNewsResult,
    publishedAnnouncementsResult,
    calendarEventsResult,
  ] = await Promise.all([
    countMemberProfiles(supabase, "active"),
    countMemberProfiles(supabase, "pending"),
    countMemberProfiles(supabase, "rejected"),
    countMemberProfiles(supabase, "revoked"),
    // Only rows the current role may read, and only unexpired pending rows.
    supabase
      .from("membership_invitations")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .gt("expires_at", now),
    supabase
      .from("membership_invitations")
      .select("id", { count: "exact", head: true })
      .eq("delivery_status", "failed"),
    supabase
      .from("membership_audit_events")
      .select("id, action, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("visibility", "public"),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("visibility", "public")
      .gte("starts_at", now),
    supabase
      .from("news_articles")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("visibility", "public"),
    supabase
      .from("announcements")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("visibility", "public"),
    // Calendar source: the same events table, all statuses readable by admins.
    supabase
      .from("events")
      .select("id, slug, title, location, starts_at, ends_at, status, visibility")
      .order("starts_at", { ascending: true })
      .limit(500),
  ]);

  const countErrors = [
    activeResult.error,
    pendingResult.error,
    rejectedResult.error,
    revokedResult.error,
    pendingInvitationsResult.error,
    failedDeliveryResult.error,
    auditResult.error,
    publishedProjectsResult.error,
    publishedEventsResult.error,
    publishedNewsResult.error,
    publishedAnnouncementsResult.error,
  ];
  if (countErrors.some(Boolean)) {
    throw new Error("Unable to load administration overview data.");
  }

  const membership: MembershipCounts = {
    active: activeResult.count ?? 0,
    pending: pendingResult.count ?? 0,
    rejected: rejectedResult.count ?? 0,
    revoked: revokedResult.count ?? 0,
  };

  const calendarEvents = calendarEventsResult.error
    ? []
    : buildClubCalendarEvents(
        (calendarEventsResult.data ?? []) as ClubCalendarEventInput[],
        Date.parse(now),
      );

  const audit: DashboardAuditEntry[] = (auditResult.data ?? []).map((event) => ({
    id: event.id,
    action: event.action,
    label: formatAuditAction(event.action),
    timestamp: formatAuditTimestamp(event.created_at),
    iso: event.created_at,
  }));

  return {
    membership,
    membershipTotal: membershipTotal(membership),
    invitations: {
      pending: pendingInvitationsResult.count ?? 0,
      deliveryFailed: failedDeliveryResult.count ?? 0,
    },
    audit,
    published: {
      projects: publishedProjectsResult.count ?? 0,
      upcomingEvents: publishedEventsResult.count ?? 0,
      news: publishedNewsResult.count ?? 0,
      announcements: publishedAnnouncementsResult.count ?? 0,
      note: "Counts are read live from the published content tables used by the website and mobile app.",
    },
    calendar: {
      events: calendarEvents,
      unavailable: calendarEventsResult.error !== null,
    },
  };
}

async function countMemberProfiles(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  status: MemberStatus,
) {
  return supabase
    .from("member_profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", status);
}
