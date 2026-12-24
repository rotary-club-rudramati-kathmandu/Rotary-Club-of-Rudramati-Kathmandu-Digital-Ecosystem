import { isMissingNotificationSchema, type NotificationDb } from "./db";

export type NotificationSettings = {
  available: boolean;
  deliveryEnabled: boolean;
  eventOverrides: Record<string, boolean>;
};

export const unavailableNotificationSettings: NotificationSettings = {
  available: false,
  deliveryEnabled: false,
  eventOverrides: {},
};

function parseOverrides(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, boolean> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "boolean") result[key] = entry;
  }
  return result;
}

export async function loadNotificationSettings(
  db: NotificationDb,
): Promise<NotificationSettings> {
  const { data, error } = await db
    .from("email_notification_settings")
    .select("delivery_enabled,event_overrides")
    .eq("singleton", true)
    .maybeSingle();

  if (error) {
    if (isMissingNotificationSchema(error)) return unavailableNotificationSettings;
    return unavailableNotificationSettings;
  }

  const row = data as
    | { delivery_enabled?: unknown; event_overrides?: unknown }
    | null;
  if (!row) {
    return { available: true, deliveryEnabled: false, eventOverrides: {} };
  }

  return {
    available: true,
    deliveryEnabled: row.delivery_enabled === true,
    eventOverrides: parseOverrides(row.event_overrides),
  };
}

/** Both the environment opt-in and the database pause switch must be enabled. */
export function isGlobalDeliveryEnabled(
  env: NodeJS.ProcessEnv,
  settings: NotificationSettings,
) {
  return (
    settings.available &&
    settings.deliveryEnabled &&
    env.EMAIL_DELIVERY_ENABLED === "true"
  );
}

export function isEventTypeEnabled(
  settings: NotificationSettings,
  eventType: string,
) {
  return settings.eventOverrides[eventType] !== false;
}
