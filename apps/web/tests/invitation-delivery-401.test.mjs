import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { mock, test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;
const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: EMPTY_MODULE, shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      return { url: web(`${specifier.slice(2)}.ts`), shortCircuit: true };
    }
    if (
      specifier.startsWith(".") &&
      (context.parentURL?.startsWith(sharedRoot.href) ||
        context.parentURL?.startsWith(webRoot.href)) &&
      !/\.[a-z]+$/i.test(specifier)
    ) {
      for (const candidate of [`${specifier}.ts`, `${specifier}/index.ts`]) {
        const url = new URL(candidate, context.parentURL);
        if (existsSync(fileURLToPath(url))) {
          return { url: url.href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const INVITATION_ID = "00000000-0000-4000-8000-000000000911";
const INVALID_SECRET = "invitation-secret-token-must-not-leak";

const state = {};
function resetState() {
  state.env = "true";
  state.rpcResult = { data: null, error: null };
  state.inviteResult = { data: { user: { id: "user-1" } }, error: null };
  state.calls = { rpc: [], invite: [], magiclink: [] };
}
resetState();

mock.module(web("lib/supabase/email-auth.ts"), {
  namedExports: {
    createSupabaseEmailAuthClient: () => ({
      auth: {
        signInWithOtp: async (credentials) => {
          state.calls.magiclink.push(credentials);
          return { error: null };
        },
      },
    }),
  },
});

const { prepareInvitationDelivery } = await import(web("lib/invitation-email.ts"));
const { deliverInvitation, recordInvitationDeliveryFailure } = await import(
  web("lib/invitations.ts")
);

function admin() {
  return {
    rpc: async (name, params) => {
      state.calls.rpc.push({ name, params });
      return state.rpcResult;
    },
    auth: {
      admin: {
        inviteUserByEmail: async (email, options) => {
          state.calls.invite.push({ email, options });
          return state.inviteResult;
        },
      },
    },
  };
}

test.beforeEach(() => {
  resetState();
  const previous = process.env.EMAIL_DELIVERY_ENABLED;
  process.env.EMAIL_DELIVERY_ENABLED = state.env;
  test.after(() => {
    if (previous === undefined) delete process.env.EMAIL_DELIVERY_ENABLED;
    else process.env.EMAIL_DELIVERY_ENABLED = previous;
  });
});

test("a 401 from find_auth_user_id is reported as an account-check failure without exposing details", async () => {
  state.rpcResult = {
    data: null,
    error: { code: "401", message: "JWT rejected" },
  };
  const plan = await prepareInvitationDelivery(admin(), "invitee@example.invalid");
  assert.equal(plan.flow, null);
  assert.match(plan.error, /could not be checked/i);
  assert.equal(plan.error.includes("JWT"), false);
  assert.equal(plan.error.includes(INVALID_SECRET), false);
});

test("invalid invitation addresses fail before any provider call or token leak", async () => {
  process.env.EMAIL_DELIVERY_ENABLED = "true";
  const result = await deliverInvitation(
    admin(),
    INVITATION_ID,
    "not-an-email",
    `https://club.example.org/auth/callback?invitation=${INVALID_SECRET}`,
  );
  assert.match(result.error, /email address is not valid/i);
  assert.equal(state.calls.invite.length, 0);
  assert.equal(state.calls.magiclink.length, 0);
  assert.equal(result.error.includes(INVALID_SECRET), false);
});

test("provider failure with a 401 status-update error reports that delivery state could not be updated", async () => {
  process.env.EMAIL_DELIVERY_ENABLED = "true";
  state.inviteResult = { data: null, error: { message: "provider failure" } };
  state.rpcResult = { data: null, error: { code: "401", message: "JWT rejected" } };
  const result = await deliverInvitation(
    admin(),
    INVITATION_ID,
    "invitee@example.invalid",
    `https://club.example.org/auth/callback?invitation=${INVALID_SECRET}`,
  );
  assert.match(result.error, /delivery failed and its status could not be updated/i);
  assert.equal(state.calls.invite.length, 1);
  assert.equal(state.calls.rpc[0].params.p_sent, false);
  assert.equal(result.error.includes(INVALID_SECRET), false);
  assert.equal(result.error.includes("JWT"), false);
});

test("provider acceptance with a 401 status-update error never reports success", async () => {
  process.env.EMAIL_DELIVERY_ENABLED = "true";
  state.rpcResult = { data: null, error: { code: "401", message: "JWT rejected" } };
  const result = await deliverInvitation(
    admin(),
    INVITATION_ID,
    "invitee@example.invalid",
    `https://club.example.org/auth/callback?invitation=${INVALID_SECRET}`,
  );
  assert.match(result.error, /accepted by the provider, but delivery state could not be recorded/i);
  assert.equal(state.calls.invite.length, 1);
  assert.equal(result.error.includes(INVALID_SECRET), false);
});

test("disabled invitation delivery records failure and does not call Supabase Auth", async () => {
  process.env.EMAIL_DELIVERY_ENABLED = "false";
  const result = await deliverInvitation(
    admin(),
    INVITATION_ID,
    "invitee@example.invalid",
    `https://club.example.org/auth/callback?invitation=${INVALID_SECRET}`,
  );
  assert.match(result.error, /delivery is not enabled/i);
  assert.equal(state.calls.invite.length, 0);
  assert.equal(state.calls.magiclink.length, 0);
  assert.deepEqual(state.calls.rpc[0], {
    name: "set_invitation_delivery_status",
    params: { p_invitation_id: INVITATION_ID, p_sent: false },
  });
});

test("recordInvitationDeliveryFailure handles a 401 safely without returning raw RPC details", async () => {
  state.rpcResult = { data: null, error: { code: "401", message: "JWT rejected" } };
  const result = await recordInvitationDeliveryFailure(admin(), INVITATION_ID);
  assert.match(result.error, /status could not be updated/i);
  assert.equal(result.error.includes("JWT"), false);
});
