/**
 * One definition for the short-lived invitation cookie.
 *
 * The cookie carries the single-use invitation token from the auth callback to
 * the acceptance page. It is HttpOnly, SameSite=Strict, and scoped to the
 * acceptance route, so client scripts and other pages never read it.
 */
export const INVITATION_COOKIE_NAME = "rotary_invitation";
export const INVITATION_COOKIE_PATH = "/accept-invitation";

/**
 * 60 minutes is enough to read the invitation, enter a 12-character password,
 * and confirm it. The invitation itself stays valid for seven days, so a
 * closed tab is recovered by reopening the invitation email.
 */
export const INVITATION_COOKIE_MAX_AGE_SECONDS = 60 * 60;

export function invitationCookieOptions(
  maxAge = INVITATION_COOKIE_MAX_AGE_SECONDS,
) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: INVITATION_COOKIE_PATH,
    maxAge,
  };
}

export function expiredInvitationCookieOptions() {
  return {
    ...invitationCookieOptions(0),
    expires: new Date(0),
  };
}
