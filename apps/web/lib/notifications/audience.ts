import { getNotificationEventPolicy } from "./events";
import { isValidEmailAddress } from "../email/application-sender";

export type MemberCandidate = {
  id: string;
  email: string;
  display_name: string | null;
  role?: string | null;
  status?: string | null;
};

export type NotificationRecipient = {
  email: string;
  name: string | null;
  memberId: string | null;
};

export type AudienceContext = {
  activeMembers: MemberCandidate[];
  affectedMember: MemberCandidate | null;
  invitationEmail: string | null;
  adminAddresses: string[];
  suppressedEmails: Iterable<string>;
};

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function isEligibleActiveMember(member: MemberCandidate) {
  return (
    member.status === "active" &&
    typeof member.email === "string" &&
    isValidEmailAddress(member.email)
  );
}

function uniqueValidRecipients(entries: NotificationRecipient[], suppressed: Set<string>) {
  const seen = new Set<string>();
  const result: NotificationRecipient[] = [];
  for (const entry of entries) {
    const email = normalizeEmail(entry.email);
    if (!isValidEmailAddress(email) || seen.has(email) || suppressed.has(email)) {
      continue;
    }
    seen.add(email);
    result.push({ ...entry, email });
  }
  return result;
}

/**
 * Central audience resolver.
 *
 * Club content goes to every active, approved member profile (member, admin,
 * and super_admin are all active members). Pending, rejected, and revoked
 * profiles are excluded. Individual membership messages go only to the
 * affected member. Administrator alerts use only server-configured addresses.
 */
export function resolveNotificationRecipients(
  eventType: string,
  payload: Record<string, unknown>,
  context: AudienceContext,
): NotificationRecipient[] {
  const policy = getNotificationEventPolicy(eventType);
  if (!policy || policy.transport !== "application") {
    return [];
  }

  const suppressed = new Set(
    Array.from(context.suppressedEmails, (email) => normalizeEmail(email)),
  );

  if (policy.audience === "active_members") {
    const entries = context.activeMembers
      .filter(isEligibleActiveMember)
      .map((member) => ({
        email: member.email,
        name: member.display_name,
        memberId: member.id,
      }));
    return uniqueValidRecipients(entries, suppressed);
  }

  if (policy.audience === "affected_member") {
    const member = context.affectedMember;
    if (!member || typeof member.email !== "string") {
      return [];
    }
    return uniqueValidRecipients(
      [
        {
          email: member.email,
          name: member.display_name,
          memberId: member.id,
        },
      ],
      suppressed,
    );
  }

  if (policy.audience === "configured_administrators") {
    const entries = context.adminAddresses.map((email) => ({
      email,
      name: "Administrator",
      memberId: null,
    }));
    return uniqueValidRecipients(entries, suppressed);
  }

  void payload;
  return [];
}
