import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  NotificationSettingsForm,
  RetryDeliveryForm,
  TestSendForm,
} from "@/components/admin/email-notification-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireActiveAdmin } from "@/lib/admin-access";
import { inspectResendConfiguration } from "@/lib/email/providers/resend";
import { templateCatalog } from "@/lib/email/templates";
import { asNotificationDb, type NotificationDb } from "@/lib/notifications/db";
import { notificationEventPolicies } from "@/lib/notifications/events";
import {
  formatNotificationDateTime,
  renderableTemplateIds,
} from "@/lib/notifications/render";
import {
  isGlobalDeliveryEnabled,
  loadNotificationSettings,
  unavailableNotificationSettings,
  type NotificationSettings,
} from "@/lib/notifications/settings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Email notifications",
  robots: { index: false, follow: false },
};

export const instant = false;

type DeliveryRow = {
  id: string;
  event_id: string;
  recipient_email: string;
  recipient_name: string | null;
  template_id: string;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error_code: string | null;
  provider_name: string | null;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  bounced_at: string | null;
  complained_at: string | null;
};

type EventRow = {
  id: string;
  event_type: string;
  status: string;
  created_at: string;
};

function maskEmail(value: string) {
  const [local, domain] = value.split("@");
  if (!local || !domain) return "hidden";
  return `${local.slice(0, 2)}***@${domain}`;
}

function statusTone(status: string): "neutral" | "positive" | "warning" | "danger" {
  if (status === "delivered" || status === "sent") return "positive";
  if (status === "queued" || status === "processing" || status === "dispatched") return "neutral";
  if (status === "skipped" || status === "suppressed") return "warning";
  return "danger";
}

export default async function EmailNotificationsPage() {
  await connection();
  return await Content();
}

async function Content() {
  await connection();
  const access = await requireActiveAdmin();
  const isSuperAdmin = access.profile.role === "super_admin";

  let db: NotificationDb | null = null;
  let storageError: string | null = null;
  let settings: NotificationSettings = unavailableNotificationSettings;
  try {
    db = asNotificationDb(createSupabaseAdminClient());
    settings = await loadNotificationSettings(db);
  } catch {
    storageError =
      "Server-side notification storage is not configured correctly. Check the Supabase project URL and service-role key.";
  }

  let deliveries: DeliveryRow[] = [];
  let eventsById = new Map<string, EventRow>();
  let historyError: string | null = null;
  if (db && settings.available) {
    const eventsResult = await db
      .from("email_notification_events")
      .select("id,event_type,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (eventsResult.error) {
      historyError = "Delivery history could not be loaded.";
    } else {
      const rows = (Array.isArray(eventsResult.data) ? eventsResult.data : []) as EventRow[];
      eventsById = new Map(rows.map((row) => [row.id, row]));
    }

    const deliveriesResult = await db
      .from("email_notification_deliveries")
      .select(
        "id,event_id,recipient_email,recipient_name,template_id,status,attempts,max_attempts,last_error_code,provider_name,created_at,sent_at,delivered_at,bounced_at,complained_at",
      )
      .order("created_at", { ascending: false })
      .limit(50);
    if (deliveriesResult.error) {
      historyError = "Delivery history could not be loaded.";
    } else {
      deliveries = (Array.isArray(deliveriesResult.data)
        ? deliveriesResult.data
        : []) as DeliveryRow[];
    }
  }

  const envFlag = process.env.EMAIL_DELIVERY_ENABLED === "true";
  const dbFlag = settings.available && settings.deliveryEnabled;
  const deliveryActive = settings.available && isGlobalDeliveryEnabled(process.env, settings);
  const providerStatus = inspectResendConfiguration().status;
  const webhookConfigured = Boolean(process.env.RESEND_WEBHOOK_SECRET?.trim());
  const testRecipientConfigured = Boolean(
    process.env.EMAIL_TEST_RECIPIENT_ADDRESS?.trim(),
  );
  const implementedTemplates = templateCatalog.filter((template) =>
    (renderableTemplateIds as readonly string[]).includes(template.id),
  );

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Email system"
        title="Email notifications"
        description="One shared notification engine for invitations, membership lifecycle messages, and published club content. Previews use the same branded templates as delivery."
        action={
          <AdminStatusBadge tone={deliveryActive ? "positive" : "warning"}>
            {deliveryActive ? "Delivery active" : "Delivery paused"}
          </AdminStatusBadge>
        }
      />

      {storageError ? (
        <div className="mb-6"><AdminAlert>{storageError}</AdminAlert></div>
      ) : null}
      {!storageError && !settings.available ? (
        <div className="mb-6">
          <AdminAlert>
            The email notification database migration is not applied. Queue, history, and settings are unavailable until the migration is reviewed and applied.
          </AdminAlert>
        </div>
      ) : null}
      {storageError || !settings.available ? null : (
        <div className="mb-6">
          <AdminAlert tone={deliveryActive ? "info" : "error"}>
            {deliveryActive
              ? "Delivery is active for approved events. Provider acceptance is recorded as sent; final delivery requires a verified webhook event."
              : `Delivery is paused. Environment flag: ${envFlag ? "on" : "off"}; database switch: ${dbFlag ? "on" : "off"}; provider: ${providerStatus}; webhook secret: ${webhookConfigured ? "configured" : "missing"}.`}
          </AdminAlert>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <AdminSection
          title="Delivery status and settings"
          description="Safe defaults: both the environment flag and database switch must be enabled before any application email can send."
        >
          <dl className="grid gap-3 text-[13px] text-body sm:grid-cols-2">
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">EMAIL_DELIVERY_ENABLED</dt>
              <dd className="mt-1">{envFlag ? "true" : "not true"}</dd>
            </div>
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">Database delivery switch</dt>
              <dd className="mt-1">{dbFlag ? "enabled" : "disabled"}</dd>
            </div>
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">Resend provider configuration</dt>
              <dd className="mt-1">{providerStatus}</dd>
            </div>
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">Webhook signature secret</dt>
              <dd className="mt-1">{webhookConfigured ? "configured" : "not configured"}</dd>
            </div>
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">Controlled test recipient</dt>
              <dd className="mt-1">{testRecipientConfigured ? "configured" : "not configured"}</dd>
            </div>
            <div className="rounded-card border border-line bg-paper px-4 py-3">
              <dt className="font-semibold text-navy">Supabase service-role validation</dt>
              <dd className="mt-1">{storageError ? "invalid configuration" : "validated"}</dd>
            </div>
          </dl>

          {settings.available && isSuperAdmin ? (
            <div className="mt-6">
              <NotificationSettingsForm
                deliveryEnabled={settings.deliveryEnabled}
                eventOverrides={settings.eventOverrides}
              />
            </div>
          ) : (
            <p className="mt-5 text-[13px] leading-relaxed text-body">
              Only a Super Admin can change delivery or event switches. Club Admins can view policy, preview templates, and retry failed deliveries.
            </p>
          )}
        </AdminSection>

        <AdminSection
          title="Controlled test send"
          description="Uses the shared renderer and provider adapter. The recipient is fixed by server configuration."
        >
          {settings.available && isSuperAdmin ? (
            <TestSendForm
              templates={implementedTemplates.map((template) => ({
                id: template.id,
                name: template.name,
              }))}
            />
          ) : (
            <p className="text-[13px] leading-relaxed text-body">
              Super Admin access and an applied notification migration are required for test sends.
            </p>
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Event catalog and audience policy"
          description="Events are created from committed mutations. Draft saves and failed mutations create no event."
        >
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <caption className="sr-only">Notification event catalog</caption>
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
                  <th scope="col" className="py-2.5 pl-1 pr-4 font-bold">Event</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Trigger policy</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Audience</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Transport</th>
                  <th scope="col" className="py-2.5 pl-4 pr-1 font-bold">Default</th>
                </tr>
              </thead>
              <tbody>
                {notificationEventPolicies.map((policy) => (
                  <tr key={policy.eventType} className="border-b border-line align-top last:border-b-0">
                    <td className="py-3 pl-1 pr-4">
                      <p className="text-[13px] font-semibold text-navy">{policy.label}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">{policy.eventType}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px] leading-relaxed text-body">{policy.description}</td>
                    <td className="px-4 py-3 text-[12px] text-body">
                      {policy.audience === "active_members"
                        ? "Active approved members"
                        : policy.audience === "affected_member"
                          ? "Affected member only"
                          : policy.audience === "configured_administrators"
                            ? "Configured admin addresses"
                            : "Supabase Auth invitee"}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-body">
                      {policy.transport === "application" ? "Shared Resend engine" : "Supabase Auth SMTP"}
                    </td>
                    <td className="py-3 pl-4 pr-1">
                      <AdminStatusBadge
                        tone={
                          !policy.toggleable ||
                          settings.eventOverrides[policy.eventType] !== false
                            ? "positive"
                            : "neutral"
                        }
                      >
                        {!policy.toggleable
                          ? "Auth-owned"
                          : settings.eventOverrides[policy.eventType] !== false
                            ? "Enabled"
                            : "Disabled"}
                      </AdminStatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Templates and previews"
          description="Administrator-only previews rendered with the shared renderer and fictional test data."
        >
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {implementedTemplates.map((template) => (
              <li key={template.id} className="rounded-card border border-line bg-paper p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[14px] font-bold text-navy">{template.name}</h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-body">{template.trigger}</p>
                  </div>
                  <AdminStatusBadge tone="neutral">{template.category}</AdminStatusBadge>
                </div>
                <div className="mt-3">
                  <Link
                    href={`/admin/email-notifications/templates/${template.id}`}
                    className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy"
                  >
                    Preview template
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Delivery history"
          description="Recipient addresses are masked. Provider acceptance is shown as sent; final delivery appears only after webhook reconciliation."
        >
          {!settings.available ? (
            <AdminEmptyState title="Notification migration required">
              Apply the reviewed migration before delivery history becomes available.
            </AdminEmptyState>
          ) : historyError ? (
            <AdminAlert>{historyError}</AdminAlert>
          ) : deliveries.length === 0 ? (
            <AdminEmptyState title="No notification deliveries yet">
              Publishing content or deciding a membership creates a durable event. Delivery is recorded separately.
            </AdminEmptyState>
          ) : (
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <caption className="sr-only">Email notification delivery history</caption>
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-muted">
                    <th scope="col" className="py-2.5 pl-1 pr-4 font-bold">Event</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Recipient</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Template</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Status</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Attempts</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Safe error code</th>
                    <th scope="col" className="px-4 py-2.5 font-bold">Created</th>
                    <th scope="col" className="py-2.5 pl-4 pr-1 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((delivery) => {
                    const event = eventsById.get(delivery.event_id);
                    const canRetry = ["failed", "dead", "skipped"].includes(delivery.status);
                    return (
                      <tr key={delivery.id} className="border-b border-line align-top last:border-b-0">
                        <td className="py-3 pl-1 pr-4">
                          <p className="text-[12px] font-semibold text-navy">
                            {event?.event_type ?? "unknown.event"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">Event {delivery.event_id.slice(0, 8)}</p>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-body">
                          {maskEmail(delivery.recipient_email)}
                          {delivery.recipient_name ? (
                            <span className="mt-0.5 block text-[11px] text-muted">{delivery.recipient_name}</span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-body">{delivery.template_id}</td>
                        <td className="px-4 py-3">
                          <AdminStatusBadge tone={statusTone(delivery.status)}>
                            {delivery.status}
                          </AdminStatusBadge>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-body">
                          {delivery.attempts}/{delivery.max_attempts}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-body">
                          {delivery.last_error_code ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-body">
                          {formatNotificationDateTime(delivery.created_at)}
                        </td>
                        <td className="py-3 pl-4 pr-1">
                          {canRetry ? <RetryDeliveryForm deliveryId={delivery.id} /> : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
