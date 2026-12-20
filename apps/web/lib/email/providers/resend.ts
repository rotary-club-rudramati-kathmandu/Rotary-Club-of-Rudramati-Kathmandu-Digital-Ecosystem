import "server-only";

import {
  isValidSenderAddress,
  type ProviderConfiguration,
} from "../application-sender";
import type { EmailDeliveryResult, EmailMessage, EmailProvider } from "../provider";

/**
 * Resend-specific implementation of the provider-independent email interface.
 *
 * Kept isolated so the orchestrator (`send.ts`) and the callers do not depend on
 * a vendor. No account, domain, or API key is configured here: the provider is
 * only constructed when the server environment supplies credentials. Swapping
 * to another provider requires a new module here and one line in the composition
 * root, with no changes to templates, workflows, or previews.
 */
const RESEND_EMAILS_ENDPOINT = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 10_000;

function readString(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function buildResendProvider(
  apiKey: string,
  from: string,
  configuredReplyTo: string | undefined,
): EmailProvider {
  return {
    name: "resend",

    async send(message: EmailMessage): Promise<EmailDeliveryResult> {
      try {
        const response = await fetch(RESEND_EMAILS_ENDPOINT, {
          method: "POST",
          signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            ...(message.dedupeKey
              ? { "Idempotency-Key": message.dedupeKey.slice(0, 256) }
              : {}),
          },
          body: JSON.stringify({
            from,
            to: [message.to],
            subject: message.subject,
            html: message.html,
            text: message.text,
            reply_to: message.replyTo ?? configuredReplyTo ?? undefined,
          }),
        });

        const payload: unknown = await response.json().catch(() => null);
        const providerMessageId =
          payload && typeof payload === "object" && "id" in payload && typeof payload.id === "string"
            ? payload.id
            : null;

        if (!response.ok) {
          const errorCode =
            payload && typeof payload === "object" && "name" in payload && typeof payload.name === "string"
              ? payload.name
              : undefined;
          return {
            ok: false,
            error: "The email provider rejected the message. Review provider delivery logs.",
            statusCode: response.status,
            errorCode,
          };
        }

        return { ok: true, providerMessageId, statusCode: response.status };
      } catch (error) {
        const timedOut =
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError");
        return {
          ok: false,
          error: timedOut
            ? "The email provider did not respond in time. Try again later."
            : "The email provider could not be reached. Try again later.",
          errorCode: timedOut ? "timeout" : "network",
        };
      }
    },
  };
}

/**
 * Inspect Resend configuration without calling the network.
 *
 * Returns distinct states so the sender can report "missing configuration" and
 * "invalid sender/reply-to configuration" separately from provider failures.
 * Secret values are never included in any returned error.
 */
export function inspectResendConfiguration(): ProviderConfiguration {
  const apiKey = readString(process.env.RESEND_API_KEY);
  const from = readString(process.env.EMAIL_FROM_ADDRESS);

  if (!apiKey || !from) {
    return {
      status: "missing",
      error: "Email delivery is enabled, but the email provider is not configured.",
    };
  }

  if (!isValidSenderAddress(from)) {
    return {
      status: "invalid",
      error: "EMAIL_FROM_ADDRESS is not a valid sender address.",
    };
  }

  const configuredReplyTo = readString(process.env.EMAIL_REPLY_TO_ADDRESS);
  if (configuredReplyTo && !isValidSenderAddress(configuredReplyTo)) {
    return {
      status: "invalid",
      error: "EMAIL_REPLY_TO_ADDRESS is not a valid reply-to address.",
    };
  }

  return {
    status: "configured",
    provider: buildResendProvider(apiKey, from, configuredReplyTo),
  };
}

export function createResendProvider(): EmailProvider | null {
  const configuration = inspectResendConfiguration();
  return configuration.status === "configured" ? configuration.provider : null;
}
