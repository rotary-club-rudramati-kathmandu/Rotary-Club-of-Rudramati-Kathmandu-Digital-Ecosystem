import "server-only";

/**
 * Structured, secret-safe delivery logging.
 *
 * Only non-sensitive metadata is logged. Never log recipient addresses,
 * tokens, service-role keys, API keys, invitation secrets, or message bodies.
 */
export type DeliveryLogEvent = {
  templateId: string;
  event: "attempt" | "accepted" | "failed" | "skipped";
  provider?: string;
  statusCode?: number;
  errorCode?: string;
  messageId?: string;
  dedupeKey?: string;
};

export function logEmailDelivery(event: DeliveryLogEvent) {
  const safe = {
    templateId: event.templateId,
    event: event.event,
    provider: event.provider,
    statusCode: event.statusCode,
    errorCode: event.errorCode,
    messageId: event.messageId ? "present" : undefined,
    dedupeKey: event.dedupeKey ? "present" : undefined,
  };
  console.info("[email-delivery]", JSON.stringify(safe));
}
