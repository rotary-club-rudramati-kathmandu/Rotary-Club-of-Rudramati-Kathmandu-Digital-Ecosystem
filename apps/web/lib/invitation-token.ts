import "server-only";

import { createHash, randomBytes } from "node:crypto";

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
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const siteUrl =
    configuredUrl ??
    (process.env.NODE_ENV === "production"
      ? ""
      : "http://127.0.0.1:3000");

  if (!siteUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production.");
  }

  const parsedUrl = new URL(siteUrl);
  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

  if (
    process.env.NODE_ENV === "production" &&
    (parsedUrl.protocol !== "https:" ||
      localHosts.has(parsedUrl.hostname) ||
      parsedUrl.hostname.endsWith(".localhost"))
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must use a public HTTPS origin.");
  }

  return parsedUrl.origin;
}

export function getInvitationRedirectUrl(token: string) {
  const callbackUrl = new URL("/auth/callback", getSiteOrigin());
  callbackUrl.searchParams.set("invitation", token);
  return callbackUrl.toString();
}
