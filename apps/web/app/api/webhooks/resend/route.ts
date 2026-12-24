import { isValidEmailAddress } from "@/lib/email/application-sender";
import {
  parseResendWebhookEvent,
  verifyResendWebhookSignature,
} from "@/lib/email/webhook";
import { asNotificationDb } from "@/lib/notifications/db";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type DeliveryLookup = {
  id: string;
  recipient_email: string;
  status: string;
};

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return Response.json(
      { ok: false, error: "webhook_not_configured" },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const verification = verifyResendWebhookSignature({
    rawBody,
    secret,
    headers: {
      id: request.headers.get("svix-id"),
      timestamp: request.headers.get("svix-timestamp"),
      signature: request.headers.get("svix-signature"),
    },
  });
  if (!verification.ok) {
    return Response.json(
      { ok: false, error: "invalid_signature" },
      { status: 401 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const event = parseResendWebhookEvent(payload);
  if (!event) {
    return Response.json({ ok: false, error: "invalid_event" }, { status: 400 });
  }

  let db;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
  } catch {
    return Response.json(
      { ok: false, error: "notification_storage_unavailable" },
      { status: 503 },
    );
  }

  const lookup = await db
    .from("email_notification_deliveries")
    .select("id,recipient_email,status")
    .eq("provider_message_id", event.providerMessageId)
    .maybeSingle();

  if (lookup.error) {
    return Response.json(
      { ok: false, error: "delivery_lookup_failed" },
      { status: 503 },
    );
  }
  const delivery = (lookup.data as DeliveryLookup | null) ?? null;
  if (!delivery) {
    return Response.json({ ok: true, received: true, ignored: "unknown_message" });
  }

  const nowIso = new Date().toISOString();
  let update: Record<string, unknown> | null = null;

  switch (event.type) {
    case "email.sent":
      if (!["delivered", "bounced", "complained"].includes(delivery.status)) {
        update = { status: "sent", sent_at: nowIso, last_error_code: null };
      }
      break;
    case "email.delivered":
      update = { status: "delivered", delivered_at: nowIso, last_error_code: null };
      break;
    case "email.bounced":
      update = {
        status: "bounced",
        bounced_at: nowIso,
        last_error_code: "provider_bounced",
      };
      break;
    case "email.complained":
      update = {
        status: "complained",
        complained_at: nowIso,
        last_error_code: "provider_complained",
      };
      break;
    case "email.failed":
      update = { status: "failed", last_error_code: "provider_webhook_failed" };
      break;
    default:
      return Response.json({ ok: true, received: true, ignored: "event_type" });
  }

  if (!update) {
    return Response.json({ ok: true, received: true, ignored: "terminal_state" });
  }

  const updated = await db
    .from("email_notification_deliveries")
    .update(update)
    .eq("id", delivery.id)
    .select("id")
    .maybeSingle();
  if (updated.error || !updated.data) {
    return Response.json(
      { ok: false, error: "delivery_update_failed" },
      { status: 503 },
    );
  }

  if (event.type === "email.bounced" || event.type === "email.complained") {
    const recipient = (event.recipientEmail ?? delivery.recipient_email).trim().toLowerCase();
    if (isValidEmailAddress(recipient)) {
      await db.from("email_suppressions").upsert(
        {
          email: recipient,
          reason: event.type === "email.bounced" ? "bounce" : "complaint",
          provider_message_id: event.providerMessageId,
        },
        { onConflict: "email", ignoreDuplicates: true },
      );
    }
  }

  return Response.json({ ok: true, received: true });
}
