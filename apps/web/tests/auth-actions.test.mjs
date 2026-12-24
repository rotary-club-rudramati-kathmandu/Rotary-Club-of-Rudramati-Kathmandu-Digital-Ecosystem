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

// Node does not read tsconfig path aliases, and raw ESM cannot resolve the
// extensionless imports in packages/shared or Next's bare server modules.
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

const ID = "00000000-0000-4000-8000-000000000001";
const EMAIL = "member@example.invalid";
const MIXED_EMAIL = "Member@Example.Invalid";
const TOKEN = "test-invitation-token";
const TOKEN_HASH = "a".repeat(64);
const SITE_ERROR =
  "The public site URL is not configured correctly. Contact the system administrator.";
const RESET_ORIGIN_ERROR =
  "Password recovery is temporarily unavailable. Please contact the club.";
const RESET_SAFE_MESSAGE =
  "If this address belongs to an eligible account, a recovery link will be sent. Check your inbox and spam folder.";
const DB_ERROR =
  "The request could not be completed. Refresh the page and try again.";
const PREFLIGHT_ERROR =
  "An unconfirmed account already exists for this email. It has not been deleted. Review or recover that account before sending another invitation.";
const VALID_ORIGIN = "https://club.example.org";

const initialInvitation = Object.freeze({
  id: ID,
  email: EMAIL,
  status: "pending",
  delivery_status: "pending",
  expires_at: "2026-12-20T00:00:00.000Z",
  created_at: "2026-12-01T00:00:00.000Z",
  delivered_at: null,
});

const state = {};

function resetState() {
  state.access = { kind: "active", profile: { role: "admin" } };
  state.invitation = { ...initialInvitation };
  state.invitationLoad = { data: { ...initialInvitation }, error: null };
  state.rpc = {
    create_membership_invitation: { data: ID, error: null },
    reissue_membership_invitation: { error: null },
  };
  state.prepare = { flow: "invite", error: null };
  state.delivery = { error: null };
  state.resetError = null;
  state.calls = {
    admin: [],
    cookies: [],
    deliver: [],
    failure: [],
    load: [],
    prepare: [],
    revalidate: [],
    reset: [],
    rpc: [],
    token: [],
    redirect: [],
    redirectUrl: [],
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
            state.calls.load.push({ table, columns, column, value });
            return state.invitationLoad;
          },
        }),
      }),
    }),
    auth: {
      resetPasswordForEmail: async (email, options) => {
        state.calls.reset.push({ email, options });
        return { error: state.resetError };
      },
    },
  };
}

mock.module(nextModule("cache"), {
  namedExports: {
    revalidatePath: (path) => state.calls.revalidate.push(path),
  },
});

mock.module(nextModule("headers"), {
  namedExports: {
    cookies: async () => {
      const cookie = {
        get: () => undefined,
        set: (value) => state.calls.cookies.push(value),
      };
      state.calls.cookies.push({ kind: "store" });
      return cookie;
    },
  },
});

mock.module(nextModule("navigation"), {
  namedExports: {
    redirect: (path) => {
      state.calls.redirect.push(path);
      throw new Error("unexpected redirect");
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
      state.calls.token.push("create");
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

const membershipActions = await import(web("app/actions/membership.ts"));
const authActions = await import(web("app/actions/auth.ts"));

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
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
  if (siteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = siteUrl;
  }

  try {
    return await callback();
  } finally {
    restoreEnv(saved);
  }
}

async function captureConsoleError(callback) {
  const original = console.error;
  const calls = [];
  console.error = (...args) => calls.push(args);
  try {
    return { result: await callback(), calls };
  } finally {
    console.error = original;
  }
}

function assertNoLeak(result, secrets) {
  const serialized = JSON.stringify(result);
  for (const secret of secrets) {
    assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
  }
}

test("invalid production site origins block all three actions without mutations", async () => {
  for (const siteUrl of [
    undefined,
    "not a url",
    "http://club.example.org",
    "https://localhost:3000",
  ]) {
    resetState();
    await withProductionSite(siteUrl, async () => {
      const { calls } = await captureConsoleError(async () => {
        const created = await membershipActions.createInvitationAction(
          {},
          form({ email: EMAIL }),
        );
        const reissued = await membershipActions.reissueInvitationAction(
          {},
          form({ invitationId: ID }),
        );
        const reset = await authActions.requestPasswordResetAction(
          {},
          form({ email: EMAIL }),
        );

        assert.deepEqual(created, { error: SITE_ERROR });
        assert.deepEqual(reissued, { error: SITE_ERROR });
        assert.deepEqual(reset, { error: RESET_ORIGIN_ERROR });
        assertNoLeak(created, [String(siteUrl)]);
        assertNoLeak(reissued, [String(siteUrl)]);
        assertNoLeak(reset, [String(siteUrl)]);
        return { created, reissued, reset };
      });

      assert.deepEqual(calls[0], [
        "Password recovery request failed.",
        { code: "site_origin_unavailable" },
      ]);
    });

    assert.deepEqual(state.calls.prepare, []);
    assert.deepEqual(state.calls.deliver, []);
    assert.deepEqual(state.calls.failure, []);
    assert.deepEqual(state.calls.token, []);
    assert.deepEqual(state.calls.redirectUrl, []);
    assert.deepEqual(state.calls.revalidate, []);
    assert.deepEqual(state.calls.rpc, []);
    assert.deepEqual(state.calls.reset, []);
    assert.equal(state.calls.load.length, 1, "reissue may only load the invitation");
    assert.deepEqual(state.invitation, initialInvitation);
  }
});

test("a reissue preflight failure does not rotate or deliver an invitation", async () => {
  resetState();
  state.prepare = { flow: null, error: PREFLIGHT_ERROR };

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await membershipActions.reissueInvitationAction(
      {},
      form({ invitationId: ID }),
    );

    assert.deepEqual(result, { error: PREFLIGHT_ERROR });
  });

  assert.equal(state.calls.prepare.length, 1);
  assert.deepEqual(state.calls.rpc, []);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.token, []);
  assert.deepEqual(state.calls.redirectUrl, []);
  assert.deepEqual(state.calls.revalidate, []);
  assert.deepEqual(state.invitation, initialInvitation);
});

test("a database error is mapped to a safe invitation message", async () => {
  resetState();
  state.rpc.create_membership_invitation = {
    data: null,
    error: { message: "sk-secret token=fixture-invitation-token" },
  };

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await membershipActions.createInvitationAction(
      {},
      form({ email: MIXED_EMAIL }),
    );

    assert.deepEqual(result, { error: DB_ERROR });
    assertNoLeak(result, ["sk-secret", "fixture-invitation-token"]);
  });

  assert.equal(state.calls.rpc.length, 1);
  // The admin client is validated before the invitation RPC so a bad service-role
  // configuration fails before any invitation row can be created.
  assert.deepEqual(state.calls.admin, [{ kind: "admin" }]);
  assert.deepEqual(state.calls.prepare, []);
  assert.deepEqual(state.calls.deliver, []);
  assert.deepEqual(state.calls.failure, []);
  assert.deepEqual(state.calls.revalidate, []);
});

test("password recovery uses the public callback and discloses no error detail", async () => {
  resetState();

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await authActions.requestPasswordResetAction(
      {},
      form({ email: EMAIL }),
    );

    assert.deepEqual(result, { message: RESET_SAFE_MESSAGE });
  });

  assert.deepEqual(state.calls.reset, [
    {
      email: EMAIL,
      options: {
        redirectTo: `${VALID_ORIGIN}/auth/callback?flow=recovery`,
      },
    },
  ]);

  resetState();
  state.resetError = { message: "secret-reset-detail", code: "rate_limit" };

  await withProductionSite(VALID_ORIGIN, async () => {
    const { result, calls } = await captureConsoleError(() =>
      authActions.requestPasswordResetAction({}, form({ email: EMAIL })),
    );

    assert.deepEqual(result, { message: RESET_SAFE_MESSAGE });
    assertNoLeak(result, ["secret-reset-detail", EMAIL]);
    assert.deepEqual(calls, [
      ["Password recovery request failed.", { code: "rate_limit" }],
    ]);
  });
});

test("a valid invitation uses the resolved public callback and sends email", async () => {
  resetState();
  const before = Date.now();

  await withProductionSite(VALID_ORIGIN, async () => {
    const result = await membershipActions.createInvitationAction(
      {},
      form({ email: MIXED_EMAIL }),
    );

    assert.deepEqual(result, { message: "Invitation email sent." });
  });

  assert.equal(state.calls.rpc.length, 1);
  const [rpc] = state.calls.rpc;
  assert.equal(rpc.name, "create_membership_invitation");
  assert.equal(rpc.params.p_email, EMAIL);
  assert.equal(rpc.params.p_token_hash, TOKEN_HASH);
  assert.ok(Date.parse(rpc.params.p_expires_at) >= before + 7 * 24 * 60 * 60 * 1000);
  assert.deepEqual(state.calls.redirectUrl, [
    { origin: VALID_ORIGIN, token: TOKEN },
  ]);
  assert.equal(state.calls.deliver.length, 1);
  assert.deepEqual(state.calls.deliver[0], {
    admin: { kind: "admin" },
    id: ID,
    email: EMAIL,
    redirectTo: `${VALID_ORIGIN}/auth/callback?invitation=${TOKEN}`,
    flow: "invite",
  });
  assert.deepEqual(state.calls.revalidate, ["/admin/members"]);
});
