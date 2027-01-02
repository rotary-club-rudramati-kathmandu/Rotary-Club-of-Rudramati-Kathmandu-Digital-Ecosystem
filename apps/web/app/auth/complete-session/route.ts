import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@rotary/database";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sessionCompletionRequestSchema } from "@rotary/shared";
import {
  INVITATION_COOKIE_NAME,
  invitationCookieOptions,
} from "@/lib/invitation-cookie";
import { hashInvitationToken } from "@/lib/invitation-token";
import { isTrustedRequestOrigin } from "@/lib/request-origin";
import { createSupabaseEmailAuthClient } from "@/lib/supabase/email-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolvePostLoginDestination } from "@/lib/auth-redirects";
import { resolveMembershipAccess } from "@/lib/membership-resolution";

type SessionClient = SupabaseClient<Database>;

function jsonResponse(body: { ok: boolean; message?: string; destination?: string }, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const LINK_REJECTED_MESSAGE =
  "This link could not be verified or has expired. Request a new link or contact the club.";
const INVITATION_REJECTED_MESSAGE =
  "This invitation is invalid, expired, revoked, or already used.";

/**
 * The invitation token is checked against the signed-in account, so a token for
 * one email address cannot be used with another account.
 */
async function isInvitationUsable(
  client: SessionClient,
  invitationToken: string,
) {
  const { data, error } = await client.rpc("validate_membership_invitation", {
    p_token_hash: hashInvitationToken(invitationToken),
  });

  return !error && data === "valid";
}

async function setInvitationCookie(invitationToken: string) {
  const cookieStore = await cookies();
  cookieStore.set({
    ...invitationCookieOptions(),
    name: INVITATION_COOKIE_NAME,
    value: invitationToken,
  });
}

/**
 * Complete an email-link authentication session using server-managed cookies.
 *
 * Implicit-flow tokens are verified by a client that cannot write cookies.
 * When an invitation is present, it is validated against the authenticated
 * account before the session is persisted.
 *
 * PKCE codes follow a separate path through the cookie-backed server client.
 * Supabase may write session cookies during code exchange, before the
 * subsequent user verification completes. A failed PKCE verification therefore
 * does not guarantee that the previous browser session remains unchanged.
 */
export async function POST(request: NextRequest) {
  if (
    !isTrustedRequestOrigin({
      origin: request.headers.get("origin"),
      host: request.headers.get("host"),
      forwardedProto: request.headers.get("x-forwarded-proto"),
      requestUrl: request.url,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    })
  ) {
    return jsonResponse({ ok: false, message: "Invalid request origin." }, 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return jsonResponse(
      { ok: false, message: "Invalid request content type." },
      415,
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, message: "Invalid authentication request." },
      400,
    );
  }

  const parsed = sessionCompletionRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonResponse(
      { ok: false, message: "Invalid authentication request." },
      400,
    );
  }

  const { code, accessToken, refreshToken, invitationToken, next, flow } = parsed.data;
  // PKCE email links (including password recovery) must be exchanged
  // through the server client so the verified session is saved in HttpOnly cookies.
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data: exchangedSession, error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError || !exchangedSession.session) {
      return jsonResponse({ ok: false, message: LINK_REJECTED_MESSAGE }, 401);
    }

    const { data: verifiedUser, error: verificationError } =
      await supabase.auth.getUser();

    if (verificationError || !verifiedUser.user) {
      return jsonResponse(
        { ok: false, message: "The secure session could not be verified." },
        401,
      );
    }

    // PKCE code exchange already persisted the server session. Recovery links
    // are handled by the callback client destination; invitation links cannot be
    // combined with PKCE, but if a session already exists we can still resolve a
    // safe post-login destination for normal email-link sign-in flows.
    if (invitationToken) {
      if (!(await isInvitationUsable(supabase, invitationToken))) {
        return jsonResponse(
          { ok: false, message: INVITATION_REJECTED_MESSAGE },
          400,
        );
      }
      await setInvitationCookie(invitationToken);
      return jsonResponse({ ok: true, destination: "/accept-invitation" });
    }

    const access = await resolveMembershipAccess(supabase);
    if (access.kind === "active") {
      const requestedNext = next ?? new URL(request.url).searchParams.get("next");
      return jsonResponse({
        ok: true,
        destination: resolvePostLoginDestination({
          role: access.profile.role,
          requestedNext,
        }),
      });
    }

    return jsonResponse({ ok: true });
  }

  // No link tokens: only a session the server can already read is accepted.
  // Nothing is replaced, so another user's session is left intact.
  if (accessToken === undefined || refreshToken === undefined) {
    const supabase = await createSupabaseServerClient();
    const access = await resolveMembershipAccess(supabase);
    if (access.kind === "unauthenticated") {
      return jsonResponse(
        {
          ok: false,
          message:
            "Open the link from your email again. The secure session has expired.",
        },
        401,
      );
    }

    if (invitationToken) {
      if (!(await isInvitationUsable(supabase, invitationToken))) {
        return jsonResponse(
          { ok: false, message: INVITATION_REJECTED_MESSAGE },
          400,
        );
      }
      await setInvitationCookie(invitationToken);
      return jsonResponse({ ok: true, destination: "/accept-invitation" });
    }

    if (flow === "recovery") {
      return jsonResponse({ ok: true });
    }

    if (access.kind === "active") {
      const requestedNext = next ?? new URL(request.url).searchParams.get("next");
      return jsonResponse({
        ok: true,
        destination: resolvePostLoginDestination({
          role: access.profile.role,
          requestedNext,
        }),
      });
    }

    if (access.kind === "pending") return jsonResponse({ ok: true, destination: "/pending-approval" });
    if (access.kind === "rejected" || access.kind === "revoked") return jsonResponse({ ok: true, destination: "/membership-unavailable" });
    return jsonResponse({ ok: true, destination: "/access-denied" });
  }

  // Verify the link with a client that cannot write cookies. Auth rejects an
  // expired, revoked, or tampered token, and getUser asks Auth about the result
  // instead of trusting the token contents.
  const transient = createSupabaseEmailAuthClient();
  const { error: linkError } = await transient.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (linkError) {
    return jsonResponse({ ok: false, message: LINK_REJECTED_MESSAGE }, 401);
  }

  const { data: userData, error: userError } = await transient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse(
      { ok: false, message: "The secure session could not be verified." },
      401,
    );
  }

  if (invitationToken && !userData.user.email_confirmed_at) {
    return jsonResponse(
      { ok: false, message: "Verify the invited email address first." },
      401,
    );
  }

  if (
    invitationToken &&
    !(await isInvitationUsable(transient, invitationToken))
  ) {
    return jsonResponse(
      { ok: false, message: INVITATION_REJECTED_MESSAGE },
      400,
    );
  }

  // Every check passed. Now, and only now, replace the browser session.
  const supabase = await createSupabaseServerClient();
  const { data: savedSession, error: saveError } =
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

  if (saveError || !savedSession.session) {
    return jsonResponse(
      { ok: false, message: "The secure session could not be saved." },
      401,
    );
  }

  if (invitationToken) {
    await setInvitationCookie(invitationToken);
    return jsonResponse({ ok: true, destination: "/accept-invitation" });
  }

  if (flow === "recovery") {
    return jsonResponse({ ok: true });
  }

  const access = await resolveMembershipAccess(supabase);
  if (access.kind === "active") {
    const requestedNext = next ?? new URL(request.url).searchParams.get("next");
    return jsonResponse({
      ok: true,
      destination: resolvePostLoginDestination({
        role: access.profile.role,
        requestedNext,
      }),
    });
  }

  if (access.kind === "pending") return jsonResponse({ ok: true, destination: "/pending-approval" });
  if (access.kind === "rejected" || access.kind === "revoked") return jsonResponse({ ok: true, destination: "/membership-unavailable" });
  if (access.kind === "profile-missing") return jsonResponse({ ok: true, destination: "/access-denied" });

  return jsonResponse({ ok: true });
}
