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

const USER_ID = "00000000-0000-4000-8000-000000000601";
const USER = {
  id: USER_ID,
  email: "invitee@example.invalid",
  email_confirmed_at: "2026-12-01T00:00:00.000Z",
};
const TOKEN = "invitation-cookie-token";
const TOKEN_HASH = "b".repeat(64);
const VALID_PASSWORD = "correct horse battery";

const state = {};

function resetState() {
  state.access = { kind: "active", profile: { role: "member" } };
  state.accessCalls = 0;
  state.signInError = null;
  state.signOutError = null;
  state.userResult = { data: { user: USER }, error: null };
  state.updateUserError = null;
  state.rpc = {
    validate_membership_invitation: { data: "valid", error: null },
    accept_membership_invitation: { data: null, error: null },
  };
  state.cookieToken = TOKEN;
  state.notificationResult = { ok: true };
  state.calls = {
    signIn: [],
    signOut: 0,
    getUser: 0,
    updateUser: [],
    rpc: [],
    hashes: [],
    cookieReads: [],
    cookieSets: [],
    notifications: [],
    redirects: [],
  };
}

resetState();

function fakeSupabaseServer() {
  return {
    auth: {
      signInWithPassword: async (credentials) => {
        state.calls.signIn.push(credentials);
        return { error: state.signInError };
      },
      signOut: async () => {
        state.calls.signOut += 1;
        return { error: state.signOutError };
      },
      getUser: async () => {
        state.calls.getUser += 1;
        return state.userResult;
      },
      updateUser: async (attributes) => {
        state.calls.updateUser.push(attributes);
        return { error: state.updateUserError };
      },
    },
    rpc: async (name, params) => {
      state.calls.rpc.push({ name, params });
      return state.rpc[name] ?? { data: null, error: null };
    },
  };
}

mock.module(nextModule("navigation"), {
  namedExports: {
    redirect: (path) => {
      state.calls.redirects.push(path);
      throw new Error(`NEXT_REDIRECT:${path}`);
    },
  },
});

mock.module(nextModule("headers"), {
  namedExports: {
    cookies: async () => ({
      get: (name) => {
        state.calls.cookieReads.push(name);
        return state.cookieToken ? { value: state.cookieToken } : undefined;
      },
      set: (options) => {
        state.calls.cookieSets.push(options);
      },
    }),
  },
});

mock.module(web("lib/membership.ts"), {
  namedExports: {
    getMembershipAccess: async () => {
      state.accessCalls += 1;
      return state.access;
    },
  },
});

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => fakeSupabaseServer(),
  },
});

mock.module(web("lib/invitation-token.ts"), {
  namedExports: {
    hashInvitationToken: (token) => {
      state.calls.hashes.push(token);
      return TOKEN_HASH;
    },
  },
});

mock.module(web("lib/email/workflow-notifications.ts"), {
  namedExports: {
    notifyInvitationAccepted: async (input) => {
      state.calls.notifications.push(input);
      return state.notificationResult;
    },
  },
});

const authActions = await import(web("app/actions/auth.ts"));

function form(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

function invitationForm(overrides = {}) {
  return form({
    displayName: "Portal Invitee",
    password: VALID_PASSWORD,
    confirmPassword: VALID_PASSWORD,
    ...overrides,
  });
}

test("loginAction validates input and rejects incorrect credentials", async () => {
  resetState();
  const invalid = await authActions.loginAction(
    {},
    form({ email: "not-an-email", password: "secret" }),
  );
  assert.deepEqual(invalid, {
    error: "Enter a valid email address and password.",
  });
  assert.deepEqual(state.calls.signIn, []);
  assert.equal(state.accessCalls, 0);

  resetState();
  state.signInError = { message: "invalid credentials" };
  const rejected = await authActions.loginAction(
    {},
    form({ email: " Member@Example.Invalid ", password: "secret" }),
  );
  assert.deepEqual(rejected, { error: "Email or password is incorrect." });
  assert.deepEqual(state.calls.signIn, [
    { email: "member@example.invalid", password: "secret" },
  ]);
  assert.equal(state.accessCalls, 0);
});

test("loginAction routes active, pending, rejected and revoked members to the right gate", async () => {
  const cases = [
    ["active", "/member"],
    ["pending", "/pending-approval"],
    ["rejected", "/membership-unavailable"],
    ["revoked", "/membership-unavailable"],
  ];

  for (const [kind, destination] of cases) {
    resetState();
    state.access =
      kind === "active"
        ? { kind, profile: { role: "member" } }
        : { kind, profile: { role: "member" } };
    await assert.rejects(
      () =>
        authActions.loginAction(
          {},
          form({ email: "member@example.invalid", password: "secret" }),
        ),
      new RegExp(`NEXT_REDIRECT:${destination}`),
    );
    assert.deepEqual(state.calls.redirects, [destination]);
    assert.equal(state.calls.signOut, 0);
  }
});

test("loginAction routes active admins to /admin and honors safe next for same role", async () => {
  resetState();
  state.access = { kind: "active", profile: { role: "admin" } };
  await assert.rejects(
    () => authActions.loginAction({}, form({ email: "admin@example.invalid", password: "secret" })),
    /NEXT_REDIRECT:\/admin/,
  );
  assert.deepEqual(state.calls.redirects, ["/admin"]);

  resetState();
  state.access = { kind: "active", profile: { role: "super_admin" } };
  await assert.rejects(
    () => authActions.loginAction({}, form({ email: "admin@example.invalid", password: "secret", next: "/admin/members?tab=pending" })),
    /NEXT_REDIRECT:\/admin\/members\?tab=pending/,
  );
  assert.deepEqual(state.calls.redirects, ["/admin/members?tab=pending"]);

  resetState();
  state.access = { kind: "active", profile: { role: "member" } };
  await assert.rejects(
    () => authActions.loginAction({}, form({ email: "m@example.invalid", password: "secret", next: "/admin/members" })),
    /NEXT_REDIRECT:\/member/,
  );
  assert.deepEqual(state.calls.redirects, ["/member"]);
});

test("loginAction signs out authenticated users without an active membership profile", async () => {
  for (const kind of ["profile-missing", "unauthenticated"]) {
    resetState();
    state.access = { kind };
    const result = await authActions.loginAction(
      {},
      form({ email: "member@example.invalid", password: "secret" }),
    );
    assert.deepEqual(result, {
      error: "This account is not an active club membership.",
    });
    assert.equal(state.calls.signOut, 1);
    assert.deepEqual(state.calls.redirects, []);
  }
});

test("logoutAction signs out and redirects or surfaces a safe error", async () => {
  resetState();
  await assert.rejects(
    () => authActions.logoutAction(),
    /NEXT_REDIRECT:\/login/,
  );
  assert.equal(state.calls.signOut, 1);
  assert.deepEqual(state.calls.redirects, ["/login"]);

  resetState();
  state.signOutError = { message: "secret provider detail" };
  await assert.rejects(
    () => authActions.logoutAction(),
    /Unable to sign out\. Please try again\./,
  );
  assert.deepEqual(state.calls.redirects, []);
});

test("acceptInvitationAction validates fields before reading cookies or auth", async () => {
  resetState();
  const result = await authActions.acceptInvitationAction(
    {},
    invitationForm({ confirmPassword: "different password value" }),
  );
  assert.deepEqual(result, {
    fieldErrors: {
      confirmPassword:
        "Passwords do not match. Please enter the same password in both fields.",
    },
  });
  assert.deepEqual(state.calls.cookieReads, []);
  assert.equal(state.calls.getUser, 0);

  resetState();
  state.cookieToken = null;
  const missingCookie = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(missingCookie, {
    error: "This invitation link is missing or has expired.",
  });
  assert.equal(state.calls.getUser, 0);
});

test("acceptInvitationAction requires a verified auth user before validating the token", async () => {
  resetState();
  state.userResult = {
    data: { user: { ...USER, email_confirmed_at: null } },
    error: null,
  };
  const result = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(result, {
    error: "Verify your invited email address before completing registration.",
  });
  assert.deepEqual(state.calls.hashes, []);
  assert.deepEqual(state.calls.rpc, []);
});

test("acceptInvitationAction rejects expired, used, revoked and failed invitation checks", async () => {
  resetState();
  state.rpc.validate_membership_invitation = { data: "expired", error: null };
  const expired = await authActions.acceptInvitationAction({}, invitationForm());
  assert.deepEqual(expired, {
    error:
      "This invitation has expired. Ask a club administrator to issue a new one.",
  });
  assert.deepEqual(state.calls.updateUser, []);

  for (const validationState of ["used", "revoked", "invalid"]) {
    resetState();
    state.rpc.validate_membership_invitation = {
      data: validationState,
      error: null,
    };
    const result = await authActions.acceptInvitationAction(
      {},
      invitationForm(),
    );
    assert.deepEqual(result, {
      error: "This invitation is invalid, revoked, or already used.",
    });
    assert.deepEqual(state.calls.updateUser, []);
    assert.deepEqual(state.calls.hashes, [TOKEN]);
    assert.deepEqual(state.calls.rpc, [
      {
        name: "validate_membership_invitation",
        params: { p_token_hash: TOKEN_HASH },
      },
    ]);
  }

  resetState();
  state.rpc.validate_membership_invitation = {
    data: null,
    error: { message: "database unavailable" },
  };
  const failed = await authActions.acceptInvitationAction({}, invitationForm());
  assert.deepEqual(failed, {
    error: "This invitation is invalid, revoked, or already used.",
  });
  assert.deepEqual(state.calls.updateUser, []);
});

test("acceptInvitationAction stops safely when password or membership acceptance fails", async () => {
  resetState();
  state.updateUserError = { message: "weak password" };
  const passwordFailure = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(passwordFailure, {
    fieldErrors: {
      password: "We couldn't save your password. Please try again.",
    },
  });
  assert.equal(state.calls.rpc.length, 1);
  assert.equal(state.calls.rpc[0].name, "validate_membership_invitation");
  assert.deepEqual(state.calls.notifications, []);

  resetState();
  state.rpc.accept_membership_invitation = {
    data: null,
    error: { message: "invitation_invalid" },
  };
  const invalidAcceptance = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(invalidAcceptance, {
    error:
      "This invitation is invalid, expired, revoked, or already used. Ask the club for a new invitation.",
  });
  assert.deepEqual(state.calls.notifications, []);
  assert.deepEqual(state.calls.cookieSets, []);

  resetState();
  state.rpc.accept_membership_invitation = {
    data: null,
    error: { message: "account_already_exists" },
  };
  const existingAccount = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(existingAccount, {
    error:
      "This account already has an active or pending membership. Sign in to continue.",
  });

  resetState();
  state.rpc.accept_membership_invitation = {
    data: null,
    error: { message: "unexpected_database_failure" },
  };
  const generic = await authActions.acceptInvitationAction(
    {},
    invitationForm(),
  );
  assert.deepEqual(generic, {
    error:
      "Your password was saved, but your membership could not be completed. Reopen the newest invitation email and choose Complete invitation again, or contact the club administrator.",
  });
});

test("acceptInvitationAction persists membership, notifies, clears cookie and redirects", async () => {
  resetState();
  state.notificationResult = { ok: false };

  await assert.rejects(
    () => authActions.acceptInvitationAction({}, invitationForm()),
    /NEXT_REDIRECT:\/pending-approval/,
  );

  assert.deepEqual(state.calls.hashes, [TOKEN]);
  assert.deepEqual(state.calls.rpc, [
    {
      name: "validate_membership_invitation",
      params: { p_token_hash: TOKEN_HASH },
    },
    {
      name: "accept_membership_invitation",
      params: {
        p_token_hash: TOKEN_HASH,
        p_display_name: "Portal Invitee",
      },
    },
  ]);
  assert.deepEqual(state.calls.updateUser, [
    { password: VALID_PASSWORD },
  ]);
  assert.deepEqual(state.calls.notifications, [
    {
      email: USER.email,
      displayName: "Portal Invitee",
      dedupeContext: USER_ID,
    },
  ]);
  assert.equal(state.calls.cookieSets.length, 1);
  assert.equal(state.calls.cookieSets[0].name, "rotary_invitation");
  assert.equal(state.calls.cookieSets[0].value, "");
  assert.equal(state.calls.cookieSets[0].httpOnly, true);
  assert.equal(state.calls.cookieSets[0].sameSite, "strict");
  assert.equal(state.calls.cookieSets[0].path, "/accept-invitation");
  assert.equal(state.calls.cookieSets[0].maxAge, 0);
  assert.deepEqual(state.calls.redirects, ["/pending-approval"]);
});

test("resetPasswordAction validates password and recovery session state", async () => {
  resetState();
  const mismatch = await authActions.resetPasswordAction(
    {},
    form({
      password: VALID_PASSWORD,
      confirmPassword: "different password value",
    }),
  );
  assert.deepEqual(mismatch, { error: "Passwords do not match." });
  assert.equal(state.calls.getUser, 0);

  resetState();
  const tooShort = await authActions.resetPasswordAction(
    {},
    form({ password: "short", confirmPassword: "short" }),
  );
  assert.equal(typeof tooShort.error, "string");
  assert.equal(state.calls.getUser, 0);

  resetState();
  state.userResult = { data: { user: null }, error: null };
  const noSession = await authActions.resetPasswordAction(
    {},
    form({
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    }),
  );
  assert.deepEqual(noSession, {
    error: "Your recovery session has expired. Request a new recovery link.",
  });
  assert.deepEqual(state.calls.updateUser, []);

  resetState();
  state.updateUserError = { message: "password rejected" };
  const updateFailure = await authActions.resetPasswordAction(
    {},
    form({
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    }),
  );
  assert.deepEqual(updateFailure, {
    error: "Your password could not be changed. Please try again.",
  });
  assert.deepEqual(state.calls.redirects, []);
});

test("resetPasswordAction updates the password and redirects to login", async () => {
  resetState();
  await assert.rejects(
    () =>
      authActions.resetPasswordAction(
        {},
        form({
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        }),
      ),
    /NEXT_REDIRECT:\/login\?passwordUpdated=1/,
  );
  assert.deepEqual(state.calls.updateUser, [
    { password: VALID_PASSWORD },
  ]);
  assert.deepEqual(state.calls.redirects, ["/login?passwordUpdated=1"]);
});
