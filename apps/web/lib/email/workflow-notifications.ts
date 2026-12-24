import "server-only";

import type { EmailDeliveryOutcome } from "./application-sender";
import { asNotificationDb } from "@/lib/notifications/db";
import { processNotificationQueue } from "@/lib/notifications/queue";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type NotifyResult = {
  ok: boolean;
  error: string | null;
  skipped?: boolean;
  outcome?: EmailDeliveryOutcome | string;
};

async function runQueuedNotifications(): Promise<NotifyResult> {
  try {
    const summary = await processNotificationQueue({
      limitEvents: 5,
      limitDeliveries: 20,
    });
    if (!summary.ok) {
      return {
        ok: false,
        error: "The notification could not be prepared.",
        outcome: summary.code,
      };
    }
    return {
      ok: true,
      error: null,
      skipped: (summary.skippedDeliveries ?? 0) > 0,
      outcome: summary.skippedDeliveries ? "disabled" : "sent",
    };
  } catch {
    // Defensive: a malformed configuration or queue error must not escape into
    // an action whose database change already committed.
    return { ok: false, error: "The notification could not be prepared." };
  }
}

/**
 * Membership decisions and invitation acceptance are committed through
 * database RPCs. Triggers create the durable outbox event in the same
 * transaction, so these helpers only wake the shared worker after commit.
 */
export async function notifyInvitationAccepted(_input: {
  email: string;
  displayName: string;
  dedupeContext?: string;
}): Promise<NotifyResult> {
  void _input;
  return runQueuedNotifications();
}

export async function notifyMembershipDecision(_input: {
  email: string;
  displayName: string;
  decision: "approved" | "rejected" | "revoked";
  dedupeContext?: string;
}): Promise<NotifyResult> {
  void _input;
  return runQueuedNotifications();
}

/**
 * Invitation failure alerts are internal administrative notifications. The
 * recipient list is resolved centrally from EMAIL_ADMIN_NOTIFICATION_ADDRESSES;
 * this helper only creates the durable event and wakes the worker.
 */
export async function notifyInvitationDeliveryFailure(input: {
  adminEmail: string;
  recipientEmail: string;
  invitationId: string;
  errorSummary: string;
}): Promise<NotifyResult> {
  try {
    const admin = createSupabaseAdminClient();
    const db = asNotificationDb(admin);
    const { error } = await db.from("email_notification_events").insert({
      event_type: "admin.invitation_delivery_failed",
      entity_type: "admin",
      entity_id: null,
      idempotency_key: `admin.invitation_delivery_failed:${input.invitationId}`,
      payload: {
        recipient_email: input.recipientEmail,
        invitation_id: input.invitationId,
        error_summary: input.errorSummary,
      },
      status: "queued",
    });
    if (error) {
      return { ok: false, error: "The notification could not be prepared." };
    }
    return runQueuedNotifications();
  } catch {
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
