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
    if (specifier === "next/cache" || specifier === "next/headers" || specifier === "next/navigation") {
      return { url: `data:text/javascript,export const revalidatePath=globalThis.__revalidatePath;export const redirect=(u)=>{throw Object.assign(new Error("NEXT_REDIRECT"),{digest:"NEXT_REDIRECT;replace;"+u+";307;"});};export const cookies=async()=>({get:()=>undefined});`, shortCircuit: true };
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

const ACTOR_ID = "00000000-0000-4000-8000-000000000801";
const CONTACT_ID = "00000000-0000-4000-8000-000000000802";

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
  state.insertResult = { error: null };
  state.deleteResult = { data: { id: CONTACT_ID }, error: null };
  state.calls = { inserts: [], deletes: [], revalidations: [], tables: [] };
}

globalThis.__revalidatePath = (path) => {
  state.calls.revalidations.push(path);
};

mock.module(web("lib/membership.ts"), {
  namedExports: {
    getMembershipAccess: async () => state.access,
  },
});

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => ({
      from(table) {
        state.calls.tables.push(table);
        if (table !== "email_contacts") {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          insert(payload) {
            state.calls.inserts.push(payload);
            return Promise.resolve(state.insertResult);
          },
          delete() {
            return {
              eq(column, value) {
                state.calls.deletes.push({ column, value });
                return {
                  select() {
                    return {
                      maybeSingle() {
                        return Promise.resolve(state.deleteResult);
                      },
                    };
                  },
                };
              },
            };
          },
        };
      },
    }),
  },
});

const { addEmailContactAction, removeEmailContactAction } = await import(
  web("app/actions/email-contacts.ts")
);

function fd(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

test("addEmailContactAction inserts normalized email for active admin", async () => {
  resetState();
  const result = await addEmailContactAction({}, fd({ email: "Person@Example.org " }));
  assert.deepEqual(result, { message: "Email address added." });
  assert.deepEqual(state.calls.inserts, [
    { email: "person@example.org", created_by: ACTOR_ID },
  ]);
  assert.deepEqual(state.calls.tables, ["email_contacts"]);
  assert.deepEqual(state.calls.revalidations, ["/admin/email-contacts"]);
});

test("addEmailContactAction rejects invalid email", async () => {
  resetState();
  const result = await addEmailContactAction({}, fd({ email: "not-an-email" }));
  assert.deepEqual(result, { error: "Enter a valid email address." });
  assert.deepEqual(state.calls.inserts, []);
});

test("addEmailContactAction rejects unauthenticated or non-admin users", async () => {
  resetState();
  state.access = { kind: "unauthenticated" };
  const result = await addEmailContactAction({}, fd({ email: "person@example.org" }));
  assert.deepEqual(result, { error: "Administrator access is required." });
  assert.deepEqual(state.calls.inserts, []);
  assert.deepEqual(state.calls.tables, []);
});

test("addEmailContactAction reports duplicate addresses clearly", async () => {
  resetState();
  state.insertResult = { error: { message: "duplicate key value violates unique constraint email_contacts_email_normalized_key" } };
  const result = await addEmailContactAction({}, fd({ email: "person@example.org" }));
  assert.deepEqual(result, { error: "This email address has already been added." });
});

test("removeEmailContactAction deletes selected contact only by id", async () => {
  resetState();
  const result = await removeEmailContactAction({}, fd({ id: CONTACT_ID }));
  assert.deepEqual(result, { message: "Email address removed." });
  assert.deepEqual(state.calls.deletes, [{ column: "id", value: CONTACT_ID }]);
  assert.deepEqual(state.calls.tables, ["email_contacts"]);
  assert.deepEqual(state.calls.revalidations, ["/admin/email-contacts"]);
});

test("removeEmailContactAction rejects unauthorized deletion", async () => {
  resetState();
  state.access = activeAccess("member");
  const result = await removeEmailContactAction({}, fd({ id: CONTACT_ID }));
  assert.deepEqual(result, { error: "Administrator access is required." });
  assert.deepEqual(state.calls.deletes, []);
  assert.deepEqual(state.calls.tables, []);
});

test("removeEmailContactAction handles missing record", async () => {
  resetState();
  state.deleteResult = { data: null, error: null };
  const result = await removeEmailContactAction({}, fd({ id: CONTACT_ID }));
  assert.deepEqual(result, { error: "This email address was already removed or could not be found." });
});

test("removeEmailContactAction reports backend failures safely", async () => {
  resetState();
  state.deleteResult = { data: null, error: { message: "db unavailable" } };
  const result = await removeEmailContactAction({}, fd({ id: CONTACT_ID }));
  assert.deepEqual(result, { error: "The email contact could not be removed. Please try again." });
  assert.deepEqual(state.calls.revalidations, []);
});

test("removeEmailContactAction rejects invalid id", async () => {
  resetState();
  const result = await removeEmailContactAction({}, fd({ id: "not-a-uuid" }));
  assert.deepEqual(result, { error: "Choose a valid email contact." });
  assert.deepEqual(state.calls.deletes, []);
  assert.deepEqual(state.calls.tables, []);
});
