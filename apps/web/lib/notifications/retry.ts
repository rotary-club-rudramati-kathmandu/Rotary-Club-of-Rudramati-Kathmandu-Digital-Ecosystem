import type { ApplicationEmailResult } from "../email/application-sender";

export type DeliveryAttemptClassification = {
  status: "sent" | "skipped" | "failed" | "dead";
  errorCode: string | null;
  retryable: boolean;
  providerMessageId: string | null;
  providerStatusCode?: number;
};

const MAX_BACKOFF_MINUTES = 360;

export function nextRetryAt(attempts: number, nowMs = Date.now()) {
  const attempt = Math.max(1, Math.trunc(attempts));
  const minutes = Math.min(MAX_BACKOFF_MINUTES, 2 ** Math.min(attempt - 1, 9));
  return new Date(nowMs + minutes * 60_000).toISOString();
}

export function shouldMoveToDead(attempts: number, maxAttempts: number) {
  return attempts >= maxAttempts;
}

export function classifyDeliveryAttempt(
  result: ApplicationEmailResult,
): DeliveryAttemptClassification {
  if (result.ok && result.outcome === "sent") {
    return {
      status: "sent",
      errorCode: null,
      retryable: false,
      providerMessageId: result.providerMessageId,
      providerStatusCode: result.statusCode,
    };
  }

  if (result.ok && result.outcome === "disabled") {
    return {
      status: "skipped",
      errorCode: "delivery_disabled",
      retryable: false,
      providerMessageId: null,
    };
  }

  if (!result.ok) {
    if (result.outcome === "configuration_missing" || result.outcome === "invalid_configuration") {
      return {
        status: "failed",
        errorCode: result.outcome,
        retryable: true,
        providerMessageId: null,
      };
    }

    const statusCode = result.statusCode;
    const code = [
      "provider_failure",
      result.errorCode ?? (statusCode ? `http_${statusCode}` : "unknown"),
    ].join(":");
    const retryable =
      statusCode === undefined ||
      statusCode === 408 ||
      statusCode === 429 ||
      statusCode >= 500;

    return {
      status: retryable ? "failed" : "dead",
      errorCode: code,
      retryable,
      providerMessageId: null,
      providerStatusCode: statusCode,
    };
  }

  return {
    status: "failed",
    errorCode: "unknown_delivery_outcome",
    retryable: true,
    providerMessageId: null,
  };
}
