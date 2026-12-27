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
      specifier === "next/navigation" ||
      specifier === "next/server"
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

const ADMIN_ID = "00000000-0000-4000-8000-000000000001";
const SAFE_PATH = "uploads/photo.png";

const state = {};
function resetState() {
  state.access = { kind: "unauthenticated" };
  state.query = null;
  state.result = {
    data: [
      {
        id: ADMIN_ID,
        title: "Club photo",
        alt_text: "Members at work",
        bucket: "club-media",
        path: SAFE_PATH,
        mime_type: "image/png",
        size_bytes: 1024,
        created_at: "2026-12-20T00:00:00.000Z",
      },
    ],
    error: null,
  };
}
resetState();

mock.module(nextModule("server"), {
  namedExports: {
    connection: async () => {},
    NextResponse: {
      json: (body, init) => Response.json(body, init),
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
    createSupabaseServerClient: async () => ({
      from: (table) => ({
        select: (columns) => {
          state.query = { table, columns };
          return {
            order: () => ({
              limit: (count) => {
                state.query.limit = count;
                return Promise.resolve(state.result);
              },
            }),
          };
        },
      }),
    }),
  },
});

const route = await import(
  pathToFileURL(`${fileURLToPath(webRoot)}app/api/admin/media/route.ts`).href
);

function assertPrivateHeaders(response) {
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
}

test("admin media route returns admin asset metadata with private no-store headers", async () => {
  resetState();
  state.access = {
    kind: "active",
    user: { id: ADMIN_ID },
    profile: { id: ADMIN_ID, role: "admin", status: "active" },
  };

  const response = await route.GET();
  assert.equal(response.status, 200);
  assertPrivateHeaders(response);
  assert.equal(state.query.table, "media_assets");
  assert.equal(
    state.query.columns,
    "id,title,alt_text,bucket,path,mime_type,size_bytes,created_at",
  );
  assert.equal(state.query.limit, 100);

  const body = await response.json();
  assert.equal(body.assets.length, 1);
  assert.equal(body.assets[0].mediaUrl, "/api/media/uploads/photo.png");
  assert.equal(body.assets[0].uploaded_by, undefined);
});

test("admin media route supports super_admin and hides unsafe storage paths", async () => {
  resetState();
  state.access = {
    kind: "active",
    user: { id: ADMIN_ID },
    profile: { id: ADMIN_ID, role: "super_admin", status: "active" },
  };
  state.result.data[0].path = "uploads/../secret.png";

  const response = await route.GET();
  assert.equal(response.status, 200);
  assertPrivateHeaders(response);
  const body = await response.json();
  assert.equal(body.assets[0].mediaUrl, "");
});

test("admin media route returns private 500 headers on database failure", async () => {
  resetState();
  state.access = {
    kind: "active",
    user: { id: ADMIN_ID },
    profile: { id: ADMIN_ID, role: "admin", status: "active" },
  };
  state.result = { data: null, error: { message: "db down" } };

  const response = await route.GET();
  assert.equal(response.status, 500);
  assertPrivateHeaders(response);
  assert.deepEqual(await response.json(), { error: "load_failed" });
});

test("admin media route rejects every non-admin access before querying Supabase", async () => {
  const denied = [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ADMIN_ID } },
    {
      kind: "pending",
      user: { id: ADMIN_ID },
      profile: { id: ADMIN_ID, role: "member", status: "pending" },
    },
    {
      kind: "rejected",
      user: { id: ADMIN_ID },
      profile: { id: ADMIN_ID, role: "member", status: "rejected" },
    },
    {
      kind: "revoked",
      user: { id: ADMIN_ID },
      profile: { id: ADMIN_ID, role: "admin", status: "revoked" },
    },
    {
      kind: "active",
      user: { id: ADMIN_ID },
      profile: { id: ADMIN_ID, role: "member", status: "active" },
    },
  ];

  for (const access of denied) {
    resetState();
    state.access = access;
    const response = await route.GET();
    assert.equal(response.status, 403, access.kind);
    assertPrivateHeaders(response);
    assert.deepEqual(await response.json(), { error: "not_authorized" });
    assert.equal(state.query, null, "no database query for unauthorized access");
  }
});
