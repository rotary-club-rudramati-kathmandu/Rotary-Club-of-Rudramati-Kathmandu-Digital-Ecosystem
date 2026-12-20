/**
 * Pure application-email delivery decision logic.
 *
 * Kept free of `server-only`, Next.js aliases, and environment reads so it can
 * be unit-tested directly. `send.ts` supplies the real environment/provider
 * dependencies and remains the only server entry point.
 */

export type EmailDeliveryOutcome =
  | "sent"
  | "disabled"
  | "configuration_missing"
  | "provider_failure"
  | "invalid_configuration";

export type ApplicationEmailResult =
  | {
      ok: true;
      outcome: "sent";
      providerMessageId: string | null;
      statusCode?: number;
    }
  | {
      ok: true;
      outcome: "disabled";
      skipped: true;
      providerMessageId: null;
      reason: string;
    }
  | { ok: false; outcome: "configuration_missing"; error: string }
  | { ok: false; outcome: "invalid_configuration"; error: string }
  | {
      ok: false;
      outcome: "provider_failure";
      error: string;
      statusCode?: number;
      errorCode?: string;
    };

export type ApplicationEmailInput = {
  to: string;
  templateId: string;
  dedupeKey?: string;
};

export type ProviderSendResult =
  | { ok: true; providerMessageId: string | null; statusCode?: number }
  | {
      ok: false;
      error: string;
      statusCode?: number;
      errorCode?: string;
    };

export type ProviderConfiguration =
  | {
      status: "configured";
      provider: {
        name: string;
        send(message: ApplicationEmailInput): Promise<ProviderSendResult>;
      };
    }
  | { status: "missing"; error: string }
  | { status: "invalid"; error: string };

export type DeliveryLogInput = {
  templateId: string;
  event: "attempt" | "accepted" | "failed" | "skipped";
  provider?: string;
  statusCode?: number;
  errorCode?: string;
  messageId?: string;
  dedupeKey?: string;
};

export type ApplicationEmailSenderDeps = {
  isDeliveryPermitted(): boolean;
  getProviderConfiguration(): ProviderConfiguration;
  getSiteOrigin(): string;
  isPublicHttpsOrigin(url: URL): boolean;
  log(event: DeliveryLogInput): void;
};

const EMAIL_PATTERN = /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/;

/**
 * Validate a bare recipient address. Display-name forms are not accepted for
 * `to` because the provider receives a plain address list.
 */
export function isValidEmailAddress(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /[\r\n]/.test(trimmed)) return false;
  return EMAIL_PATTERN.test(trimmed);
}

/**
 * Validate a sender or reply-to value. Resend accepts a bare address or a
 * `Display Name <address>` form. Header-breaking characters are rejected.
 */
export function isValidSenderAddress(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /[\r\n]/.test(trimmed)) return false;

  const angle = trimmed.match(/^([^<>]+?)\s*<([^<>]+)>$/);
  if (angle) {
    const name = angle[1].trim().replace(/^"(.*)"$/, "$1").trim();
    return name.length > 0 && isValidEmailAddress(angle[2]);
  }

  return isValidEmailAddress(trimmed);
}

export const DELIVERY_DISABLED_REASON =
  "Email delivery is not enabled for this environment.";

export function createApplicationEmailSender(deps: ApplicationEmailSenderDeps) {
  return async function sendApplicationEmail(
    input: ApplicationEmailInput,
  ): Promise<ApplicationEmailResult> {
    if (!isValidEmailAddress(input.to)) {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        errorCode: "invalid_configuration",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "invalid_configuration",
        error: "A valid recipient address is required.",
      };
    }

    // An explicit opt-in is required in every environment before any real
    // message can leave the process. This is an intentional, non-error outcome.
    if (!deps.isDeliveryPermitted()) {
      deps.log({
        templateId: input.templateId,
        event: "skipped",
        errorCode: "delivery_disabled",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: true,
        outcome: "disabled",
        skipped: true,
        providerMessageId: null,
        reason: DELIVERY_DISABLED_REASON,
      };
    }

    const configuration = deps.getProviderConfiguration();

    if (configuration.status === "missing") {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        errorCode: "configuration_missing",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "configuration_missing",
        error: "Email delivery is enabled, but the email provider is not configured.",
      };
    }

    if (configuration.status === "invalid") {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        errorCode: "invalid_configuration",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "invalid_configuration",
        error: configuration.error,
      };
    }

    // Emails contain absolute asset links. A malformed or non-public origin is
    // a configuration error and must be reported without escaping as a throw.
    let origin: URL;
    try {
      origin = new URL(deps.getSiteOrigin());
    } catch {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        errorCode: "invalid_configuration",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "invalid_configuration",
        error: "Email sending requires a configured public HTTPS site URL.",
      };
    }

    if (!deps.isPublicHttpsOrigin(origin)) {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        errorCode: "invalid_configuration",
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "invalid_configuration",
        error: "Email sending requires a configured public HTTPS site URL.",
      };
    }

    const provider = configuration.provider;

    deps.log({
      templateId: input.templateId,
      event: "attempt",
      provider: provider.name,
      dedupeKey: input.dedupeKey,
    });

    const result = await provider.send(input);

    if (!result.ok) {
      deps.log({
        templateId: input.templateId,
        event: "failed",
        provider: provider.name,
        statusCode: result.statusCode,
        errorCode: result.errorCode,
        dedupeKey: input.dedupeKey,
      });
      return {
        ok: false,
        outcome: "provider_failure",
        error: result.error,
        statusCode: result.statusCode,
        errorCode: result.errorCode,
      };
    }

    deps.log({
      templateId: input.templateId,
      event: "accepted",
      provider: provider.name,
      statusCode: result.statusCode,
      messageId: result.providerMessageId ?? undefined,
      dedupeKey: input.dedupeKey,
    });

    return {
      ok: true,
      outcome: "sent",
      providerMessageId: result.providerMessageId,
      statusCode: result.statusCode,
    };
  };
}
