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
    if (specifier === "@rotary/shared") {
      return { url: new URL("index.ts", sharedRoot).href, shortCircuit: true };
    }
    if (
      specifier === "next/cache" ||
      specifier === "next/navigation"
    ) {
      return { url: nextModule(specifier.slice("next/".length)), shortCircuit: true };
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

const ACTOR_ID = "00000000-0000-4000-8000-000000000901";
const RECORD_ID = "00000000-0000-4000-8000-000000000902";
const activeAccess = (role = "admin") => ({
  kind: "active",
  user: { id: ACTOR_ID, email: "admin@example.invalid" },
  profile: {
    id: ACTOR_ID,
    email: "admin@example.invalid",
    display_name: "Content Admin",
    role,
    status: "active",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    approved_at: "2026-12-02T00:00:00.000Z",
  },
});

const state = {};
function resetState() {
  state.access = activeAccess();
  state.insertResult = { error: null };
  state.updateResult = { error: null };
  state.existing = { data: null, error: null };
  state.calls = {
    insert: [],
    update: [],
    selects: [],
    worker: [],
    revalidate: [],
  };
}
resetState();

function fakeSupabaseServer() {
  return {
    from: (table) => ({
      select: (columns) => ({
        eq: (column, value) => ({
          maybeSingle: async () => {
            state.calls.selects.push({ table, columns, column, value });
            return state.existing;
          },
        }),
      }),
      insert: async (payload) => {
        state.calls.insert.push({ table, payload });
        return state.insertResult;
      },
      update: (payload) => ({
        eq: async (column, value) => {
          state.calls.update.push({ table, payload, column, value });
          return state.updateResult;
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

mock.module(nextModule("navigation"), {
  namedExports: {
    redirect: (path) => {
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

mock.module(web("lib/notifications/queue.ts"), {
  namedExports: {
    processNotificationQueue: async (options) => {
      state.calls.worker.push(options);
      return {
        ok: true,
        processedEvents: 1,
        processedDeliveries: 1,
        skippedDeliveries: 0,
      };
    },
  },
});

const actions = await import(web("app/actions/content.ts"));

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

const projectForm = (status, extra = {}) =>
  form({
    title: "Community project",
    slug: "community-project",
    summary: "A useful club project.",
    body: "Details",
    category: "Community Service",
    location: "Kathmandu",
    projectDate: "2027-01-10",
    imageUrl: "",
    status,
    visibility: "public",
    ...extra,
  });

test("saving a draft project performs no worker call and creates no email work", async () => {
  resetState();
  const result = await actions.saveProjectAction({}, projectForm("draft"));
  assert.deepEqual(result, { message: "Project saved as draft." });
  assert.equal(state.calls.insert.length, 1);
  assert.equal(state.calls.insert[0].payload.status, "draft");
  assert.deepEqual(state.calls.worker, []);
});

test("a failed publication performs no worker call", async () => {
  resetState();
  state.insertResult = { error: { message: "insert failed" } };
  const result = await actions.saveProjectAction({}, projectForm("published"));
  assert.equal(result.error, "The content could not be saved. Please try again.");
  assert.deepEqual(state.calls.worker, []);
});

test("a successful publication commits and wakes the shared notification worker once", async () => {
  resetState();
  const result = await actions.saveProjectAction({}, projectForm("published"));
  assert.deepEqual(result, { message: "Project saved and published." });
  assert.equal(state.calls.insert.length, 1);
  assert.equal(state.calls.insert[0].payload.status, "published");
  assert.equal(state.calls.worker.length, 1);
  assert.equal(state.calls.worker[0].limitEvents, 5);
});

test("unauthorized publication performs no mutation and no worker call", async () => {
  resetState();
  state.access = activeAccess("member");
  const result = await actions.saveProjectAction({}, projectForm("published"));
  assert.deepEqual(result, { error: "Administrator access is required." });
  assert.deepEqual(state.calls.insert, []);
  assert.deepEqual(state.calls.worker, []);
});

test("archiving a published event wakes the worker for cancellation handling", async () => {
  resetState();
  state.existing = {
    data: {
      id: RECORD_ID,
      published_at: "2026-12-01T00:00:00.000Z",
      created_by: ACTOR_ID,
    },
    error: null,
  };
  const result = await actions.saveEventAction(
    {},
    form({
      id: RECORD_ID,
      title: "Monthly meeting",
      slug: "monthly-meeting",
      description: "Club meeting",
      location: "Kathmandu",
      startsAt: "2027-01-10T10:00:00.000Z",
      endsAt: "",
      status: "archived",
      visibility: "public",
    }),
  );
  assert.deepEqual(result, { message: "Event saved as draft." });
  assert.equal(state.calls.update.length, 1);
  assert.equal(state.calls.worker.length, 1);
});

test("all content actions use the shared worker after successful non-draft saves", () => {
  const source = readFileSync(fileURLToPath(web("app/actions/content.ts")), "utf8");
  assert.match(source, /processNotificationQueue/);
  assert.match(source, /if \(input\.status === "published"\) await wakeNotificationWorker\(\)/);
  assert.match(source, /input\.status === "published" \|\| input\.status === "archived"\) await wakeNotificationWorker/);
  assert.match(source, /if \(kind === "events"\) await wakeNotificationWorker\(\)/);
  assert.doesNotMatch(source, /sendApplicationEmail/);
});
