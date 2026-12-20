import "server-only";

import { createHash, randomBytes } from "node:crypto";

import {
  buildAuthCallbackUrl,
  resolveSiteOrigin,
} from "@/lib/site-origin";

export function createInvitationToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashInvitationToken(token),
  };
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function getSiteOrigin() {
  const resolved = resolveSiteOrigin();

  if (!resolved.ok) {
    throw new Error(resolved.message);
  }

  return resolved.origin;
}

export function buildInvitationRedirectUrl(origin: string, token: string) {
  return buildAuthCallbackUrl(origin, { invitation: token });
}

export function getInvitationRedirectUrl(token: string) {
  return buildInvitationRedirectUrl(getSiteOrigin(), token);
}
