import "server-only";

import { getEmailSiteOrigin } from "@/lib/email/brand";
import { sendApplicationEmail } from "@/lib/email/send";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  resolveNotificationRecipients,
  type AudienceContext,
  type MemberCandidate,
  type NotificationRecipient,
} from "./audience";
import {
  asNotificationDb,
  isMissingNotificationSchema,
  type DbError,
  type NotificationDb,
} from "./db";
import { getNotificationEventPolicy } from "./events";
import {
  formatNotificationDateTime,
  renderNotificationTemplate,
} from "./render";
import {
  classifyDeliveryAttempt,
  nextRetryAt,
  shouldMoveToDead,
} from "./retry";
import {
  isEventTypeEnabled,
  isGlobalDeliveryEnabled,
  loadNotificationSettings,
  type NotificationSettings,
} from "./settings";

export type NotificationQueueSummary = {
  ok: boolean;
  processedEvents: number;
  processedDeliveries: number;
  skippedDeliveries: number;
  code?: string;
};

type EventRow = {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  idempotency_key: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
};

type DeliveryRow = {
  id: string;
  event_id: string;
  recipient_email: string;
  recipient_name: string | null;
  template_id: string;
  variables: Record<string, unknown>;
  idempotency_key: string;
  attempts: number;
  max_attempts: number;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function safeErrorCode(error: DbError, fallback: string) {
  if (error && typeof error.code === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(error.code)) {
    return `${fallback}:${error.code}`;
  }
  return fallback;
}

function readText(payload: Record<string, unknown>, key: string) {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

function adminAddressesFromEnv(env: NodeJS.ProcessEnv) {
  return (env.EMAIL_ADMIN_NOTIFICATION_ADDRESSES ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function contentUrlFor(
  eventType: string,
  entityType: string,
  payload: Record<string, unknown>,
  siteOrigin: string,
) {
  const site = siteOrigin.replace(/\/$/, "");
  const rawSlug = readText(payload, "slug").trim().toLowerCase();
  const slug = SLUG_PATTERN.test(rawSlug) ? rawSlug : "";
  if (entityType === "event") {
    return eventType === "event.cancelled" || !slug
      ? `${site}/events`
      : `${site}/events/${slug}`;
  }
  if (entityType === "project") {
    return slug ? `${site}/projects/${slug}` : `${site}/projects`;
  }
  if (entityType === "news") {
    return slug ? `${site}/news/${slug}` : `${site}/news`;
  }
  return `${site}/announcements`;
}

function templateVariablesForEvent(input: {
  eventType: string;
  entityType: string;
  payload: Record<string, unknown>;
  recipient: NotificationRecipient;
  siteOrigin: string;
}) {
  const { eventType, entityType, payload, recipient, siteOrigin } = input;
  const recipientName = recipient.name?.trim() || "Member";
  const site = siteOrigin.replace(/\/$/, "");

  switch (eventType) {
    case "membership.invitation_accepted":
      return {
        recipientName,
        statusUrl: `${site}/pending-approval`,
      };
    case "membership.approved":
      return {
        recipientName,
        signInUrl: `${site}/login`,
      };
    case "membership.rejected":
      return {
        recipientName,
        contactUrl: `${site}/contact`,
      };
    case "membership.revoked":
      return {
        recipientName,
        status: "Revoked",
        message:
          "Your membership access has been changed by a club administrator. If you need clarification, please contact the club.",
        contactUrl: `${site}/contact`,
      };
    case "admin.invitation_delivery_failed":
      return {
        recipientName,
        recipientEmail: readText(payload, "recipient_email"),
        invitationId: readText(payload, "invitation_id"),
        adminUrl: `${site}/admin/members`,
        errorSummary:
          readText(payload, "error_summary") ||
          "An invitation email could not be delivered. Review the invitation before retrying.",
      };
    default:
      break;
  }

  const contentUrl = contentUrlFor(eventType, entityType, payload, siteOrigin);
  const title = readText(payload, "title");
  const summary = readText(payload, "summary");
  const body = readText(payload, "body");
  const startsAt = formatNotificationDateTime(readText(payload, "starts_at"));
  const endsAt = formatNotificationDateTime(readText(payload, "ends_at"));
  const location = readText(payload, "location");
  const category = readText(payload, "category");

  return {
    recipientName,
    title,
    summary,
    body,
    startsAt: startsAt || "Schedule to be confirmed",
    endsAt: endsAt || undefined,
    location: location || undefined,
    category: category || undefined,
    contentUrl,
  };
}

async function fetchSuppressions(db: NotificationDb) {
  const { data, error } = await db.from("email_suppressions").select("email");
  if (error) return { emails: [] as string[], error };
  const rows = Array.isArray(data) ? data : [];
  return {
    emails: rows
      .map((row) => (row && typeof row === "object" ? (row as { email?: unknown }).email : null))
      .filter((email): email is string => typeof email === "string"),
    error: null,
  };
}

async function resolveEventRecipients(input: {
  db: NotificationDb;
  event: EventRow;
  env: NodeJS.ProcessEnv;
  suppressedEmails: string[];
}): Promise<NotificationRecipient[]> {
  const { db, event, env, suppressedEmails } = input;
  const policy = getNotificationEventPolicy(event.event_type);
  if (!policy) return [];

  let activeMembers: MemberCandidate[] = [];
  let affectedMember: MemberCandidate | null = null;
  let invitationEmail: string | null = null;

  if (policy.audience === "active_members") {
    const { data, error } = await db
      .from("member_profiles")
      .select("id,email,display_name,role,status")
      .eq("status", "active");
    if (error) throw new Error(safeErrorCode(error, "member_lookup_failed"));
    activeMembers = (Array.isArray(data) ? data : []) as MemberCandidate[];
  }

  if (policy.audience === "affected_member") {
    const memberId =
      typeof event.payload.member_id === "string" ? event.payload.member_id : "";
    if (!UUID_PATTERN.test(memberId)) return [];
    const { data, error } = await db
      .from("member_profiles")
      .select("id,email,display_name,role,status")
      .eq("id", memberId)
      .maybeSingle();
    if (error) throw new Error(safeErrorCode(error, "member_lookup_failed"));
    affectedMember = (data as MemberCandidate | null) ?? null;
  }

  if (policy.audience === "configured_administrators") {
    invitationEmail = readText(event.payload, "recipient_email") || null;
  }

  const context: AudienceContext = {
    activeMembers,
    affectedMember,
    invitationEmail,
    adminAddresses: adminAddressesFromEnv(env),
    suppressedEmails,
  };
  return resolveNotificationRecipients(event.event_type, event.payload, context);
}

async function markEvent(
  db: NotificationDb,
  event: EventRow,
  status: "dispatched" | "skipped" | "dead" | "failed",
  errorCode: string | null,
  retryable = false,
) {
  const update: Record<string, unknown> = {
    status,
    last_error_code: errorCode,
    locked_at: null,
    locked_by: null,
    processed_at: status === "dispatched" || status === "skipped" || status === "dead" ? new Date().toISOString() : null,
  };
  if (status === "failed" && retryable) {
    update.next_attempt_at = nextRetryAt(event.attempts);
  }
  await db.from("email_notification_events").update(update).eq("id", event.id);
}

async function processEvent(
  db: NotificationDb,
  event: EventRow,
  settings: NotificationSettings,
  env: NodeJS.ProcessEnv,
  suppressedEmails: string[],
) {
  if (!isEventTypeEnabled(settings, event.event_type)) {
    await markEvent(db, event, "skipped", "event_disabled");
    return;
  }

  const policy = getNotificationEventPolicy(event.event_type);
  if (!policy || policy.transport !== "application") {
    await markEvent(db, event, "skipped", "transport_not_applicable");
    return;
  }

  const siteOrigin = getEmailSiteOrigin();
  let recipients: NotificationRecipient[];
  try {
    recipients = await resolveEventRecipients({
      db,
      event,
      env,
      suppressedEmails,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "audience_resolution_failed";
    const dead = shouldMoveToDead(event.attempts, event.max_attempts);
    await markEvent(db, event, dead ? "dead" : "failed", code, !dead);
    return;
  }

  if (recipients.length === 0) {
    await markEvent(db, event, "skipped", "empty_audience");
    return;
  }

  const nowIso = new Date().toISOString();
  const rows = recipients.map((recipient) => {
    const variables = templateVariablesForEvent({
      eventType: event.event_type,
      entityType: event.entity_type,
      payload: event.payload,
      recipient,
      siteOrigin,
    });
    try {
      renderNotificationTemplate(policy.templateId, variables);
    } catch (error) {
      throw new Error(
        error && typeof error === "object" && "code" in error
          ? `render:${String((error as { code?: unknown }).code ?? "failed")}`
          : "render:failed",
      );
    }
    return {
      event_id: event.id,
      recipient_email: recipient.email,
      recipient_name: recipient.name,
      template_id: policy.templateId,
      variables,
      idempotency_key: `${event.idempotency_key}:${recipient.email}`,
      status: "queued",
      next_attempt_at: nowIso,
    };
  });

  const { error: insertError } = await db
    .from("email_notification_deliveries")
    .upsert(rows, { onConflict: "idempotency_key", ignoreDuplicates: true });
  if (insertError) {
    const dead = shouldMoveToDead(event.attempts, event.max_attempts);
    await markEvent(
      db,
      event,
      dead ? "dead" : "failed",
      safeErrorCode(insertError, "delivery_enqueue_failed"),
      !dead,
    );
    return;
  }

  await markEvent(db, event, "dispatched", null);
}

async function updateDelivery(
  db: NotificationDb,
  delivery: DeliveryRow,
  update: Record<string, unknown>,
) {
  await db
    .from("email_notification_deliveries")
    .update({ ...update, locked_at: null, locked_by: null })
    .eq("id", delivery.id);
}

async function processDelivery(input: {
  db: NotificationDb;
  delivery: DeliveryRow;
  settings: NotificationSettings;
  env: NodeJS.ProcessEnv;
}): Promise<"sent" | "skipped" | "failed"> {
  const { db, delivery, settings, env } = input;

  if (!isGlobalDeliveryEnabled(env, settings)) {
    await updateDelivery(db, delivery, {
      status: "skipped",
      last_error_code: "delivery_disabled",
    });
    return "skipped";
  }

  const suppression = await db
    .from("email_suppressions")
    .select("email")
    .eq("email", delivery.recipient_email)
    .maybeSingle();
  if (suppression.error) {
    const dead = shouldMoveToDead(delivery.attempts, delivery.max_attempts);
    await updateDelivery(db, delivery, {
      status: dead ? "dead" : "failed",
      last_error_code: safeErrorCode(suppression.error, "suppression_lookup_failed"),
      next_attempt_at: dead ? new Date().toISOString() : nextRetryAt(delivery.attempts),
    });
    return "failed";
  }
  if (suppression.data) {
    await updateDelivery(db, delivery, {
      status: "suppressed",
      last_error_code: "recipient_suppressed",
    });
    return "skipped";
  }

  let rendered;
  try {
    rendered = renderNotificationTemplate(delivery.template_id, delivery.variables);
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? `render:${String((error as { code?: unknown }).code ?? "failed")}`
        : "render:failed";
    await updateDelivery(db, delivery, {
      status: "dead",
      last_error_code: code,
    });
    return "failed";
  }

  const result = await sendApplicationEmail({
    ...rendered,
    to: delivery.recipient_email,
    templateId: delivery.template_id,
    dedupeKey: delivery.idempotency_key,
  });
  const classified = classifyDeliveryAttempt(result);
  const nowIso = new Date().toISOString();

  if (classified.status === "sent") {
    await updateDelivery(db, delivery, {
      status: "sent",
      provider_name: "resend",
      provider_message_id: classified.providerMessageId,
      sent_at: nowIso,
      last_error_code: null,
    });
    return "sent";
  }

  if (classified.status === "skipped") {
    await updateDelivery(db, delivery, {
      status: "skipped",
      last_error_code: classified.errorCode,
    });
    return "skipped";
  }

  const dead =
    classified.status === "dead" ||
    shouldMoveToDead(delivery.attempts, delivery.max_attempts);
  await updateDelivery(db, delivery, {
    status: dead ? "dead" : "failed",
    last_error_code: classified.errorCode,
    next_attempt_at: dead ? nowIso : nextRetryAt(delivery.attempts),
  });
  return "failed";
}

export async function processNotificationQueue(options: {
  limitEvents?: number;
  limitDeliveries?: number;
  workerId?: string;
  env?: NodeJS.ProcessEnv;
} = {}): Promise<NotificationQueueSummary> {
  const env = options.env ?? process.env;
  const limitEvents = Math.max(1, Math.min(Math.trunc(options.limitEvents ?? 20), 100));
  const limitDeliveries = Math.max(1, Math.min(Math.trunc(options.limitDeliveries ?? 40), 100));
  const workerId = (options.workerId ?? `worker-${crypto.randomUUID()}`).slice(0, 80);

  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: false,
      processedEvents: 0,
      processedDeliveries: 0,
      skippedDeliveries: 0,
      code: "admin_configuration_missing",
    };
  }

  let db: NotificationDb;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
  } catch {
    return {
      ok: false,
      processedEvents: 0,
      processedDeliveries: 0,
      skippedDeliveries: 0,
      code: "admin_configuration_invalid",
    };
  }

  const settings = await loadNotificationSettings(db);
  if (!settings.available) {
    return {
      ok: false,
      processedEvents: 0,
      processedDeliveries: 0,
      skippedDeliveries: 0,
      code: "migration_required",
    };
  }

  const suppressionResult = await fetchSuppressions(db);
  if (suppressionResult.error && !isMissingNotificationSchema(suppressionResult.error)) {
    return {
      ok: false,
      processedEvents: 0,
      processedDeliveries: 0,
      skippedDeliveries: 0,
      code: safeErrorCode(suppressionResult.error, "suppression_lookup_failed"),
    };
  }

  let processedEvents = 0;
  let processedDeliveries = 0;
  let skippedDeliveries = 0;

  const claimedEvents = await db.rpc("claim_email_notification_events", {
    p_limit: limitEvents,
    p_worker_id: workerId,
  });
  if (claimedEvents.error) {
    return {
      ok: false,
      processedEvents,
      processedDeliveries,
      skippedDeliveries,
      code: isMissingNotificationSchema(claimedEvents.error)
        ? "migration_required"
        : safeErrorCode(claimedEvents.error, "event_claim_failed"),
    };
  }

  const events = (Array.isArray(claimedEvents.data) ? claimedEvents.data : []) as EventRow[];
  for (const event of events) {
    try {
      await processEvent(db, event, settings, env, suppressionResult.emails);
    } catch (error) {
      const code =
        error instanceof Error && /^[a-z_]+:[a-z0-9_:-]+$/i.test(error.message)
          ? error.message
          : "event_processing_failed";
      const dead = shouldMoveToDead(event.attempts, event.max_attempts);
      await markEvent(db, event, dead ? "dead" : "failed", code, !dead);
    }
    processedEvents += 1;
  }

  const claimedDeliveries = await db.rpc("claim_email_notification_deliveries", {
    p_limit: limitDeliveries,
    p_worker_id: workerId,
  });
  if (claimedDeliveries.error) {
    return {
      ok: false,
      processedEvents,
      processedDeliveries,
      skippedDeliveries,
      code: isMissingNotificationSchema(claimedDeliveries.error)
        ? "migration_required"
        : safeErrorCode(claimedDeliveries.error, "delivery_claim_failed"),
    };
  }

  const deliveries = (Array.isArray(claimedDeliveries.data)
    ? claimedDeliveries.data
    : []) as DeliveryRow[];
  for (const delivery of deliveries) {
    try {
      const outcome = await processDelivery({ db, delivery, settings, env });
      if (outcome === "skipped") skippedDeliveries += 1;
    } catch {
      const dead = shouldMoveToDead(delivery.attempts, delivery.max_attempts);
      await updateDelivery(db, delivery, {
        status: dead ? "dead" : "failed",
        last_error_code: "delivery_processing_failed",
        next_attempt_at: dead ? new Date().toISOString() : nextRetryAt(delivery.attempts),
      });
    }
    processedDeliveries += 1;
  }

  return { ok: true, processedEvents, processedDeliveries, skippedDeliveries };
}
