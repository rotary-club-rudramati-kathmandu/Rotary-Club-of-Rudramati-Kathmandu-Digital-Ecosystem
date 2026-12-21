import "server-only";

import type { RenderedEmail } from "./render";

/**
 * Provider-independent application email interface.
 *
 * Supabase Auth emails (invite, magic link, recovery) are intentionally outside
 * this interface: Supabase owns those messages and application code must never
 * duplicate them. This contract is only for application-owned transactional and
 * administrative messages.
 */
export type EmailMessage = RenderedEmail & {
  to: string;
  templateId: string;
  replyTo?: string;
  dedupeKey?: string;
};

/**
 * Provider-neutral metadata that is safe to pass to structured logging.
 * Never include a recipient, token, key, or message body here.
 */
export type EmailDeliveryMetadata = {
  statusCode?: number;
  errorCode?: string;
};

export type EmailDeliveryResult =
  | ({ ok: true; providerMessageId: string | null; skipped?: false } & EmailDeliveryMetadata)
  | ({ ok: true; skipped: true; providerMessageId: null } & EmailDeliveryMetadata)
  | ({ ok: false; error: string } & EmailDeliveryMetadata);

export interface EmailProvider {
  /** Stable, non-secret provider identifier used only in logs. */
  readonly name: string;
  /** Send one message and return a provider-neutral result. Must not throw. */
  send(message: EmailMessage): Promise<EmailDeliveryResult>;
}
