"use server";

import { uuidSchema } from "@rotary/shared";
import { revalidatePath } from "next/cache";
import { getEmailSiteOrigin } from "@/lib/email/brand";
import { isValidEmailAddress } from "@/lib/email/application-sender";
import { sendApplicationEmail } from "@/lib/email/send";
import { getMembershipAccess } from "@/lib/membership";
import { asNotificationDb } from "@/lib/notifications/db";
import { notificationEventPolicies } from "@/lib/notifications/events";
import { processNotificationQueue } from "@/lib/notifications/queue";
import {
  renderNotificationTemplate,
  renderableTemplateIds,
  sampleVariablesForTemplate,
} from "@/lib/notifications/render";
import {
  isGlobalDeliveryEnabled,
  loadNotificationSettings,
} from "@/lib/notifications/settings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { FormActionState } from "./auth";

function maskEmail(value: string) {
  const [local, domain] = value.split("@");
  if (!local || !domain) return "configured recipient";
  return `${local.slice(0, 2)}***@${domain}`;
}

async function requireAdmin(requireSuperAdmin: boolean) {
  const access = await getMembershipAccess();
  const isAdmin =
    access.kind === "active" &&
    (access.profile.role === "admin" || access.profile.role === "super_admin");
  if (!isAdmin) {
    return { ok: false as const, error: "Administrator access is required." };
  }
  if (requireSuperAdmin && access.profile.role !== "super_admin") {
    return {
      ok: false as const,
      error: "Super Admin access is required for this setting.",
    };
  }
  return { ok: true as const, access };
}

export async function retryEmailDeliveryAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await requireAdmin(false);
  if (!auth.ok) return { error: auth.error };

  const deliveryId = uuidSchema.safeParse(formData.get("deliveryId"));
  if (!deliveryId.success) {
    return { error: "Choose a valid email delivery." };
  }

  let db;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
  } catch {
    return { error: "Email notification storage is not configured on the server." };
  }

  const { data, error } = await db
    .from("email_notification_deliveries")
    .update({
      status: "queued",
      attempts: 0,
      next_attempt_at: new Date().toISOString(),
      locked_at: null,
      locked_by: null,
      last_error_code: null,
    })
    .eq("id", deliveryId.data)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "The email delivery could not be queued for retry." };
  }

  const summary = await processNotificationQueue({
    limitEvents: 5,
    limitDeliveries: 10,
  });
  revalidatePath("/admin/email-notifications");

  if (!summary.ok) {
    return {
      message:
        "The delivery was returned to the queue, but the worker could not run. A scheduled retry can process it.",
    };
  }
  if (summary.skippedDeliveries > 0) {
    return {
      message: "The delivery is queued, but email delivery is disabled so it was not sent.",
    };
  }
  return { message: "The delivery was retried through the shared email worker." };
}

export async function updateNotificationSettingsAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await requireAdmin(true);
  if (!auth.ok) return { error: auth.error };

  const enabledEvents = new Set(
    formData.getAll("enabledEvents").map((entry) => String(entry)),
  );
  const eventOverrides: Record<string, boolean> = {};
  for (const policy of notificationEventPolicies) {
    if (!policy.toggleable) continue;
    eventOverrides[policy.eventType] = enabledEvents.has(policy.eventType);
  }

  let db;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
  } catch {
    return { error: "Email notification storage is not configured on the server." };
  }

  const { error } = await db
    .from("email_notification_settings")
    .upsert(
      {
        singleton: true,
        delivery_enabled: formData.get("deliveryEnabled") === "on",
        event_overrides: eventOverrides,
        updated_by: auth.access.user.id,
      },
      { onConflict: "singleton" },
    );

  if (error) {
    return { error: "Notification settings could not be saved." };
  }

  revalidatePath("/admin/email-notifications");
  return {
    message:
      process.env.EMAIL_DELIVERY_ENABLED === "true"
        ? "Notification settings saved."
        : "Settings saved. EMAIL_DELIVERY_ENABLED is not true in this environment, so no email will send.",
  };
}

export async function sendTestNotificationAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await requireAdmin(true);
  if (!auth.ok) return { error: auth.error };

  const templateId = String(formData.get("templateId") ?? "");
  if (!renderableTemplateIds.includes(templateId as (typeof renderableTemplateIds)[number])) {
    return { error: "Choose a supported test template." };
  }

  const recipient = process.env.EMAIL_TEST_RECIPIENT_ADDRESS?.trim();
  if (!recipient || !isValidEmailAddress(recipient)) {
    return {
      error:
        "No controlled test recipient is configured. Set EMAIL_TEST_RECIPIENT_ADDRESS on the server.",
    };
  }

  let db;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
  } catch {
    return { error: "Email notification storage is not configured on the server." };
  }

  const settings = await loadNotificationSettings(db);
  if (!settings.available) {
    return { error: "The email notification database migration has not been applied." };
  }
  if (!isGlobalDeliveryEnabled(process.env, settings)) {
    return {
      error:
        "Email delivery is disabled. Enable both EMAIL_DELIVERY_ENABLED and the database delivery switch before a test send.",
    };
  }

  let rendered;
  try {
    rendered = renderNotificationTemplate(
      templateId,
      sampleVariablesForTemplate(
        templateId,
        getEmailSiteOrigin(),
        "Rotary Administrator",
      ),
    );
  } catch {
    return { error: "The test template could not be rendered." };
  }

  const result = await sendApplicationEmail({
    ...rendered,
    to: recipient,
    templateId,
    dedupeKey: `test-send:${templateId}:${Date.now()}`,
  });

  if (!result.ok) {
    return { error: "The test email was not accepted by the provider. Review server logs." };
  }
  if (result.outcome === "disabled") {
    return { error: "Email delivery is disabled, so the test message was not sent." };
  }

  return {
    message: `Test email accepted by the provider for ${maskEmail(recipient)}. Provider acceptance is not proof of inbox delivery.`,
  };
}
