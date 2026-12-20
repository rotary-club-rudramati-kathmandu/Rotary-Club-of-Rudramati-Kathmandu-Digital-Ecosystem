import "server-only";

import { isPublicHttpsOrigin } from "../site-origin";
import { getEmailSiteOrigin } from "./brand";
import {
  createApplicationEmailSender,
  type ApplicationEmailResult,
  type ProviderConfiguration,
} from "./application-sender";
import { logEmailDelivery } from "./delivery-log";
import { inspectResendConfiguration } from "./providers/resend";
import type { EmailMessage } from "./provider";

// Kept as aliases so existing workflow helpers keep a stable import surface.
export type SendEmailInput = EmailMessage;
export type SendEmailResult = ApplicationEmailResult;

/**
 * An explicit opt-in is required in every environment before any real message
 * can leave the process. `NODE_ENV` alone is not sufficient because Vercel
 * Preview deployments also run in production mode. Provider credentials alone
 * are therefore never enough to email real members or administrators by
 * accident from a local or Preview environment.
 */
function isDeliveryPermitted() {
  return process.env.EMAIL_DELIVERY_ENABLED === "true";
}

/**
 * Composition root. Add future providers here; the rest of the email system
 * depends only on the provider-independent `EmailProvider` contract.
 */
function getProviderConfiguration(): ProviderConfiguration {
  const configuration = inspectResendConfiguration();
  if (configuration.status !== "configured") {
    return configuration;
  }

  return {
    status: "configured",
    provider: {
      name: configuration.provider.name,
      send: (message) =>
        configuration.provider.send(message as EmailMessage),
    },
  };
}

const sendWithDependencies = createApplicationEmailSender({
  isDeliveryPermitted,
  getProviderConfiguration,
  getSiteOrigin: getEmailSiteOrigin,
  isPublicHttpsOrigin,
  log: logEmailDelivery,
});

/**
 * Provider-independent application-level sender (non-Auth emails).
 *
 * Deliberately safe defaults:
 * - returns an explicit outcome instead of throwing, so a notification failure
 *   can never roll back an already-persisted membership decision;
 * - reports distinct outcomes for disabled delivery, successful delivery,
 *   missing configuration, invalid sender/recipient/site configuration, and
 *   provider failure;
 * - never reports a message as sent when delivery is enabled but configuration
 *   is missing or the provider rejects it;
 * - refuses to send unless the site origin is a public HTTPS origin, so no
 *   localhost/temporary asset URL is ever mailed;
 * - logs only structured, secret-safe metadata.
 *
 * Supabase Auth emails (invite, magic link, recovery) never use this path.
 */
export async function sendApplicationEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  return sendWithDependencies(input);
}
