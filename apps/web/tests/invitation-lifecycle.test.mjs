import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isServiceRoleAuthFailure,
  prepareInvitationDelivery,
  SERVICE_ROLE_AUTH_FAILURE_MESSAGE,
} from "../lib/invitation-email.ts";
import { getAuthCallbackFailureMessage } from "../lib/auth-callback.ts";
import {
  INVITATION_COOKIE_MAX_AGE_SECONDS,
  INVITATION_COOKIE_NAME,
  INVITATION_COOKIE_PATH,
  expiredInvitationCookieOptions,
  invitationCookieOptions,
} from "../lib/invitation-cookie.ts";


function createAdmin({
  userId = null,
  rpcError = null,
  user = null,
  userError = null,
} = {}) {
  const calls = { deleted: [] };

  return {
    calls,
    rpc: async () => ({ data: userId, error: rpcError }),
    auth: {
      admin: {
        getUserById: async () => ({ data: { user }, error: userError }),
      },
    },
  };
}


const email = "member@example.invalid";
const userId = "3f1c2a9e-0000-4000-8000-000000000001";

test("an unknown email uses Supabase's invite email", async () => {
  const admin = createAdmin();
  const plan = await prepareInvitationDelivery(admin, email);

  assert.deepEqual(plan, { flow: "invite", error: null });
  assert.deepEqual(admin.calls.deleted, []);
});

test("a confirmed account uses a non-creating magic link", async () => {
  const admin = createAdmin({
    userId,
    user: { email, email_confirmed_at: "2026-01-01T00:00:00Z" },
  });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.deepEqual(plan, { flow: "magiclink", error: null });
  assert.deepEqual(admin.calls.deleted, []);
});


test("an unconfirmed account is preserved and requires manual review", async () => {
  const admin = createAdmin({
    userId,
    user: { email, email_confirmed_at: null },
  });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.equal(plan.flow, null);
  assert.match(plan.error, /unconfirmed account already exists/i);
  assert.deepEqual(admin.calls.deleted, []);
});


test("an email mismatch is refused without deleting an account", async () => {
  const admin = createAdmin({
    userId,
    user: { email: "someone-else@example.invalid", email_confirmed_at: null },
  });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.equal(plan.flow, null);
  assert.match(plan.error, /verified safely/);
  assert.deepEqual(admin.calls.deleted, []);
});

test("an account lookup failure is reported", async () => {
  const admin = createAdmin({ rpcError: { message: "rpc failed" } });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.equal(plan.flow, null);
  assert.match(plan.error, /could not be checked/);
});

test("a service-role JWT authentication failure is reported without key material", async () => {
  for (const error of [
    { code: "PGRST301", message: "Invalid JWT" },
    { status: 401, message: "Unauthorized" },
  ]) {
    assert.equal(isServiceRoleAuthFailure(error), true);
    const plan = await prepareInvitationDelivery(
      createAdmin({ rpcError: error }),
      email,
    );
    assert.deepEqual(plan, { flow: null, error: SERVICE_ROLE_AUTH_FAILURE_MESSAGE });
  }

  assert.equal(isServiceRoleAuthFailure({ message: "rpc failed" }), false);
  assert.equal(isServiceRoleAuthFailure(null), false);
});

test("an invalid user identifier is reported", async () => {
  const admin = createAdmin({ userId: "not-a-uuid" });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.equal(plan.flow, null);
  assert.match(plan.error, /invalid user identifier/);
});


test("an unconfirmed account is never deleted during invitation preparation", async () => {
  const admin = createAdmin({
    userId,
    user: { email, email_confirmed_at: null },
  });
  const plan = await prepareInvitationDelivery(admin, email);

  assert.equal(plan.flow, null);
  assert.deepEqual(admin.calls.deleted, []);
});


test("an expired or rejected link is explained before a session is attempted", () => {
  assert.match(
    getAuthCallbackFailureMessage(
      "https://example.org/auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid",
    ),
    /expired/,
  );
  assert.match(
    getAuthCallbackFailureMessage(
      "https://example.org/auth/callback?error=access_denied",
    ),
    /no longer valid/,
  );
  assert.equal(
    getAuthCallbackFailureMessage(
      "https://example.org/auth/callback#access_token=a&refresh_token=b&type=invite",
    ),
    null,
  );
});

test("the invitation cookie is HttpOnly, strict, scoped and lasts one hour", () => {
  const options = invitationCookieOptions();

  assert.equal(INVITATION_COOKIE_NAME, "rotary_invitation");
  assert.equal(INVITATION_COOKIE_PATH, "/accept-invitation");
  assert.equal(INVITATION_COOKIE_MAX_AGE_SECONDS, 3600);
  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, "strict");
  assert.equal(options.path, "/accept-invitation");
  assert.equal(options.maxAge, 3600);

  const expired = expiredInvitationCookieOptions();
  assert.equal(expired.path, "/accept-invitation");
  assert.equal(expired.maxAge, 0);
  assert.ok(expired.expires instanceof Date);
});
