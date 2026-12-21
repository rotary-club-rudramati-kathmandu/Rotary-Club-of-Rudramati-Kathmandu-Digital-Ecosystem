import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getAuthCallbackDestination,
  getAuthCallbackFailureMessage,
  getImplicitAuthSessionFromHash,
} from "../lib/auth-callback.ts";
import {
  getReissueInvitationEmailFlow,
  isInvitationEmailDeliveryEnabled,
  sendInvitationAuthEmail,
} from "../lib/invitation-email.ts";

function createAuthMock() {
  const calls = [];

  return {
    calls,
    auth: {
      admin: {
        async inviteUserByEmail(email, options) {
          calls.push({ method: "invite", email, options });
          return { data: { user: { id: "fixture-user" } }, error: null };
        },
      },
      async signInWithOtp(credentials) {
        calls.push({ method: "magiclink", credentials });
        return { error: null };
      },
    },
  };
}

test("invitation email delivery requires the explicit opt-in flag", () => {
  const previous = process.env.EMAIL_DELIVERY_ENABLED;
  try {
    delete process.env.EMAIL_DELIVERY_ENABLED;
    assert.equal(isInvitationEmailDeliveryEnabled(), false);
    process.env.EMAIL_DELIVERY_ENABLED = "true";
    assert.equal(isInvitationEmailDeliveryEnabled(), true);
    process.env.EMAIL_DELIVERY_ENABLED = "false";
    assert.equal(isInvitationEmailDeliveryEnabled(), false);
  } finally {
    if (previous === undefined) {
      delete process.env.EMAIL_DELIVERY_ENABLED;
    } else {
      process.env.EMAIL_DELIVERY_ENABLED = previous;
    }
  }
});

test("initial invitations use Supabase's invite email flow", async () => {
  const { auth, calls } = createAuthMock();
  const accepted = await sendInvitationAuthEmail(
    auth,
    "invite",
    "member@example.invalid",
    "http://127.0.0.1:3001/auth/callback?invitation=fixture",
  );

  assert.equal(accepted, true);
  assert.deepEqual(calls, [
    {
      method: "invite",
      email: "member@example.invalid",
      options: {
        redirectTo: "http://127.0.0.1:3001/auth/callback?invitation=fixture",
      },
    },
  ]);
});

test("confirmed-user reissues send a non-creating magic link, not recovery", async () => {
  const { auth, calls } = createAuthMock();
  const flow = getReissueInvitationEmailFlow(true);
  const redirectTo =
    "http://127.0.0.1:3001/auth/callback?invitation=fixture";
  const accepted = await sendInvitationAuthEmail(
    auth,
    flow,
    "member@example.invalid",
    redirectTo,
  );

  assert.equal(accepted, true);
  assert.deepEqual(calls, [
    {
      method: "magiclink",
      credentials: {
        email: "member@example.invalid",
        options: {
          emailRedirectTo: redirectTo,
          shouldCreateUser: false,
        },
      },
    },
  ]);
});

test("unconfirmed-user reissues are blocked for manual review", () => {
  assert.equal(getReissueInvitationEmailFlow(false), null);
});

test("invite and magic-link sessions route through invitation acceptance", () => {
  for (const type of ["invite", "magiclink"]) {
    const session = getImplicitAuthSessionFromHash(
      `#access_token=access-fixture&refresh_token=refresh-fixture&type=${type}`,
    );

    assert.equal(session?.type, type);
    assert.equal(session?.accessToken, "access-fixture");
    assert.equal(session?.refreshToken, "refresh-fixture");
    assert.equal(
      getAuthCallbackDestination(true, null),
      "/accept-invitation",
    );
  }
});

test("a rejected link explains itself before any session is attempted", () => {
  assert.match(
    String(
      getAuthCallbackFailureMessage(
        "http://127.0.0.1:3001/auth/callback#error=access_denied&error_code=otp_expired",
      ),
    ),
    /expired/i,
  );
  assert.match(
    String(
      getAuthCallbackFailureMessage(
        "http://127.0.0.1:3001/auth/callback?error=access_denied",
      ),
    ),
    /no longer valid/i,
  );
  assert.match(
    String(
      getAuthCallbackFailureMessage(
        "http://127.0.0.1:3001/auth/callback#error=unexpected_failure",
      ),
    ),
    /could not be verified/i,
  );
  assert.equal(
    getAuthCallbackFailureMessage("http://127.0.0.1:3001/auth/callback"),
    null,
  );
});

test("link types the app does not start a session for are ignored", () => {
  assert.equal(
    getImplicitAuthSessionFromHash(
      "#access_token=access-fixture&refresh_token=refresh-fixture&type=signup",
    ),
    null,
  );
  assert.equal(getImplicitAuthSessionFromHash("#type=invite"), null);
  assert.equal(getImplicitAuthSessionFromHash(""), null);
});

test("recovery links carry their tokens to the server and stay on reset-password", () => {
  const session = getImplicitAuthSessionFromHash(
    "#access_token=access-fixture&refresh_token=refresh-fixture&type=recovery",
  );

  assert.equal(session?.type, "recovery");
  assert.equal(session?.accessToken, "access-fixture");
  assert.equal(
    getAuthCallbackDestination(false, "recovery"),
    "/reset-password",
  );
  assert.equal(
    getAuthCallbackDestination(true, "recovery"),
    "/accept-invitation",
  );
});
