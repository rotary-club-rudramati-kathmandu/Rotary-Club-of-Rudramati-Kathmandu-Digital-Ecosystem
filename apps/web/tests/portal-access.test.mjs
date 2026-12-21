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

const USER_ID = "00000000-0000-4000-8000-000000000501";
const CLUB_ID = "00000000-0000-4000-8000-000000000551";
const MEMBERSHIP_ID = "00000000-0000-4000-8000-000000000561";
const USER = { id: USER_ID, email: "portal-access@example.invalid" };

const profileRow = (status = "active", role = "member") => ({
  id: USER_ID,
  email: "portal-access@example.invalid",
  display_name: "Portal Access User",
  role,
  status,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
  approved_at: status === "active" ? "2026-12-02T00:00:00.000Z" : null,
});

const clubRow = {
  id: CLUB_ID,
  name: "Portal Access Club",
  slug: "portal-access-club",
  description: "Access fixture",
  website: null,
  email: null,
  logo_url: null,
  parent_club_id: null,
  status: "active",
  created_by: null,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
};

const membershipRow = (role = "member") => ({
  id: MEMBERSHIP_ID,
  club_id: CLUB_ID,
  user_id: USER_ID,
  role,
  status: "active",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
});

const state = {};

function resetState() {
  state.session = { data: { session: { access_token: "session" } }, error: null };
  state.user = { data: { user: USER }, error: null };
  state.club = { data: { ...clubRow }, error: null };
  state.membership = { data: membershipRow("member"), error: null };
  state.profile = { data: profileRow(), error: null };
  state.membershipList = { data: [membershipRow("admin")], error: null };
  state.profileList = {
    data: [
      {
        id: USER_ID,
        email: "portal-access@example.invalid",
        display_name: "Portal Access User",
        role: "member",
        status: "active",
      },
    ],
    error: null,
  };
  state.calls = {
    session: 0,
    user: 0,
    queries: [],
    redirects: [],
  };
}

resetState();

function queryBuilder(table) {
  const record = {
    table,
    operation: "select",
    columns: null,
    filters: [],
    order: null,
    payload: null,
    single: false,
  };
  state.calls.queries.push(record);

  const resolve = () => {
    if (table === "member_profiles") {
      return record.single ? state.profile : state.profileList;
    }
    if (table === "clubs") {
      return state.club;
    }
    if (table === "club_memberships") {
      return record.single ? state.membership : state.membershipList;
    }
    return { data: null, error: null };
  };

  const builder = {
    select(columns) {
      record.columns = columns;
      return builder;
    },
    eq(column, value) {
      record.filters.push({ column, value });
      return builder;
    },
    in(column, values) {
      record.filters.push({ column, values, operator: "in" });
      return builder;
    },
    order(column, options) {
      record.order = { column, options };
      return builder;
    },
    maybeSingle() {
      record.single = true;
      return Promise.resolve(resolve());
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(resolve()).then(onFulfilled, onRejected);
    },
  };

  return builder;
}

function fakeSupabaseServer() {
  return {
    auth: {
      getSession: async () => {
        state.calls.session += 1;
        return state.session;
      },
      getUser: async () => {
        state.calls.user += 1;
        return state.user;
      },
    },
    from: (table) => queryBuilder(table),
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

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => fakeSupabaseServer(),
  },
});

const membership = await import(web("lib/membership.ts"));
const clubAccess = await import(web("lib/club-access.ts"));
const clubAdminActions = await import(
  web("app/clubs/[slug]/admin/actions.ts")
);

test("getMembershipAccess treats missing or invalid sessions as unauthenticated", async () => {
  resetState();
  state.session = { data: { session: null }, error: null };
  assert.deepEqual(await membership.getMembershipAccess(), {
    kind: "unauthenticated",
  });
  assert.equal(state.calls.user, 0, "membership never queries after missing session");

  resetState();
  state.session = { data: { session: null }, error: { message: "bad cookie" } };
  assert.deepEqual(await membership.getMembershipAccess(), {
    kind: "unauthenticated",
  });

  resetState();
  state.user = {
    data: { user: null },
    error: { message: "invalid jwt" },
  };
  assert.deepEqual(await membership.getMembershipAccess(), {
    kind: "unauthenticated",
  });
  assert.equal(state.calls.queries.length, 0);
});

test("getMembershipAccess surfaces each membership lifecycle status", async () => {
  for (const status of ["pending", "rejected", "revoked", "active"]) {
    resetState();
    state.profile = { data: profileRow(status), error: null };
    const access = await membership.getMembershipAccess();
    assert.equal(access.kind, status);
    assert.equal(access.user.id, USER_ID);
    assert.equal(access.profile.status, status);
    assert.deepEqual(state.calls.queries[0].filters, [
      { column: "id", value: USER_ID },
    ]);
  }
});

test("getMembershipAccess returns profile-missing without a profile row", async () => {
  resetState();
  state.profile = { data: null, error: null };
  const access = await membership.getMembershipAccess();
  assert.deepEqual(access, { kind: "profile-missing", user: USER });
});

test("getMembershipAccess refuses query failures and malformed profile rows", async () => {
  resetState();
  state.profile = { data: null, error: { message: "db down" } };
  await assert.rejects(
    () => membership.getMembershipAccess(),
    /Unable to load the membership profile/,
  );

  resetState();
  state.profile = {
    data: { ...profileRow(), role: "owner" },
    error: null,
  };
  await assert.rejects(
    () => membership.getMembershipAccess(),
    /invalid shape/,
  );
});

test("getClubAccess enforces session, active club, and active club membership", async () => {
  resetState();
  state.session = { data: { session: null }, error: null };
  assert.deepEqual(await clubAccess.getClubAccess("portal-access-club"), {
    kind: "unauthenticated",
  });
  assert.equal(state.calls.queries.length, 0);

  resetState();
  state.club = { data: null, error: null };
  assert.deepEqual(await clubAccess.getClubAccess("portal-access-club"), {
    kind: "no-access",
    user: USER,
    clubSlug: "portal-access-club",
  });
  const clubQuery = state.calls.queries.find((q) => q.table === "clubs");
  assert.deepEqual(clubQuery.filters, [
    { column: "slug", value: "portal-access-club" },
    { column: "status", value: "active" },
  ]);

  resetState();
  state.membership = { data: null, error: null };
  assert.deepEqual(await clubAccess.getClubAccess("portal-access-club"), {
    kind: "no-access",
    user: USER,
    clubSlug: "portal-access-club",
  });
  const membershipQuery = state.calls.queries.find(
    (q) => q.table === "club_memberships",
  );
  assert.deepEqual(membershipQuery.filters, [
    { column: "club_id", value: CLUB_ID },
    { column: "user_id", value: USER_ID },
    { column: "status", value: "active" },
  ]);
});

test("getClubAccess distinguishes club members from club admins", async () => {
  resetState();
  state.membership = { data: membershipRow("member"), error: null };
  const member = await clubAccess.getClubAccess("portal-access-club");
  assert.equal(member.kind, "club-member");
  assert.equal(member.club.id, CLUB_ID);
  assert.equal(member.membership.role, "member");
  assert.equal(clubAccess.isClubAdminAccess(member), false);
  assert.equal(clubAccess.isClubMemberAccess(member), true);

  resetState();
  state.membership = { data: membershipRow("admin"), error: null };
  const admin = await clubAccess.getClubAccess("portal-access-club");
  assert.equal(admin.kind, "club-admin");
  assert.equal(admin.club.slug, "portal-access-club");
  assert.equal(admin.membership.role, "admin");
  assert.equal(clubAccess.isClubAdminAccess(admin), true);
  assert.equal(clubAccess.isClubMemberAccess(admin), true);
});

test("getClubAccess refuses malformed club or membership responses", async () => {
  resetState();
  state.club = { data: null, error: { message: "db down" } };
  await assert.rejects(
    () => clubAccess.getClubAccess("portal-access-club"),
    /Unable to load club/,
  );

  resetState();
  state.membership = { data: null, error: { message: "db down" } };
  await assert.rejects(
    () => clubAccess.getClubAccess("portal-access-club"),
    /Unable to load club membership/,
  );
});

test("getClubAdminData redirects unauthenticated and non-admin callers", async () => {
  resetState();
  state.session = { data: { session: null }, error: null };
  await assert.rejects(
    () => clubAdminActions.getClubAdminData("portal-access-club"),
    /NEXT_REDIRECT:\/login/,
  );
  assert.deepEqual(state.calls.redirects, ["/login"]);

  resetState();
  state.membership = { data: membershipRow("member"), error: null };
  await assert.rejects(
    () => clubAdminActions.getClubAdminData("portal-access-club"),
    /NEXT_REDIRECT:\/access-denied/,
  );
  assert.deepEqual(state.calls.redirects, ["/access-denied"]);

  resetState();
  state.club = { data: null, error: null };
  await assert.rejects(
    () => clubAdminActions.getClubAdminData("missing-club"),
    /NEXT_REDIRECT:\/access-denied/,
  );
  assert.deepEqual(state.calls.redirects, ["/access-denied"]);
});

test("getClubAdminData loads only the requested club memberships and profiles", async () => {
  resetState();
  state.membership = { data: membershipRow("admin"), error: null };
  state.membershipList = {
    data: [
      membershipRow("admin"),
      {
        ...membershipRow("member"),
        id: "00000000-0000-4000-8000-000000000562",
        user_id: "00000000-0000-4000-8000-000000000502",
      },
    ],
    error: null,
  };
  state.profileList = {
    data: [
      {
        id: USER_ID,
        email: "portal-access@example.invalid",
        display_name: "Portal Access User",
        role: "member",
        status: "active",
      },
    ],
    error: null,
  };

  const result = await clubAdminActions.getClubAdminData("portal-access-club");
  assert.equal(result.club.id, CLUB_ID);
  assert.equal(result.memberships.length, 2);
  assert.equal(result.memberships[0].profile.display_name, "Portal Access User");
  assert.equal(result.memberships[1].profile, null);

  const listing = state.calls.queries.find(
    (q) => q.table === "club_memberships" && !q.single,
  );
  assert.deepEqual(listing.filters, [{ column: "club_id", value: CLUB_ID }]);
  assert.deepEqual(listing.order, {
    column: "created_at",
    options: { ascending: true },
  });
  const profiles = state.calls.queries.find(
    (q) => q.table === "member_profiles" && !q.single,
  );
  assert.deepEqual(profiles.filters, [
    {
      column: "id",
      values: [USER_ID, "00000000-0000-4000-8000-000000000502"],
      operator: "in",
    },
  ]);
});

test("getClubAdminData rejects failed membership or profile queries", async () => {
  resetState();
  state.membership = { data: membershipRow("admin"), error: null };
  state.membershipList = { data: null, error: { message: "db down" } };
  await assert.rejects(
    () => clubAdminActions.getClubAdminData("portal-access-club"),
    /Unable to load club memberships/,
  );

  resetState();
  state.membership = { data: membershipRow("admin"), error: null };
  state.profileList = { data: null, error: { message: "db down" } };
  await assert.rejects(
    () => clubAdminActions.getClubAdminData("portal-access-club"),
    /Unable to load member profiles/,
  );
});
