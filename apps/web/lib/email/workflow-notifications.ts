import "server-only";

import { getSiteOrigin } from "@/lib/invitation-token";
import type { EmailDeliveryOutcome } from "./application-sender";
import { sendApplicationEmail } from "./send";
import {
  adminInvitationDeliveryFailureTemplate,
  invitationAcceptedTemplate,
  membershipApprovedTemplate,
  membershipRejectedTemplate,
  membershipStatusChangedTemplate,
} from "./templates";

type NotifyResult = {
  ok: boolean;
  error: string | null;
  skipped?: boolean;
  outcome?: EmailDeliveryOutcome;
};
type MessageInput = Parameters<typeof sendApplicationEmail>[0];

/**
 * Notification helpers never throw. Membership decisions and invitation
 * acceptance are persisted before these helpers are called; a failure here is
 * logged by the sender and surfaced as a safe result, never rolled back.
 */
export async function notifyInvitationAccepted(input: {
  email: string;
  displayName: string;
  dedupeContext?: string;
}): Promise<NotifyResult> {
  return notify(() => {
    const site = getSiteOrigin();
    const rendered = invitationAcceptedTemplate({
      recipientName: input.displayName,
      statusUrl: `${site}/pending-approval`,
    });
    return {
      ...rendered,
      to: input.email,
      templateId: "invitation-accepted",
      dedupeKey: `invitation-accepted:${input.dedupeContext ?? input.email.toLowerCase()}`,
    };
  });
}

export async function notifyMembershipDecision(input: {
  email: string;
  displayName: string;
  decision: "approved" | "rejected" | "revoked";
  dedupeContext?: string;
}): Promise<NotifyResult> {
  return notify(() => {
    const site = getSiteOrigin();
    const templateId =
      input.decision === "approved"
        ? "membership-approved"
        : input.decision === "rejected"
          ? "membership-rejected"
          : "membership-status-changed";
    const rendered =
      input.decision === "approved"
        ? membershipApprovedTemplate({
            recipientName: input.displayName,
            signInUrl: `${site}/login`,
          })
        : input.decision === "rejected"
          ? membershipRejectedTemplate({
              recipientName: input.displayName,
              contactUrl: `${site}/contact`,
            })
          : membershipStatusChangedTemplate({
              recipientName: input.displayName,
              status: "Revoked",
              message:
                "Your membership access has been changed by a club administrator. If you need clarification, please contact the club.",
              contactUrl: `${site}/contact`,
            });

    return {
      ...rendered,
      to: input.email,
      templateId,
      dedupeKey: `membership-decision:${input.decision}:${input.dedupeContext ?? input.email.toLowerCase()}`,
    };
  });
}

export async function notifyInvitationDeliveryFailure(input: {
  adminEmail: string;
  recipientEmail: string;
  invitationId: string;
  errorSummary: string;
}): Promise<NotifyResult> {
  return notify(() => {
    const site = getSiteOrigin();
    const rendered = adminInvitationDeliveryFailureTemplate({
      recipientEmail: input.recipientEmail,
      invitationId: input.invitationId,
      adminUrl: `${site}/admin/members`,
      errorSummary: input.errorSummary,
    });
    return {
      ...rendered,
      to: input.adminEmail,
      templateId: "admin-invitation-delivery-failure",
      dedupeKey: `invitation-failure:${input.invitationId}`,
    };
  });
}

async function notify(buildMessage: () => MessageInput): Promise<NotifyResult> {
  try {
    const result = await sendApplicationEmail(buildMessage());
    if (!result.ok) {
      return { ok: false, error: result.error, outcome: result.outcome };
    }
    return {
      ok: true,
      error: null,
      skipped: result.outcome === "disabled",
      outcome: result.outcome,
    };
  } catch {
    // Defensive: malformed site configuration or a rendering error must not
    // escape into an action that has already committed its database change.
    return { ok: false, error: "The notification could not be prepared." };
  }
}

/**
 * Administrator alert recipients come only from server configuration.
 *
 * Returning an empty list until delivery is explicitly opted in prevents a
 * local or Vercel Preview environment (which also runs in production mode) from
 * accidentally alerting real club members. No real member address is ever
 * inferred or hardcoded here.
 */
export function getAdminNotificationRecipients() {
  if (process.env.EMAIL_DELIVERY_ENABLED !== "true") {
    return [];
  }
  return (process.env.EMAIL_ADMIN_NOTIFICATION_ADDRESSES ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(entry));
}
