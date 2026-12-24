"use client";

import { useActionState } from "react";
import { AdminAlert } from "@/components/admin/admin-alert";
import {
  retryEmailDeliveryAction,
  sendTestNotificationAction,
  updateNotificationSettingsAction,
} from "@/app/actions/notifications";
import { notificationEventPolicies } from "@/lib/notifications/events";
import type { FormActionState } from "@/app/actions/auth";

const buttonClass =
  "inline-flex min-h-10 items-center justify-center rounded-[4px] bg-royal px-4 text-[13px] font-semibold text-white hover:bg-royal-dark disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClass =
  "inline-flex min-h-9 items-center justify-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy disabled:cursor-not-allowed disabled:opacity-60";

function Feedback({ state }: { state: FormActionState }) {
  if (state.error) {
    return (
      <div className="mt-4">
        <AdminAlert>{state.error}</AdminAlert>
      </div>
    );
  }
  if (state.message) {
    return (
      <div className="mt-4">
        <AdminAlert tone="info">{state.message}</AdminAlert>
      </div>
    );
  }
  return null;
}

export function NotificationSettingsForm({
  deliveryEnabled,
  eventOverrides,
}: {
  deliveryEnabled: boolean;
  eventOverrides: Record<string, boolean>;
}) {
  const [state, action, pending] = useActionState(
    updateNotificationSettingsAction,
    {},
  );
  const toggleable = notificationEventPolicies.filter((policy) => policy.toggleable);

  return (
    <form action={action}>
      <label className="flex items-start gap-3 rounded-card border border-line bg-paper p-4 text-[13px] leading-relaxed text-body">
        <input
          type="checkbox"
          name="deliveryEnabled"
          defaultChecked={deliveryEnabled}
          className="mt-1 size-4"
        />
        <span>
          <span className="block font-semibold text-navy">Database delivery switch</span>
          Email can send only when both this switch and <code>EMAIL_DELIVERY_ENABLED=true</code> are enabled.
          Keep this off until the club approves delivery.
        </span>
      </label>

      <fieldset className="mt-4">
        <legend className="text-[13px] font-semibold text-navy">Event notifications</legend>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {toggleable.map((policy) => (
            <label
              key={policy.eventType}
              className="flex items-start gap-2 rounded-[4px] border border-line px-3 py-2 text-[12px] leading-relaxed text-body"
            >
              <input
                type="checkbox"
                name="enabledEvents"
                value={policy.eventType}
                defaultChecked={eventOverrides[policy.eventType] !== false}
                className="mt-0.5 size-4"
              />
              <span>
                <span className="block font-semibold text-navy">{policy.label}</span>
                <span className="block text-muted">{policy.eventType}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save notification settings"}
        </button>
        <p className="text-[12px] text-muted">
          Disabled event types still record a skipped delivery for audit.
        </p>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function TestSendForm({
  templates,
}: {
  templates: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(sendTestNotificationAction, {});
  return (
    <form action={action}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="text-[13px] text-body">
          <span className="mb-1 block font-semibold text-navy">Template</span>
          <select
            name="templateId"
            className="min-h-10 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[13px] text-navy"
          >
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Sending…" : "Send test email"}
        </button>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        The recipient is fixed by the server variable <code>EMAIL_TEST_RECIPIENT_ADDRESS</code>.
        This form cannot send to arbitrary member addresses.
      </p>
      <Feedback state={state} />
    </form>
  );
}

export function RetryDeliveryForm({ deliveryId }: { deliveryId: string }) {
  const [state, action, pending] = useActionState(retryEmailDeliveryAction, {});
  return (
    <form action={action} className="inline">
      <input type="hidden" name="deliveryId" value={deliveryId} />
      <button type="submit" disabled={pending} className={secondaryButtonClass}>
        {pending ? "Retrying…" : "Retry"}
      </button>
      {state.error ? <span className="sr-only">{state.error}</span> : null}
      {state.message ? <span className="sr-only">{state.message}</span> : null}
    </form>
  );
}
