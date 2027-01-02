import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;
const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only" || specifier === "react") {
      return { url: EMPTY_MODULE, shortCircuit: true };
    }
    if (specifier === "@rotary/shared") {
      return { url: new URL("../../packages/shared/src/index.ts", webRoot).href, shortCircuit: true };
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

const { resolveMembershipAccessFromRecords } = await import("../lib/membership-resolution.ts");

const user = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "member@example.org",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
};

function row(overrides = {}) {
  return {
    id: user.id,
    email: "member@example.org",
    display_name: "Member Name",
    role: "member",
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    approved_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("missing session returns unauthenticated (no server error)", () => {
  const access = resolveMembershipAccessFromRecords({ authUser: null, authError: null, profile: null, profileMissing: false, profileError: null });
  assert.deepEqual(access, { kind: "unauthenticated" });
});

test("invalid or expired session returns unauthenticated", () => {
  const access = resolveMembershipAccessFromRecords({ authUser: null, authError: new Error("invalid JWT"), profile: null, profileMissing: false, profileError: null });
  assert.deepEqual(access, { kind: "unauthenticated" });
});

test("valid auth user with missing member profile returns profile-missing", () => {
  const access = resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: null, profileMissing: true, profileError: null });
  assert.equal(access.kind, "profile-missing");
  assert.equal(access.user.id, user.id);
});

test("pending, rejected, revoked, and active membership states map correctly", () => {
  for (const status of ["pending", "rejected", "revoked", "active"]) {
    const access = resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: row({ status }), profileMissing: false, profileError: null });
    assert.equal(access.kind, status);
    assert.equal(access.profile.status, status);
  }
});

test("admin and non-admin active access preserves role", () => {
  const member = resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: row({ role: "member" }), profileMissing: false, profileError: null });
  const admin = resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: row({ role: "admin" }), profileMissing: false, profileError: null });
  const superAdmin = resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: row({ role: "super_admin" }), profileMissing: false, profileError: null });
  assert.equal(member.profile.role, "member");
  assert.equal(admin.profile.role, "admin");
  assert.equal(superAdmin.profile.role, "super_admin");
});

test("genuine profile lookup error is surfaced as a server error", () => {
  assert.throws(() => resolveMembershipAccessFromRecords({ authUser: user, authError: null, profile: null, profileMissing: false, profileError: new Error("db unavailable") }), /Unable to load the membership profile/);
});
