/**
 * Supabase email links (invite, magic link, recovery) deliver the session as a
 * token fragment on the redirect URL. The app reads those tokens and hands them
 * to the server, so both sides use the same flow: no PKCE code exchange and no
 * browser-written auth cookie.
 */
export type ImplicitAuthType = "invite" | "magiclink" | "recovery";

const implicitAuthTypes: readonly string[] = ["invite", "magiclink", "recovery"];

export function getImplicitAuthSessionFromHash(hash: string) {
  const parameters = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const type = parameters.get("type");
  if (!type || !implicitAuthTypes.includes(type)) {
    return null;
  }

  const accessToken = parameters.get("access_token");
  const refreshToken = parameters.get("refresh_token");
  if (!accessToken || !refreshToken) {
    return null;
  }

  return { type: type as ImplicitAuthType, accessToken, refreshToken };
}

export function getAuthCallbackDestination(
  hasInvitation: boolean,
  flow: string | null,
) {
  if (hasInvitation) {
    return "/accept-invitation";
  }

  return flow === "recovery" ? "/reset-password" : "/member";
}

const authLinkErrorMessages: Record<string, string> = {
  otp_expired:
    "This link has expired. Request a new invitation or a new recovery link.",
  access_denied: "This link is no longer valid. Request a new one.",
  invalid_request: "This link is incomplete. Request a new one.",
};

/**
 * Supabase reports a failed link as `#error=...` or `?error=...`. Read both so
 * the page can explain the failure instead of waiting for a session that will
 * never arrive.
 */
export function getAuthCallbackFailureMessage(href: string) {
  const url = new URL(href);
  const hash = new URLSearchParams(
    url.hash.startsWith("#") ? url.hash.slice(1) : url.hash,
  );
  const read = (key: string) => hash.get(key) ?? url.searchParams.get(key);

  const errorCode = read("error_code") ?? read("error");
  if (!errorCode) {
    return null;
  }

  return (
    authLinkErrorMessages[errorCode] ??
    "This link could not be verified. Request a new one."
  );
}
