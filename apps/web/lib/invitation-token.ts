import "server-only";

import { createHash, randomBytes } from "node:crypto";

import {
  isPublicHttpsOrigin,
  requiresPublicSiteOrigin,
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
  const requirePublicOrigin = requiresPublicSiteOrigin();
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const siteUrl =
    configuredUrl ??
    (requirePublicOrigin ? "" : "http://127.0.0.1:3000");

  if (!siteUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production.");
  }

  const parsedUrl = new URL(siteUrl);

  if (requirePublicOrigin && !isPublicHttpsOrigin(parsedUrl)) {
    throw new Error("NEXT_PUBLIC_SITE_URL must use a public HTTPS origin.");
  }

  return parsedUrl.origin;
}

export function getInvitationRedirectUrl(token: string) {
  const callbackUrl = new URL("/auth/callback", getSiteOrigin());
  callbackUrl.searchParams.set("invitation", token);
  return callbackUrl.toString();
}
