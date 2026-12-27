import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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
  load(url, context, nextLoad) {
    if (url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const INVITATION_ID = "00000000-0000-4000-8000-000000000801";
const RECIPIENT = "invitee@example.invalid";
const REDIRECT_URL =
  "https://club.example.org/auth/callback?invitation=fixture-token";

const state = {};

function resetState() {
  state.calls = { invite: [], magiclink: [], rpc: [] };
  state.inviteResult = { data: { user: { id: "fixture-user" } }, error: null };
  state.inviteThrows = null;
  state.magiclinkResult = { error: null };
  state.rpcResults = {};
  state.emailAuthClient = {
    auth: {
      async signInWithOtp(credentials) {
        state.calls.magiclink.push(credentials);
        return state.magiclinkResult;
      },
    },
  };
}

resetState();

function createAdmin() {
  return {
    auth: {
      admin: {
        async inviteUserByEmail(email, options) {
          state.calls.invite.push({ email, options });
          if (state.inviteThrows) {
            throw state.inviteThrows;
          }
          return state.inviteResult;
        },
      },
    },
    async rpc(name, params) {
      state.calls.rpc.push({ name, params });
      return state.rpcResults[name] ?? { data: null, error: null };
    },
  };
}

async function withDeliveryFlag(value, callback) {
  const previous = process.env.EMAIL_DELIVERY_ENABLED;
  if (value === undefined) {
    delete process.env.EMAIL_DELIVERY_ENABLED;
  } else {
    process.env.EMAIL_DELIVERY_ENABLED = value;
  }

  try {
    return await callback();
  } finally {
    if (previous === undefined) {
      delete process.env.EMAIL_DELIVERY_ENABLED;
    } else {
      process.env.EMAIL_DELIVERY_ENABLED = previous;
    }
  }
}

mock.module(web("lib/supabase/email-auth.ts"), {
  namedExports: {
    createSupabaseEmailAuthClient: () => state.emailAuthClient,
  },
});

const { deliverInvitation, recordInvitationDeliveryFailure } = await import(
  web("lib/invitations.ts")
);
const { buildInvitationRedirectUrl } = await import(
  web("lib/invitation-token.ts")
);
const { membershipInvitationTemplate } = await import(
  web("lib/email/templates/index.ts")
);

const DISABLED_MESSAGE =
  "Invitation email delivery is not enabled for this environment. The invitation is saved and can be reissued after delivery is enabled.";
const GENERIC_FAILURE_MESSAGE =
  "The invitation email could not be delivered. The invitation remains available to reissue. No existing Auth account was deleted.";

test("disabled delivery records a failed status and never calls Supabase Auth", async () => {
  resetState();
  const admin = createAdmin();

  const result = await withDeliveryFlag("false", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, { error: DISABLED_MESSAGE });
  assert.deepEqual(state.calls.invite, []);
  assert.deepEqual(state.calls.magiclink, []);
  assert.deepEqual(state.calls.rpc, [
    {
      name: "set_invitation_delivery_status",
      params: { p_invitation_id: INVITATION_ID, p_sent: false },
    },
  ]);
});

test("enabled delivery sends the invite with the exact recipient and callback URL", async () => {
  resetState();
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, { error: null });
  assert.deepEqual(state.calls.invite, [
    { email: RECIPIENT, options: { redirectTo: REDIRECT_URL } },
  ]);
  assert.deepEqual(state.calls.magiclink, []);
  assert.deepEqual(state.calls.rpc, [
    {
      name: "set_invitation_delivery_status",
      params: { p_invitation_id: INVITATION_ID, p_sent: true },
    },
  ]);
});

test("confirmed-account reissues use a non-creating magic link and mark sent", async () => {
  resetState();
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "magiclink",
    ),
  );

  assert.deepEqual(result, { error: null });
  assert.deepEqual(state.calls.invite, []);
  assert.deepEqual(state.calls.magiclink, [
    {
      email: RECIPIENT,
      options: {
        emailRedirectTo: REDIRECT_URL,
        shouldCreateUser: false,
      },
    },
  ]);
  assert.deepEqual(state.calls.rpc, [
    {
      name: "set_invitation_delivery_status",
      params: { p_invitation_id: INVITATION_ID, p_sent: true },
    },
  ]);
});

test("a Supabase Auth rejection records failed status with a safe message", async () => {
  resetState();
  state.inviteResult = {
    data: null,
    error: { message: "provider secret detail" },
  };
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, { error: GENERIC_FAILURE_MESSAGE });
  assert.equal(JSON.stringify(result).includes("provider secret detail"), false);
  assert.deepEqual(state.calls.rpc, [
    {
      name: "set_invitation_delivery_status",
      params: { p_invitation_id: INVITATION_ID, p_sent: false },
    },
  ]);
});

test("a thrown transport error records failed status without escaping", async () => {
  resetState();
  state.inviteThrows = new Error("network secret detail");
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, { error: GENERIC_FAILURE_MESSAGE });
  assert.equal(JSON.stringify(result).includes("network secret detail"), false);
  assert.equal(state.calls.rpc[0].params.p_sent, false);
});

test("an invalid recipient is rejected before any provider call", async () => {
  resetState();
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      "not-an-email",
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, {
    error:
      "The invitation email address is not valid. Correct the invitation before retrying.",
  });
  assert.deepEqual(state.calls.invite, []);
  assert.deepEqual(state.calls.magiclink, []);
  assert.equal(state.calls.rpc.length, 1);
  assert.equal(state.calls.rpc[0].params.p_sent, false);
});

test("a failed status update after provider acceptance warns against retrying", async () => {
  resetState();
  state.rpcResults.set_invitation_delivery_status = {
    data: null,
    error: { message: "update failed" },
  };
  const admin = createAdmin();

  const result = await withDeliveryFlag("true", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, {
    error:
      "The invitation email was accepted by the provider, but delivery state could not be recorded. Do not retry until the invitation is reviewed.",
  });
  assert.equal(state.calls.invite.length, 1);
});

test("a failed status update while disabled is reported clearly", async () => {
  resetState();
  state.rpcResults.set_invitation_delivery_status = {
    data: null,
    error: { message: "401 unauthorized" },
  };
  const admin = createAdmin();

  const result = await withDeliveryFlag("false", () =>
    deliverInvitation(
      admin,
      INVITATION_ID,
      RECIPIENT,
      REDIRECT_URL,
      "invite",
    ),
  );

  assert.deepEqual(result, {
    error:
      "Invitation delivery failed and its status could not be updated. Review the invitation in Supabase before retrying.",
  });
  assert.deepEqual(state.calls.invite, []);
});

test("a service-role authentication failure while recording status gives an actionable error", async () => {
  resetState();
  state.rpcResults.set_invitation_delivery_status = {
    data: null,
    error: { code: "PGRST301", message: "Invalid JWT" },
  };
  const admin = createAdmin();

  const result = await recordInvitationDeliveryFailure(admin, INVITATION_ID);

  assert.match(result.error, /system administrator/i);
  assert.match(result.error, /service-role/i);
  assert.doesNotMatch(result.error, /JWT|secret|key/i);
});

test("invitation redirect URLs target the auth callback with the token", async () => {
  assert.equal(
    buildInvitationRedirectUrl("https://club.example.org", "abc_-123"),
    "https://club.example.org/auth/callback?invitation=abc_-123",
  );
});

test("the branded invitation template renders recipient and accept URL variables", async () => {
  const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://club.example.org";

  try {
    const rendered = membershipInvitationTemplate({
      recipientEmail: "invitee@example.invalid",
      acceptUrl: REDIRECT_URL,
      expiresInDays: 7,
      invitedBy: "Club Admin",
    });

    assert.equal(
      rendered.subject,
      "Invitation to the Rotary Club of Rudramati Kathmandu member area",
    );
    assert.match(rendered.html, /You are invited to join the member area/);
    assert.match(rendered.html, /invitee@example\.invalid/);
    assert.match(
      rendered.html,
      /https:\/\/club\.example\.org\/auth\/callback\?invitation=fixture-token/,
    );
    assert.match(rendered.html, /#082447/i);
    assert.match(rendered.html, /#f7a81b/i);
    assert.match(rendered.html, /Club Admin/);
    assert.match(
      rendered.text,
      /Accept invitation: https:\/\/club\.example\.org\/auth\/callback\?invitation=fixture-token/,
    );
  } finally {
    if (previousSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
    }
  }
});
