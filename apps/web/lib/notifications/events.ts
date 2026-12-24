export const notificationEventTypes = [
  "membership.invitation_created",
  "membership.invitation_reissued",
  "membership.invitation_accepted",
  "membership.approved",
  "membership.rejected",
  "membership.revoked",
  "admin.invitation_delivery_failed",
  "event.published",
  "event.updated",
  "event.cancelled",
  "project.published",
  "project.updated",
  "news.published",
  "news.updated",
  "announcement.published",
  "announcement.updated",
] as const;

export type NotificationEventType = (typeof notificationEventTypes)[number];

export type NotificationAudiencePolicy =
  | "affected_member"
  | "active_members"
  | "configured_administrators"
  | "auth_owned";

export type NotificationEventPolicy = {
  eventType: NotificationEventType;
  label: string;
  category: "Membership" | "Content" | "Administration";
  description: string;
  audience: NotificationAudiencePolicy;
  templateId: string;
  transport: "application" | "supabase_auth";
  toggleable: boolean;
};

export const notificationEventPolicies: NotificationEventPolicy[] = [
  {
    eventType: "membership.invitation_created",
    label: "Invitation created",
    category: "Membership",
    description: "Secure invitation email for a new invitee. Supabase Auth owns the one-time token and sends the branded Auth template.",
    audience: "auth_owned",
    templateId: "membership-invitation",
    transport: "supabase_auth",
    toggleable: false,
  },
  {
    eventType: "membership.invitation_reissued",
    label: "Invitation reissued",
    category: "Membership",
    description: "Fresh secure link for an existing invitation. Supabase Auth owns token creation and delivery.",
    audience: "auth_owned",
    templateId: "membership-invitation",
    transport: "supabase_auth",
    toggleable: false,
  },
  {
    eventType: "membership.invitation_accepted",
    label: "Invitation accepted",
    category: "Membership",
    description: "Confirmation that the invitee account was created and is pending administrator review.",
    audience: "affected_member",
    templateId: "invitation-accepted",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "membership.approved",
    label: "Membership approved",
    category: "Membership",
    description: "Private approval notice for the affected member only.",
    audience: "affected_member",
    templateId: "membership-approved",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "membership.rejected",
    label: "Membership rejected",
    category: "Membership",
    description: "Private decision notice for the affected applicant only.",
    audience: "affected_member",
    templateId: "membership-rejected",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "membership.revoked",
    label: "Membership revoked",
    category: "Membership",
    description: "Private access-change notice for the affected member only.",
    audience: "affected_member",
    templateId: "membership-status-changed",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "admin.invitation_delivery_failed",
    label: "Invitation delivery failure alert",
    category: "Administration",
    description: "Internal alert sent only to configured administrator addresses.",
    audience: "configured_administrators",
    templateId: "admin-invitation-delivery-failure",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "event.published",
    label: "Event published",
    category: "Content",
    description: "New published event or draft promoted to published.",
    audience: "active_members",
    templateId: "event-published",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "event.updated",
    label: "Event updated",
    category: "Content",
    description: "Material change to an already-published event.",
    audience: "active_members",
    templateId: "event-updated",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "event.cancelled",
    label: "Event cancelled",
    category: "Content",
    description: "Published event archived or deleted.",
    audience: "active_members",
    templateId: "event-cancelled",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "project.published",
    label: "Project published",
    category: "Content",
    description: "New published project or draft promoted to published.",
    audience: "active_members",
    templateId: "project-published",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "project.updated",
    label: "Project updated",
    category: "Content",
    description: "Material change to an already-published project.",
    audience: "active_members",
    templateId: "project-updated",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "news.published",
    label: "News published",
    category: "Content",
    description: "New published article or draft promoted to published.",
    audience: "active_members",
    templateId: "news-published",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "news.updated",
    label: "News updated",
    category: "Content",
    description: "Material change to an already-published article.",
    audience: "active_members",
    templateId: "news-updated",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "announcement.published",
    label: "Announcement published",
    category: "Content",
    description: "New published announcement or draft promoted to published.",
    audience: "active_members",
    templateId: "announcement-published",
    transport: "application",
    toggleable: true,
  },
  {
    eventType: "announcement.updated",
    label: "Announcement updated",
    category: "Content",
    description: "Material change to an already-published announcement.",
    audience: "active_members",
    templateId: "announcement-updated",
    transport: "application",
    toggleable: true,
  },
];

const policyByType = new Map(
  notificationEventPolicies.map((policy) => [policy.eventType, policy]),
);

export function getNotificationEventPolicy(
  eventType: string,
): NotificationEventPolicy | null {
  return policyByType.get(eventType as NotificationEventType) ?? null;
}

export function isNotificationEventType(
  value: unknown,
): value is NotificationEventType {
  return typeof value === "string" && policyByType.has(value as NotificationEventType);
}
