import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mock, test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;
const nextModule = (name) =>
  pathToFileURL(
    realpathSync(fileURLToPath(web(`node_modules/next/${name}.js`))),
  ).href;

const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: EMPTY_MODULE, shortCircuit: true };
    }
    if (
      specifier === "next/cache" ||
      specifier === "next/headers" ||
      specifier === "next/navigation"
    ) {
      return {
        url: nextModule(specifier.slice("next/".length)),
        shortCircuit: true,
      };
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

const ACTOR_ID = "00000000-0000-4000-8000-000000000701";
const MEMBER_ID = "00000000-0000-4000-8000-000000000702";
const INVITATION_ID = "00000000-0000-4000-8000-000000000703";
const TOKEN = "reissue-token";
const TOKEN_HASH = "c".repeat(64);
const VALID_ORIGIN = "https://club.example.org";

const activeAccess = (role = "admin") => ({
  kind: "active",
  user: { id: ACTOR_ID, email: "admin@example.invalid" },
  profile: {
    id: ACTOR_ID,
    email: "admin@example.invalid",
    display_name: "Action Admin",
    role,
    status: "active",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    approved_at: "2026-12-02T00:00:00.000Z",
  },
});

const state = {};

function resetState() {
  state.access = activeAccess("admin");
  state.rpc = {};
  state.profileLoad = {
    data: { email: "target@example.invalid", display_name: "Target Member" },
    error: null,
  };
  state.invitationLoad = {
    data: {
      id: INVITATION_ID,
      email: "invitee@example.invalid",
      status: "pending",
      delivery_status: "sent",
      expires_at: "2026-12-31T00:00:00.000Z",
      created_at: "2026-12-01T00:00:00.000Z",
      delivered_at: "2026-12-01T00:00:00.000Z",
    },
    error: null,
  };
  state.profileUpdateResult = { error: null };
  state.prepare = { flow: "invite", error: null };
  state.delivery = { error: null };
  state.notificationResult = { ok: true };
  state.adminRecipients = [];
  state.adminThrows = false;
  state.calls = {
    rpc: [],
    loads: [],
    updates: [],
    admin: [],
    prepare: [],
    deliver: [],
    failure: [],
    notifications: [],
    adminAlerts: [],
    cookieSets: [],
    redirects: [],
    revalidate: [],
    redirectUrl: [],
    tokens: [],
  };
}

resetState();

function fakeSupabaseServer() {
  return {
    rpc: async (name, params) => {
      state.calls.rpc.push({ name, params });
      return state.rpc[name] ?? { data: null, error: null };
    },
    from: (table) => ({
      select: (columns) => ({
        eq: (column, value) => ({
          maybeSingle: async () => {
            state.calls.loads.push({ table, columns, column, value });
            if (table === "membership_invitations") {
              return state.invitationLoad;
            }
            return state.profileLoad;
          },
        }),
      }),
      update: (payload) => ({
        eq: async (column, value) => {
          state.calls.updates.push({ table, payload, column, value });
          return state.profileUpdateResult;
        },
      }),
    }),
  };
}

mock.module(nextModule("cache"), {
  namedExports: {
    revalidatePath: (path) => state.calls.revalidate.push(path),
  },
});

mock.module(nextModule("headers"), {
  namedExports: {
    cookies: async () => ({
      get: () => undefined,
      set: (options) => state.calls.cookieSets.push(options),
    }),
  },
});

mock.module(nextModule("navigation"), {
  namedExports: {
    redirect: (path) => {
      state.calls.redirects.push(path);
      throw new Error(`NEXT_REDIRECT:${path}`);
    },
  },
});

mock.module(web("lib/membership.ts"), {
  namedExports: {
    getMembershipAccess: async () => state.access,
  },
});

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => fakeSupabaseServer(),
  },
});

mock.module(web("lib/supabase/admin.ts"), {
  namedExports: {
    createSupabaseAdminClient: () => {
      if (state.adminThrows) {
        throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for administrative operations.");
      }
      const admin = { kind: "admin" };
      state.calls.admin.push(admin);
      return admin;
    },
  },
});

mock.module(web("lib/invitation-email.ts"), {
  namedExports: {
    prepareInvitationDelivery: async (admin, email) => {
      state.calls.prepare.push({ admin, email });
      return state.prepare;
    },
  },
});

mock.module(web("lib/invitations.ts"), {
  namedExports: {
    deliverInvitation: async (admin, id, email, redirectTo, flow) => {
      state.calls.deliver.push({ admin, id, email, redirectTo, flow });
      return state.delivery;
    },
    recordInvitationDeliveryFailure: async (admin, id) => {
      state.calls.failure.push({ admin, id });
      return { error: null };
    },
  },
});

mock.module(web("lib/invitation-token.ts"), {
  namedExports: {
    createInvitationToken: () => {
      state.calls.tokens.push("create");
      return { token: TOKEN, tokenHash: TOKEN_HASH };
    },
    hashInvitationToken: () => TOKEN_HASH,
    getSiteOrigin: () => VALID_ORIGIN,
    buildInvitationRedirectUrl: (origin, token) => {
      state.calls.redirectUrl.push({ origin, token });
      return `${origin}/auth/callback?invitation=${token}`;
    },
  },
});

mock.module(web("lib/email/workflow-notifications.ts"), {
  namedExports: {
    getAdminNotificationRecipients: () => state.adminRecipients,
    notifyInvitationDeliveryFailure: async (input) => {
      state.calls.adminAlerts.push(input);
      return { ok: true };
    },
    notifyMembershipDecision: async (input) => {
      state.calls.notifications.push(input);
      return state.notificationResult;
    },
  },
});

const actions = await import(web("app/actions/membership.ts"));

function form(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

function saveEnv() {
  const keys = [
    "NODE_ENV",
    "NEXT_PHASE",
    "NEXT_PUBLIC_SITE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
  ];
  return Object.fromEntries(
    keys.map((key) => [key, { present: key in process.env, value: process.env[key] }]),
  );
}

function restoreEnv(saved) {
  for (const [key, entry] of Object.entries(saved)) {
    if (entry.present) {
      process.env[key] = entry.value;
    } else {
      delete process.env[key];
    }
  }
}

async function withProductionSite(siteUrl, callback) {
  const saved = saveEnv();
  process.env.NODE_ENV = "production";
  delete process.env.NEXT_PHASE;
  process.env.NEXT_PUBLIC_SITE_URL = siteUrl;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only-service-role-placeholder";
  try {
    return await callback();
  } finally {
    restoreEnv(saved);
  }
}

test("createInvitationAction creates the invitation, sends to the normalized recipient and revalidates", async () => {
  resetState();
  state.rpc.create_membership_invitation = { data: INVITATION_ID, error: null };
  const before = Date.now();

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.createInvitationAction(
      {},
      form({ email: "  New.Member@Example.INVALID  " }),
    );
    assert.deepEqual(result, { message: "Invitation email sent." });
  });

  assert.equal(state.calls.rpc.length, 1);
  const [rpc] = state.calls.rpc;
  assert.equal(rpc.name, "create_membership_invitation");
  assert.equal(rpc.params.p_email, "new.member@example.invalid");
  assert.equal(rpc.params.p_token_hash, TOKEN_HASH);
  assert.ok(
    Date.parse(rpc.params.p_expires_at) >= before + 7 * 24 * 60 * 60 * 1000,
  );
  assert.deepEqual(state.calls.redirectUrl, [
    { origin: VALID_ORIGIN, token: TOKEN },
  ]);
  assert.deepEqual(state.calls.prepare, [
    { admin: { kind: "admin" }, email: "new.member@example.invalid" },
  ]);
  assert.deepEqual(state.calls.deliver, [
    {
      admin: { kind: "admin" },
      id: INVITATION_ID,
      email: "new.member@example.invalid",
      redirectTo: `${VALID_ORIGIN}/auth/callback?invitation=${TOKEN}`,
      flow: "invite",
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);
});

test("createInvitationAction rejects invalid recipients and duplicates before delivery", async () => {
  resetState();
  await withProductionSite(VALID_ORIGIN, async () => {
    const invalid = await actions.createInvitationAction(
      {},
      form({ email: "not-an-email" }),
    );
    assert.deepEqual(invalid, { error: "Enter a valid email address." });
  });
  assert.deepEqual(state.calls.rpc, []);
  assert.deepEqual(state.calls.prepare, []);
  assert.deepEqual(state.calls.deliver, []);

  resetState();
  state.rpc.create_membership_invitation = {
    data: null,
    error: { message: "invitation_already_pending" },
  };
  await withProductionSite(VALID_ORIGIN, async () => {
    const duplicate = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(duplicate, {
      error:
        "This email address already has a pending invitation. Reissue the existing invitation instead.",
    });
  });
  assert.equal(state.calls.rpc.length, 1);
  assert.equal(state.calls.prepare.length, 1);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.adminAlerts, []);
});

test("createInvitationAction blocks invitation creation on preflight failure and records delivery failures", async () => {
  resetState();
  state.prepare = {
    flow: null,
    error:
      "An unconfirmed account already exists for this email. It has not been deleted. Review or recover that account before sending another invitation.",
  };
  state.adminRecipients = ["admin@example.invalid"];

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(result, { error: state.prepare.error });
  });

  assert.deepEqual(state.calls.rpc, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.adminAlerts, []);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.revalidate, []);

  resetState();
  state.rpc.create_membership_invitation = { data: INVITATION_ID, error: null };
  state.delivery = {
    error:
      "Invitation email delivery is not enabled for this environment. The invitation is saved and can be reissued after delivery is enabled.",
  };
  state.adminRecipients = ["admin@example.invalid"];

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(result, { error: state.delivery.error });
  });

  assert.equal(state.calls.adminAlerts.length, 1);
  assert.deepEqual(state.calls.revalidate, []);
});

test("createInvitationAction checks server configuration before creating an invitation", async () => {
  resetState();
  const saved = saveEnv();
  try {
    process.env.NODE_ENV = "production";
    delete process.env.NEXT_PHASE;
    process.env.NEXT_PUBLIC_SITE_URL = VALID_ORIGIN;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const missingKey = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(missingKey, {
      error: "Server-side invitation delivery is not configured.",
    });
    assert.deepEqual(state.calls.rpc, []);

    process.env.SUPABASE_SERVICE_ROLE_KEY =
      "test-only-service-role-placeholder";
    delete process.env.NEXT_PUBLIC_SITE_URL;

    const badOrigin = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(badOrigin, {
      error:
        "The public site URL is not configured correctly. Contact the system administrator.",
    });
    assert.deepEqual(state.calls.rpc, []);
  } finally {
    restoreEnv(saved);
  }
});

test("createInvitationAction reports service-role authentication failure without creating an invitation", async () => {
  resetState();
  state.prepare = {
    flow: null,
    error:
      "The invitation service could not authenticate with the database. Contact the system administrator to check the server Supabase service-role configuration. No invitation email was sent.",
  };

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.createInvitationAction(
      {},
      form({ email: "new.member@example.invalid" }),
    );
    assert.deepEqual(result, { error: state.prepare.error });
    assert.match(result.error, /system administrator/i);
    assert.match(result.error, /service-role/i);
    assert.doesNotMatch(result.error, /TOKEN|SECRET|KEY=/i);
  });

  assert.deepEqual(state.calls.rpc, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.adminAlerts, []);
  assert.deepEqual(state.calls.revalidate, []);
});

test("invitation actions report admin client misconfiguration without creating or rotating an invitation", async () => {
  const expected = {
    error:
      "Server-side invitation delivery is misconfigured. Ask a system administrator to check the Supabase project URL and service role key.",
  };

  resetState();
  state.adminThrows = true;
  await withProductionSite(VALID_ORIGIN, async () => {
    assert.deepEqual(
      await actions.createInvitationAction(
        {},
        form({ email: "new.member@example.invalid" }),
      ),
      expected,
    );
    assert.deepEqual(
      await actions.reissueInvitationAction({}, form({ invitationId: INVITATION_ID })),
      expected,
    );
  });

  assert.deepEqual(state.calls.rpc, []);
  assert.deepEqual(state.calls.prepare, []);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.revalidate, []);
});

test("membership decision actions reject callers without an active administrator profile", async () => {
  const cases = [
    ["createInvitationAction", { email: "new.member@example.invalid" }],
    ["decideMembershipAction", { memberId: MEMBER_ID, decision: "approved" }],
    ["revokeMemberAction", { memberId: MEMBER_ID }],
    ["revokeInvitationAction", { invitationId: INVITATION_ID }],
  ];

  for (const access of [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ACTOR_ID } },
    { kind: "pending", profile: { role: "member" } },
    { kind: "rejected", profile: { role: "admin" } },
    { kind: "revoked", profile: { role: "admin" } },
    activeAccess("member"),
  ]) {
    resetState();
    state.access = access;
    for (const [actionName, entries] of cases) {
      const result = await actions[actionName]({}, form(entries));
      assert.deepEqual(result, {
        error: "Administrator access is required.",
      });
    }
    assert.deepEqual(state.calls.rpc, []);
    assert.deepEqual(state.calls.notifications, []);
    assert.deepEqual(state.calls.revalidate, []);
  }
});

test("decideMembershipAction approves and rejects members with persisted RPC decisions", async () => {
  resetState();
  const approved = await actions.decideMembershipAction(
    {},
    form({
      memberId: MEMBER_ID,
      decision: "approved",
      reason: " Verified by committee ",
    }),
  );
  assert.deepEqual(approved, { message: "Membership approved." });
  assert.deepEqual(state.calls.rpc, [
    {
      name: "decide_membership",
      params: {
        p_member_id: MEMBER_ID,
        p_decision: "approved",
        p_reason: "Verified by committee",
      },
    },
  ]);
  assert.deepEqual(state.calls.notifications, [
    {
      email: "target@example.invalid",
      displayName: "Target Member",
      decision: "approved",
      dedupeContext: MEMBER_ID,
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  const rejected = await actions.decideMembershipAction(
    {},
    form({ memberId: MEMBER_ID, decision: "rejected" }),
  );
  assert.deepEqual(rejected, { message: "Membership declined." });
  assert.deepEqual(state.calls.rpc, [
    {
      name: "decide_membership",
      params: {
        p_member_id: MEMBER_ID,
        p_decision: "rejected",
        p_reason: undefined,
      },
    },
  ]);
  assert.equal(state.calls.notifications[0].decision, "rejected");
});

test("decideMembershipAction validates input and maps database errors safely", async () => {
  resetState();
  const invalid = await actions.decideMembershipAction(
    {},
    form({ memberId: "not-a-uuid", decision: "approved" }),
  );
  assert.deepEqual(invalid, { error: "Choose a valid membership decision." });
  assert.deepEqual(state.calls.rpc, []);

  resetState();
  state.rpc.decide_membership = {
    data: null,
    error: { message: "self_approval_forbidden secret-detail" },
  };
  const mapped = await actions.decideMembershipAction(
    {},
    form({ memberId: MEMBER_ID, decision: "approved" }),
  );
  assert.deepEqual(mapped, {
    error: "You cannot approve or reject your own membership.",
  });
  assert.equal(JSON.stringify(mapped).includes("secret-detail"), false);
  assert.deepEqual(state.calls.notifications, []);
  assert.deepEqual(state.calls.revalidate, []);
});

test("decideMembershipAction reports notification and profile lookup issues without undoing the decision", async () => {
  resetState();
  state.notificationResult = { ok: false };
  const failedNotification = await actions.decideMembershipAction(
    {},
    form({ memberId: MEMBER_ID, decision: "approved" }),
  );
  assert.deepEqual(failedNotification, {
    message:
      "Membership approved. The member notification could not be sent; review delivery logs.",
  });
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  state.profileLoad = { data: null, error: { message: "not visible" } };
  const missingProfile = await actions.decideMembershipAction(
    {},
    form({ memberId: MEMBER_ID, decision: "approved" }),
  );
  assert.deepEqual(missingProfile, {
    message:
      "Membership approved. The member's notification details could not be loaded; review the member record.",
  });
  assert.deepEqual(state.calls.notifications, []);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);
});

test("revokeMemberAction revokes through decide_membership and notifies", async () => {
  resetState();
  const result = await actions.revokeMemberAction(
    {},
    form({ memberId: MEMBER_ID }),
  );
  assert.deepEqual(result, { message: "Membership access revoked." });
  assert.deepEqual(state.calls.rpc, [
    {
      name: "decide_membership",
      params: { p_member_id: MEMBER_ID, p_decision: "revoked" },
    },
  ]);
  assert.deepEqual(state.calls.notifications, [
    {
      email: "target@example.invalid",
      displayName: "Target Member",
      decision: "revoked",
      dedupeContext: MEMBER_ID,
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  const invalid = await actions.revokeMemberAction(
    {},
    form({ memberId: "invalid" }),
  );
  assert.deepEqual(invalid, { error: "Choose a valid member." });
  assert.deepEqual(state.calls.rpc, []);
});

test("revokeInvitationAction revokes through RPC and maps errors safely", async () => {
  resetState();
  const revoked = await actions.revokeInvitationAction(
    {},
    form({ invitationId: INVITATION_ID }),
  );
  assert.deepEqual(revoked, { message: "Invitation revoked." });
  assert.deepEqual(state.calls.rpc, [
    {
      name: "revoke_membership_invitation",
      params: { p_invitation_id: INVITATION_ID },
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  const invalid = await actions.revokeInvitationAction(
    {},
    form({ invitationId: "bad-id" }),
  );
  assert.deepEqual(invalid, { error: "Choose a valid invitation." });

  resetState();
  state.rpc.revoke_membership_invitation = {
    data: null,
    error: { message: "invitation_not_revocable" },
  };
  const mapped = await actions.revokeInvitationAction(
    {},
    form({ invitationId: INVITATION_ID }),
  );
  assert.deepEqual(mapped, {
    error: "This invitation can no longer be changed.",
  });
  assert.deepEqual(state.calls.revalidate, []);
});

test("reissueInvitationAction rotates the token and delivers a new email", async () => {
  resetState();
  const before = Date.now();
  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.reissueInvitationAction(
      {},
      form({ invitationId: INVITATION_ID }),
    );
    assert.deepEqual(result, {
      message: "A new invitation email was sent.",
    });
  });

  assert.ok(state.calls.loads.some((load) =>
    load.table === "membership_invitations" && load.value === INVITATION_ID
  ));
  assert.equal(state.calls.rpc.length, 1);
  const [rpc] = state.calls.rpc;
  assert.equal(rpc.name, "reissue_membership_invitation");
  assert.equal(rpc.params.p_invitation_id, INVITATION_ID);
  assert.equal(rpc.params.p_token_hash, TOKEN_HASH);
  assert.ok(Date.parse(rpc.params.p_expires_at) >= before + 7 * 24 * 60 * 60 * 1000);
  assert.deepEqual(state.calls.redirectUrl, [
    { origin: VALID_ORIGIN, token: TOKEN },
  ]);
  assert.deepEqual(state.calls.deliver, [
    {
      admin: { kind: "admin" },
      id: INVITATION_ID,
      email: "invitee@example.invalid",
      redirectTo: `${VALID_ORIGIN}/auth/callback?invitation=${TOKEN}`,
      flow: "invite",
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);
});

test("reissueInvitationAction refuses accepted and revoked invitations before rotating", async () => {
  for (const status of ["accepted", "revoked"]) {
    resetState();
    state.invitationLoad.data = {
      ...state.invitationLoad.data,
      status,
    };
    await withProductionSite(VALID_ORIGIN, async () => {
      const result = await actions.reissueInvitationAction(
        {},
        form({ invitationId: INVITATION_ID }),
      );
      assert.deepEqual(result, {
        error: "This invitation can no longer be reissued.",
      });
    });
    assert.deepEqual(state.calls.rpc, []);
    assert.deepEqual(state.calls.deliver, []);
    assert.deepEqual(state.calls.revalidate, []);
  }
});

test("reissueInvitationAction maps cooldown errors without attempting delivery", async () => {
  resetState();
  state.rpc.reissue_membership_invitation = {
    data: null,
    error: { message: "invitation_reissue_cooldown" },
  };
  state.adminRecipients = ["admin@example.invalid"];

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await actions.reissueInvitationAction(
      {},
      form({ invitationId: INVITATION_ID }),
    );
    assert.deepEqual(result, {
      error:
        "This invitation was reissued recently. Please wait five minutes before requesting another link.",
    });
  });

  assert.equal(state.calls.rpc.length, 1);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.adminAlerts, []);
  assert.deepEqual(state.calls.revalidate, []);

  resetState();
  const invalid = await actions.reissueInvitationAction(
    {},
    form({ invitationId: "not-a-uuid" }),
  );
  assert.deepEqual(invalid, { error: "Choose a valid invitation." });
  assert.deepEqual(state.calls.rpc, []);
});

test("role management actions require an active Super Admin", async () => {
  const cases = [
    ["grantAdminRoleAction", { memberId: MEMBER_ID }],
    ["revokeAdminRoleAction", { memberId: MEMBER_ID }],
    ["transferSuperAdminAction", { memberId: MEMBER_ID }],
  ];

  for (const access of [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ACTOR_ID } },
    { kind: "pending", profile: { role: "admin" } },
    { kind: "rejected", profile: { role: "super_admin" } },
    { kind: "revoked", profile: { role: "super_admin" } },
    activeAccess("admin"),
    activeAccess("member"),
  ]) {
    resetState();
    state.access = access;
    for (const [actionName, entries] of cases) {
      const result = await actions[actionName]({}, form(entries));
      assert.deepEqual(result, {
        error: "Super Admin access is required.",
      });
    }
    assert.deepEqual(state.calls.rpc, []);
    assert.deepEqual(state.calls.revalidate, []);
  }
});

test("Super Admin can grant and revoke administrator roles through RPCs", async () => {
  resetState();
  state.access = activeAccess("super_admin");
  const granted = await actions.grantAdminRoleAction(
    {},
    form({ memberId: MEMBER_ID }),
  );
  assert.deepEqual(granted, { message: "Administrator role granted." });
  assert.deepEqual(state.calls.rpc, [
    { name: "grant_admin_role", params: { p_member_id: MEMBER_ID } },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  state.access = activeAccess("super_admin");
  const revoked = await actions.revokeAdminRoleAction(
    {},
    form({ memberId: MEMBER_ID }),
  );
  assert.deepEqual(revoked, { message: "Administrator role revoked." });
  assert.deepEqual(state.calls.rpc, [
    { name: "revoke_admin_role", params: { p_member_id: MEMBER_ID } },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  state.access = activeAccess("super_admin");
  const invalid = await actions.grantAdminRoleAction(
    {},
    form({ memberId: "bad-id" }),
  );
  assert.deepEqual(invalid, { error: "Choose a valid active member." });
  assert.deepEqual(state.calls.rpc, []);
});

test("Super Admin transfer calls transfer_super_admin, revalidates and redirects", async () => {
  resetState();
  state.access = activeAccess("super_admin");

  await assert.rejects(
    () =>
      actions.transferSuperAdminAction(
        {},
        form({ memberId: MEMBER_ID }),
      ),
    /NEXT_REDIRECT:\/member/,
  );

  assert.deepEqual(state.calls.rpc, [
    {
      name: "transfer_super_admin",
      params: { p_new_super_admin_id: MEMBER_ID },
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);
  assert.deepEqual(state.calls.redirects, ["/member"]);

  resetState();
  state.access = activeAccess("super_admin");
  const invalid = await actions.transferSuperAdminAction(
    {},
    form({ memberId: "bad-id" }),
  );
  assert.deepEqual(invalid, { error: "Choose an active administrator." });
  assert.deepEqual(state.calls.rpc, []);
});

test("updateProfileAction requires an active membership and updates only the caller row", async () => {
  for (const access of [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ACTOR_ID } },
    { kind: "pending", profile: { role: "member" } },
    { kind: "rejected", profile: { role: "member" } },
    { kind: "revoked", profile: { role: "member" } },
  ]) {
    resetState();
    state.access = access;
    const result = await actions.updateProfileAction(
      {},
      form({ displayName: "Updated Name" }),
    );
    assert.deepEqual(result, { error: "An active membership is required." });
    assert.deepEqual(state.calls.updates, []);
  }

  resetState();
  state.access = activeAccess("member");
  const updated = await actions.updateProfileAction(
    {},
    form({ displayName: " Portal Member " }),
  );
  assert.deepEqual(updated, { message: "Profile updated." });
  assert.deepEqual(state.calls.updates, [
    {
      table: "member_profiles",
      payload: { display_name: "Portal Member" },
      column: "id",
      value: ACTOR_ID,
    },
  ]);
  assert.deepEqual(state.calls.revalidate, ["/member"]);

  resetState();
  const invalid = await actions.updateProfileAction(
    {},
    form({ displayName: "   " }),
  );
  assert.deepEqual(invalid, {
    error: "Enter a display name between 1 and 120 characters.",
  });
  assert.deepEqual(state.calls.updates, []);

  resetState();
  state.profileUpdateResult = { error: { message: "db down" } };
  const failed = await actions.updateProfileAction(
    {},
    form({ displayName: "Portal Member" }),
  );
  assert.deepEqual(failed, {
    error: "Your profile could not be updated. Please try again.",
  });
  assert.deepEqual(state.calls.revalidate, []);
});

test("membership decisions and revocations disclose when email delivery is disabled", async () => {
  const disabledNote = " Email delivery is disabled; no notification was sent.";

  resetState();
  state.notificationResult = { ok: true, skipped: true, outcome: "disabled" };
  const approved = await actions.decideMembershipAction(
    {},
    form({ memberId: MEMBER_ID, decision: "approved" }),
  );
  assert.deepEqual(approved, {
    message: `Membership approved.${disabledNote}`,
  });
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  resetState();
  state.notificationResult = { ok: true, skipped: true, outcome: "disabled" };
  const revoked = await actions.revokeMemberAction(
    {},
    form({ memberId: MEMBER_ID }),
  );
  assert.deepEqual(revoked, {
    message: `Membership access revoked.${disabledNote}`,
  });
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);

  // Negative cases: sent notifications and skipped: false must not add the note.
  for (const result of [
    { ok: true, skipped: false, outcome: "sent" },
    { ok: true, outcome: "sent" },
  ]) {
    resetState();
    state.notificationResult = result;
    const sent = await actions.decideMembershipAction(
      {},
      form({ memberId: MEMBER_ID, decision: "rejected" }),
    );
    assert.deepEqual(sent, { message: "Membership declined." });

    resetState();
    state.notificationResult = result;
    const sentRevoke = await actions.revokeMemberAction(
      {},
      form({ memberId: MEMBER_ID }),
    );
    assert.deepEqual(sentRevoke, { message: "Membership access revoked." });
  }
});
