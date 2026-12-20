/**
 * Pure presentation helpers for the administration dashboard.
 *
 * These helpers contain no environment reads, no Supabase imports and no
 * server-only code so they can be tested directly with `node --test`.
 */

export type PublishedContentInput = {
  projects: readonly unknown[];
  events: { upcoming: readonly unknown[] };
  news: readonly unknown[];
  announcements?: readonly unknown[];
};

export type PublishedContentSummary = {
  projects: number;
  upcomingEvents: number;
  news: number;
  announcements: number;
  note: string;
};

export function summarizePublishedContent(
  content: PublishedContentInput,
): PublishedContentSummary {
  return {
    projects: content.projects.length,
    upcomingEvents: content.events.upcoming.length,
    news: content.news.length,
    announcements: (content.announcements ?? []).length,
    note: "Live counts from the published public content tables used by the website and mobile app.",
  };
}

const auditActionLabels: Record<string, string> = {
  invitation_created: "Invitation created",
  invitation_accepted: "Invitation accepted",
  invitation_delivery_failed: "Invitation delivery failed",
  invitation_delivery_sent: "Invitation delivery sent",
  invitation_reissued: "Invitation reissued",
  invitation_revoked: "Invitation revoked",
  member_approved: "Membership approved",
  member_rejected: "Membership declined",
  member_revoked: "Membership revoked",
  admin_granted: "Administrator role granted",
  admin_revoked: "Administrator role revoked",
  super_admin_bootstrapped: "Super Admin initialized",
  super_admin_transferred: "Super Admin transferred",
};

export function formatAuditAction(action: string) {
  return auditActionLabels[action] ?? "Administrative activity";
}

export function formatAuditTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export type MembershipCounts = {
  active: number;
  pending: number;
  rejected: number;
  revoked: number;
};

export function membershipTotal(counts: MembershipCounts) {
  return counts.active + counts.pending + counts.rejected + counts.revoked;
}
