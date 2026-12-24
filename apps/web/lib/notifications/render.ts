import type { RenderedEmail } from "../email/render";
import {
  adminInvitationDeliveryFailureTemplate,
  announcementPublishedTemplate,
  announcementUpdatedTemplate,
  eventCancelledTemplate,
  eventPublishedTemplate,
  eventUpdatedTemplate,
  invitationAcceptedTemplate,
  membershipApprovedTemplate,
  membershipInvitationTemplate,
  membershipRejectedTemplate,
  membershipStatusChangedTemplate,
  newsPublishedTemplate,
  newsUpdatedTemplate,
  projectPublishedTemplate,
  projectUpdatedTemplate,
} from "../email/templates";

export class NotificationRenderError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "NotificationRenderError";
    this.code = code;
  }
}

type Variables = Record<string, unknown>;

function readString(vars: Variables, key: string): string {
  const value = vars[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new NotificationRenderError("missing_variable", `Missing template variable: ${key}`);
  }
  return value.trim();
}

function readOptionalString(vars: Variables, key: string): string | undefined {
  const value = vars[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new NotificationRenderError("invalid_variable", `Invalid template variable: ${key}`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readOptionalNumber(vars: Variables, key: string): number | undefined {
  const value = vars[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new NotificationRenderError("invalid_variable", `Invalid numeric variable: ${key}`);
  }
  return value;
}

function readSafeUrl(vars: Variables, key: string): string {
  const raw = readString(vars, key);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new NotificationRenderError("invalid_url", `Invalid URL in template variable: ${key}`);
  }
  if (
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.username ||
    url.password
  ) {
    throw new NotificationRenderError("invalid_url", `Unsafe URL in template variable: ${key}`);
  }
  return url.toString();
}

export function formatNotificationDateTime(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.trim();
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

/**
 * Shared delivery renderer. Preview and real delivery use the same branded
 * template functions; all values are validated and escaped by the renderer.
 */
export function renderNotificationTemplate(
  templateId: string,
  vars: Variables,
): RenderedEmail {
  switch (templateId) {
    case "membership-invitation":
      return membershipInvitationTemplate({
        recipientEmail: readString(vars, "recipientEmail"),
        acceptUrl: readSafeUrl(vars, "acceptUrl"),
        expiresInDays: readOptionalNumber(vars, "expiresInDays"),
        invitedBy: readOptionalString(vars, "invitedBy"),
      });
    case "invitation-accepted":
      return invitationAcceptedTemplate({
        recipientName: readString(vars, "recipientName"),
        statusUrl: readSafeUrl(vars, "statusUrl"),
      });
    case "membership-approved":
      return membershipApprovedTemplate({
        recipientName: readString(vars, "recipientName"),
        signInUrl: readSafeUrl(vars, "signInUrl"),
      });
    case "membership-rejected":
      return membershipRejectedTemplate({
        recipientName: readString(vars, "recipientName"),
        contactUrl: readSafeUrl(vars, "contactUrl"),
      });
    case "membership-status-changed":
      return membershipStatusChangedTemplate({
        recipientName: readString(vars, "recipientName"),
        status: readString(vars, "status"),
        message: readString(vars, "message"),
        contactUrl: readSafeUrl(vars, "contactUrl"),
      });
    case "admin-invitation-delivery-failure":
      return adminInvitationDeliveryFailureTemplate({
        recipientEmail: readString(vars, "recipientEmail"),
        invitationId: readString(vars, "invitationId"),
        adminUrl: readSafeUrl(vars, "adminUrl"),
        errorSummary: readString(vars, "errorSummary"),
      });
    case "event-published":
      return eventPublishedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        startsAt: readString(vars, "startsAt"),
        endsAt: readOptionalString(vars, "endsAt"),
        location: readOptionalString(vars, "location"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "event-updated":
      return eventUpdatedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        startsAt: readString(vars, "startsAt"),
        endsAt: readOptionalString(vars, "endsAt"),
        location: readOptionalString(vars, "location"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "event-cancelled":
      return eventCancelledTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        startsAt: readOptionalString(vars, "startsAt"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "project-published":
      return projectPublishedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        summary: readString(vars, "summary"),
        location: readOptionalString(vars, "location"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "project-updated":
      return projectUpdatedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        summary: readString(vars, "summary"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "news-published":
      return newsPublishedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        summary: readString(vars, "summary"),
        category: readOptionalString(vars, "category"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "news-updated":
      return newsUpdatedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        summary: readString(vars, "summary"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "announcement-published":
      return announcementPublishedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        body: readString(vars, "body"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    case "announcement-updated":
      return announcementUpdatedTemplate({
        recipientName: readString(vars, "recipientName"),
        title: readString(vars, "title"),
        body: readString(vars, "body"),
        contentUrl: readSafeUrl(vars, "contentUrl"),
      });
    default:
      throw new NotificationRenderError("template_missing", "The email template does not exist.");
  }
}

export const renderableTemplateIds = [
  "membership-invitation",
  "invitation-accepted",
  "membership-approved",
  "membership-rejected",
  "membership-status-changed",
  "admin-invitation-delivery-failure",
  "event-published",
  "event-updated",
  "event-cancelled",
  "project-published",
  "project-updated",
  "news-published",
  "news-updated",
  "announcement-published",
  "announcement-updated",
] as const;

export function sampleVariablesForTemplate(
  templateId: string,
  siteOrigin: string,
  recipientName = "Asha Shrestha",
): Record<string, unknown> {
  const site = siteOrigin.replace(/\/$/, "");
  switch (templateId) {
    case "membership-invitation":
      return {
        recipientEmail: "member@example.org",
        acceptUrl: `${site}/auth/callback?invitation=example-token`,
        expiresInDays: 7,
      };
    case "invitation-accepted":
      return { recipientName, statusUrl: `${site}/pending-approval` };
    case "membership-approved":
      return { recipientName, signInUrl: `${site}/login` };
    case "membership-rejected":
      return { recipientName, contactUrl: `${site}/contact` };
    case "membership-status-changed":
      return {
        recipientName,
        status: "Revoked",
        message: "Your membership access has been changed by a club administrator. If you need clarification, please contact the club.",
        contactUrl: `${site}/contact`,
      };
    case "admin-invitation-delivery-failure":
      return {
        recipientEmail: "invitee@example.org",
        invitationId: "test-invitation",
        adminUrl: `${site}/admin/members`,
        errorSummary: "Controlled test notification. No real invitation failed.",
      };
    case "event-published":
      return {
        recipientName,
        title: "Community health camp",
        startsAt: "Saturday, 10 January 2027, 9:00 AM NPT",
        location: "Kathmandu",
        contentUrl: `${site}/events/community-health-camp`,
      };
    case "event-updated":
      return {
        recipientName,
        title: "Community health camp",
        startsAt: "Saturday, 10 January 2027, 10:00 AM NPT",
        location: "Kathmandu",
        contentUrl: `${site}/events/community-health-camp`,
      };
    case "event-cancelled":
      return {
        recipientName,
        title: "Community health camp",
        startsAt: "Saturday, 10 January 2027, 10:00 AM NPT",
        contentUrl: `${site}/events`,
      };
    case "project-published":
      return {
        recipientName,
        title: "Clean water initiative",
        summary: "A community water access project in Kathmandu.",
        location: "Kathmandu",
        contentUrl: `${site}/projects/clean-water-initiative`,
      };
    case "project-updated":
      return {
        recipientName,
        title: "Clean water initiative",
        summary: "Updated project milestones and location details.",
        contentUrl: `${site}/projects/clean-water-initiative`,
      };
    case "news-published":
      return {
        recipientName,
        title: "Club service update",
        summary: "A summary of recent club service activity.",
        category: "Club News",
        contentUrl: `${site}/news/club-service-update`,
      };
    case "news-updated":
      return {
        recipientName,
        title: "Club service update",
        summary: "Updated details about recent club activity.",
        contentUrl: `${site}/news/club-service-update`,
      };
    case "announcement-published":
      return {
        recipientName,
        title: "Weekly meeting reminder",
        body: "The weekly club meeting starts at 6:30 PM.",
        contentUrl: `${site}/announcements`,
      };
    case "announcement-updated":
      return {
        recipientName,
        title: "Weekly meeting reminder",
        body: "The updated meeting time is 7:00 PM.",
        contentUrl: `${site}/announcements`,
      };
    default:
      throw new NotificationRenderError("template_missing", "The email template does not exist.");
  }
}
