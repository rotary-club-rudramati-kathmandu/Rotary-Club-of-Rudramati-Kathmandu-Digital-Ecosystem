import { createHmac, timingSafeEqual } from "node:crypto";

export type ResendWebhookHeaders = {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
};

export type ResendWebhookVerification =
  | { ok: true }
  | { ok: false; reason: string };

const DEFAULT_TOLERANCE_SECONDS = 300;

function normalizeHeader(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function decodeSigningKey(secret: string) {
  const trimmed = secret.trim();
  const raw = trimmed.startsWith("whsec_") ? trimmed.slice("whsec_".length) : trimmed;
  try {
    return Buffer.from(raw, "base64");
  } catch {
    return null;
  }
}

/**
 * Verify a Resend webhook using the Svix signing scheme:
 * signed content = `${id}.${timestamp}.${rawBody}`, HMAC-SHA256 with the
 * base64-decoded `whsec_` key. The signature header contains one or more
 * space-separated values such as `v1,<base64>`.
 */
export function verifyResendWebhookSignature(input: {
  rawBody: string;
  headers: ResendWebhookHeaders;
  secret: string | undefined;
  nowMs?: number;
  toleranceSeconds?: number;
}): ResendWebhookVerification {
  const secret = input.secret?.trim();
  if (!secret) return { ok: false, reason: "webhook_secret_missing" };

  const id = normalizeHeader(input.headers.id);
  const timestamp = normalizeHeader(input.headers.timestamp);
  const signatureHeader = normalizeHeader(input.headers.signature);
  if (!id || !timestamp || !signatureHeader) {
    return { ok: false, reason: "signature_headers_missing" };
  }

  const timestampSeconds = Number(timestamp);
  if (!Number.isFinite(timestampSeconds)) {
    return { ok: false, reason: "timestamp_invalid" };
  }

  const nowSeconds = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const tolerance = input.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  if (Math.abs(nowSeconds - timestampSeconds) > tolerance) {
    return { ok: false, reason: "timestamp_outside_tolerance" };
  }

  const key = decodeSigningKey(secret);
  if (!key || key.length === 0) {
    return { ok: false, reason: "webhook_secret_invalid" };
  }

  const signedContent = `${id}.${timestamp}.${input.rawBody}`;
  const expected = createHmac("sha256", key).update(signedContent).digest();

  for (const token of signatureHeader.split(/\s+/)) {
    const [version, encoded] = token.split(",", 2);
    if (version !== "v1" || !encoded) continue;
    let provided: Buffer;
    try {
      provided = Buffer.from(encoded, "base64");
    } catch {
      continue;
    }
    if (provided.length === expected.length && timingSafeEqual(provided, expected)) {
      return { ok: true };
    }
  }

  return { ok: false, reason: "signature_invalid" };
}

export type ParsedResendWebhookEvent = {
  type: string;
  providerMessageId: string;
  recipientEmail: string | null;
};

export function parseResendWebhookEvent(
  payload: unknown,
): ParsedResendWebhookEvent | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.type !== "string") return null;
  const data = record.data;
  if (!data || typeof data !== "object") return null;
  const dataRecord = data as Record<string, unknown>;
  const providerMessageId = dataRecord.email_id;
  if (typeof providerMessageId !== "string" || !providerMessageId.trim()) {
    return null;
  }
  const to = dataRecord.to;
  let recipientEmail: string | null = null;
  if (Array.isArray(to) && typeof to[0] === "string") {
    recipientEmail = to[0].trim().toLowerCase();
  } else if (typeof to === "string") {
    recipientEmail = to.trim().toLowerCase();
  }
  return {
    type: record.type,
    providerMessageId: providerMessageId.trim(),
    recipientEmail,
  };
}
