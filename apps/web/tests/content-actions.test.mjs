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

const ACTOR_ID = "00000000-0000-4000-8000-000000000801";
const ORIGINAL_CREATOR_ID = "00000000-0000-4000-8000-000000000802";
const CLUB_ID = "00000000-0000-4000-8000-000000000851";
const OTHER_CLUB_ID = "00000000-0000-4000-8000-000000000852";
const PROJECT_ID = "00000000-0000-4000-8000-000000000861";
const NEWS_ID = "00000000-0000-4000-8000-000000000862";
const ANNOUNCEMENT_ID = "00000000-0000-4000-8000-000000000863";
const EVENT_ID = "00000000-0000-4000-8000-000000000864";
const CLUB_SLUG = "portal-child-a";

const profileRow = (role = "admin", overrides = {}) => ({
  id: ACTOR_ID,
  email: "content-actor@example.invalid",
  display_name: "Content Actor",
  role,
  status: "active",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
  approved_at: "2026-12-02T00:00:00.000Z",
  ...overrides,
});

const activeAccess = (role = "admin") => ({
  kind: "active",
  user: { id: ACTOR_ID, email: "content-actor@example.invalid" },
  profile: profileRow(role),
});

const state = {};

function resetState() {
  state.access = activeAccess("admin");
  state.membership = {
    data: { role: "admin", status: "active" },
    error: null,
  };
  state.existing = {};
  state.insertResults = {};
  state.mutationResults = {};
  state.uploadResult = { error: null };
  state.removeResult = { error: null };
  state.publicUrl = {
    data: {
      publicUrl:
        "https://storage.example.invalid/storage/v1/object/public/club-media/mock.png",
    },
  };
  state.calls = {
    queries: [],
    storage: [],
    revalidate: [],
    redirects: [],
  };
}

resetState();

function queryBuilder(table) {
  const record = {
    table,
    operation: null,
    columns: null,
    filters: [],
    payload: null,
    single: false,
  };
  state.calls.queries.push(record);

  const resolve = () => {
    if (record.operation === "insert") {
      return state.insertResults[table] ?? { error: null };
    }
    if (
      record.operation === "update" ||
      record.operation === "delete"
    ) {
      return (
        state.mutationResults[`${record.operation}:${table}`] ?? {
          error: null,
        }
      );
    }
    if (table === "club_memberships") {
      return state.membership;
    }
    return state.existing[table] ?? { data: null, error: null };
  };

  const builder = {
    select(columns) {
      record.operation = "select";
      record.columns = columns;
      return builder;
    },
    insert(payload) {
      record.operation = "insert";
      record.payload = payload;
      return Promise.resolve(resolve());
    },
    update(payload) {
      record.operation = "update";
      record.payload = payload;
      return builder;
    },
    delete() {
      record.operation = "delete";
      return builder;
    },
    eq(column, value) {
      record.filters.push({ column, value });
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
    from: (table) => queryBuilder(table),
    storage: {
      from: (bucket) => ({
        upload: async (path, file, options) => {
          state.calls.storage.push({
            bucket,
            operation: "upload",
            path,
            file: { name: file.name, size: file.size, type: file.type },
            options,
          });
          return state.uploadResult;
        },
        remove: async (paths) => {
          state.calls.storage.push({
            bucket,
            operation: "remove",
            paths,
          });
          return state.removeResult;
        },
        getPublicUrl: (path) => {
          state.calls.storage.push({
            bucket,
            operation: "getPublicUrl",
            path,
          });
          return state.publicUrl;
        },
      }),
    },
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

const content = await import(web("app/actions/content.ts"));

function form(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (value instanceof File) {
      formData.set(key, value);
    } else if (value !== undefined) {
      formData.set(key, String(value));
    }
  }
  return formData;
}

function projectForm(overrides = {}) {
  return form({
    title: "Portal Service Project",
    slug: "",
    summary: "Hands-on service project for the local community.",
    body: "Project body content.",
    category: "Community Service",
    location: "Kathmandu",
    projectDate: "2026-12-20",
    imageUrl: "",
    status: "draft",
    visibility: "public",
    ...overrides,
  });
}

function newsForm(overrides = {}) {
  return form({
    title: "Portal News Update",
    slug: "",
    summary: "Short summary for the news update.",
    body: "Full news article body.",
    category: "Club News",
    imageUrl: "https://images.example.invalid/news.jpg",
    status: "draft",
    visibility: "public",
    ...overrides,
  });
}

function announcementForm(overrides = {}) {
  return form({
    title: "Portal Announcement",
    body: "Announcement body content.",
    status: "draft",
    visibility: "public",
    ...overrides,
  });
}

function eventForm(overrides = {}) {
  return form({
    title: "Portal Community Event",
    slug: "",
    description: "Event description for members and guests.",
    location: "Kathmandu",
    startsAt: "2026-12-25T10:00:00.000Z",
    endsAt: "2026-12-25T12:00:00.000Z",
    status: "draft",
    visibility: "public",
    ...overrides,
  });
}

test("content actions reject unauthenticated and non-active callers before querying", async () => {
  for (const access of [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ACTOR_ID } },
    { kind: "pending", profile: profileRow("member", { status: "pending" }) },
    { kind: "rejected", profile: profileRow("member", { status: "rejected" }) },
    { kind: "revoked", profile: profileRow("member", { status: "revoked" }) },
  ]) {
    resetState();
    state.access = access;
    const project = await content.saveProjectAction({}, projectForm());
    assert.deepEqual(project, {
      error: "Administrator access is required.",
    });
    const news = await content.saveNewsAction({}, newsForm());
    assert.deepEqual(news, { error: "Administrator access is required." });
    const announcement = await content.saveAnnouncementAction(
      {},
      announcementForm(),
    );
    assert.deepEqual(announcement, {
      error: "Administrator access is required.",
    });
    const event = await content.saveEventAction({}, eventForm());
    assert.deepEqual(event, { error: "Administrator access is required." });
    const deleted = await content.deleteContentAction(
      {},
      form({ kind: "projects", id: PROJECT_ID }),
    );
    assert.deepEqual(deleted, {
      error: "Administrator access is required.",
    });
    assert.deepEqual(state.calls.queries, []);
  }
});

test("content actions enforce global admin or active club-admin scope", async () => {
  resetState();
  state.access = activeAccess("member");
  const globalDenied = await content.saveProjectAction({}, projectForm());
  assert.deepEqual(globalDenied, {
    error: "Administrator access is required.",
  });
  assert.deepEqual(state.calls.queries, []);

  resetState();
  state.access = activeAccess("member");
  state.membership = {
    data: { role: "member", status: "active" },
    error: null,
  };
  const clubMemberDenied = await content.saveProjectAction(
    {},
    projectForm({ clubId: CLUB_ID, clubSlug: CLUB_SLUG }),
  );
  assert.deepEqual(clubMemberDenied, {
    error: "Administrator access is required.",
  });
  const membershipLoad = state.calls.queries.find(
    (query) => query.table === "club_memberships",
  );
  assert.deepEqual(membershipLoad.filters, [
    { column: "club_id", value: CLUB_ID },
    { column: "user_id", value: ACTOR_ID },
    { column: "status", value: "active" },
  ]);
  assert.equal(
    state.calls.queries.some((query) => query.operation === "insert"),
    false,
  );

  resetState();
  state.access = activeAccess("member");
  state.membership = {
    data: null,
    error: { message: "db down" },
  };
  const queryErrorDenied = await content.saveProjectAction(
    {},
    projectForm({ clubId: CLUB_ID, clubSlug: CLUB_SLUG }),
  );
  assert.deepEqual(queryErrorDenied, {
    error: "Administrator access is required.",
  });

  resetState();
  state.access = activeAccess("member");
  state.membership = {
    data: { role: "admin", status: "active" },
    error: null,
  };
  const clubAdminAllowed = await content.saveProjectAction(
    {},
    projectForm({ clubId: CLUB_ID, clubSlug: CLUB_SLUG }),
  );
  assert.deepEqual(clubAdminAllowed, {
    message: "Project saved as draft.",
  });
  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "projects");
  assert.equal(insert.payload.club_id, CLUB_ID);

  resetState();
  state.access = activeAccess("admin");
  const mainAdminClubAllowed = await content.saveProjectAction(
    {},
    projectForm({ clubId: CLUB_ID, clubSlug: CLUB_SLUG }),
  );
  assert.deepEqual(mainAdminClubAllowed, {
    message: "Project saved as draft.",
  });
  assert.equal(
    state.calls.queries.some((query) => query.table === "club_memberships"),
    false,
    "main admins do not need a club membership row for club content",
  );
});

test("saveProjectAction creates and updates projects with scoped metadata and revalidation", async () => {
  resetState();
  const created = await content.saveProjectAction(
    {},
    projectForm({
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      featured: "on",
    }),
  );
  assert.deepEqual(created, { message: "Project saved as draft." });
  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "projects");
  assert.equal(insert.payload.slug, "portal-service-project");
  assert.equal(insert.payload.club_id, CLUB_ID);
  assert.equal(insert.payload.featured, true);
  assert.equal(insert.payload.created_by, ACTOR_ID);
  assert.equal(insert.payload.published_at, null);
  assert.equal(insert.payload.image_url, null);
  assert.deepEqual(state.calls.revalidate, [
    "/admin",
    "/admin/projects",
    "/projects",
    "/",
    `/clubs/${CLUB_SLUG}`,
    `/clubs/${CLUB_SLUG}/projects`,
  ]);

  resetState();
  state.existing.projects = {
    data: {
      id: PROJECT_ID,
      published_at: "2026-11-01T00:00:00.000Z",
      created_by: ORIGINAL_CREATOR_ID,
      club_id: CLUB_ID,
    },
    error: null,
  };
  const updated = await content.saveProjectAction(
    {},
    projectForm({
      id: PROJECT_ID,
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      title: "Updated Service Project",
      slug: "updated-project",
      status: "published",
    }),
  );
  assert.deepEqual(updated, {
    message: "Project saved and published.",
  });
  const select = state.calls.queries.find(
    (query) => query.operation === "select",
  );
  assert.equal(select.table, "projects");
  assert.deepEqual(select.filters, [{ column: "id", value: PROJECT_ID }]);
  const update = state.calls.queries.find(
    (query) => query.operation === "update",
  );
  assert.equal(update.table, "projects");
  assert.deepEqual(update.filters, [{ column: "id", value: PROJECT_ID }]);
  assert.equal(update.payload.created_by, ORIGINAL_CREATOR_ID);
  assert.equal(update.payload.published_at, "2026-11-01T00:00:00.000Z");
  assert.equal(update.payload.slug, "updated-project");
  assert.equal(update.payload.club_id, CLUB_ID);
  assert.ok(state.calls.revalidate.includes("/projects/updated-project"));
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}/projects`));
});

test("saveProjectAction denies cross-club updates and maps persistence errors", async () => {
  resetState();
  state.existing.projects = {
    data: {
      id: PROJECT_ID,
      published_at: null,
      created_by: ORIGINAL_CREATOR_ID,
      club_id: OTHER_CLUB_ID,
    },
    error: null,
  };
  const crossClub = await content.saveProjectAction(
    {},
    projectForm({
      id: PROJECT_ID,
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      slug: "cross-club-project",
    }),
  );
  assert.deepEqual(crossClub, {
    error: "The project could not be found.",
  });
  assert.equal(
    state.calls.queries.some((query) => query.operation === "update"),
    false,
  );

  resetState();
  const missing = await content.saveProjectAction(
    {},
    projectForm({
      id: PROJECT_ID,
      clubId: CLUB_ID,
      slug: "missing-project",
    }),
  );
  assert.deepEqual(missing, {
    error: "The project could not be found.",
  });

  resetState();
  state.insertResults.projects = {
    error: { message: "duplicate key value violates unique constraint" },
  };
  const duplicate = await content.saveProjectAction({}, projectForm());
  assert.deepEqual(duplicate, {
    error: "A record with this slug already exists.",
  });

  resetState();
  state.insertResults.projects = {
    error: { message: "new row violates row-level security policy" },
  };
  const rls = await content.saveProjectAction({}, projectForm());
  assert.deepEqual(rls, {
    error: "Your account is not allowed to change this content.",
  });
  assert.deepEqual(state.calls.revalidate, []);

  resetState();
  const invalid = await content.saveProjectAction(
    {},
    projectForm({ title: "   " }),
  );
  assert.equal(typeof invalid.error, "string");
  assert.deepEqual(state.calls.queries, []);
});

test("saveNewsAction maps article fields, author metadata and publication state", async () => {
  resetState();
  const created = await content.saveNewsAction(
    {},
    newsForm({ status: "published", imageUrl: "https://images.example.invalid/cover.jpg" }),
  );
  assert.deepEqual(created, {
    message: "Article saved and published.",
  });
  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "news_articles");
  assert.equal(insert.payload.slug, "portal-news-update");
  assert.equal(insert.payload.club_id, null);
  assert.equal(
    insert.payload.cover_image_url,
    "https://images.example.invalid/cover.jpg",
  );
  assert.equal(insert.payload.author_id, ACTOR_ID);
  assert.equal("created_by" in insert.payload, false);
  assert.equal(typeof insert.payload.published_at, "string");
  assert.deepEqual(state.calls.revalidate, [
    "/admin",
    "/admin/news",
    "/news",
    "/",
  ]);

  resetState();
  state.access = activeAccess("member");
  state.membership = { data: { role: "admin", status: "active" }, error: null };
  state.existing.news_articles = {
    data: {
      id: NEWS_ID,
      published_at: null,
      author_id: ORIGINAL_CREATOR_ID,
      club_id: CLUB_ID,
    },
    error: null,
  };
  const updated = await content.saveNewsAction(
    {},
    newsForm({
      id: NEWS_ID,
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      title: "Updated Club Article",
      slug: "updated-club-article",
      status: "published",
    }),
  );
  assert.deepEqual(updated, { message: "Article saved and published." });
  const update = state.calls.queries.find(
    (query) => query.operation === "update",
  );
  assert.equal(update.payload.author_id, ORIGINAL_CREATOR_ID);
  assert.equal(update.payload.club_id, CLUB_ID);
  assert.equal(typeof update.payload.published_at, "string");
  assert.ok(state.calls.revalidate.includes("/news/updated-club-article"));
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}/news`));
});

test("saveAnnouncementAction validates input and persists pinned state", async () => {
  resetState();
  const invalid = await content.saveAnnouncementAction(
    {},
    announcementForm({ body: "   " }),
  );
  assert.equal(typeof invalid.error, "string");
  assert.deepEqual(state.calls.queries, []);

  resetState();
  const created = await content.saveAnnouncementAction(
    {},
    announcementForm({ pinned: "on" }),
  );
  assert.deepEqual(created, {
    message: "Announcement saved as draft.",
  });
  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "announcements");
  assert.equal(insert.payload.pinned, true);
  assert.equal(insert.payload.club_id, null);
  assert.equal(insert.payload.created_by, ACTOR_ID);
  assert.equal(insert.payload.published_at, null);
  assert.deepEqual(state.calls.revalidate, [
    "/admin",
    "/admin/announcements",
    "/announcements",
    "/",
  ]);

  resetState();
  state.existing.announcements = {
    data: {
      id: ANNOUNCEMENT_ID,
      published_at: "2026-12-05T00:00:00.000Z",
      created_by: ORIGINAL_CREATOR_ID,
      club_id: CLUB_ID,
    },
    error: null,
  };
  const updated = await content.saveAnnouncementAction(
    {},
    announcementForm({
      id: ANNOUNCEMENT_ID,
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      status: "published",
    }),
  );
  assert.deepEqual(updated, {
    message: "Announcement saved and published.",
  });
  const update = state.calls.queries.find(
    (query) => query.operation === "update",
  );
  assert.equal(update.payload.created_by, ORIGINAL_CREATOR_ID);
  assert.equal(update.payload.published_at, "2026-12-05T00:00:00.000Z");
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}/announcements`));
});

test("saveEventAction persists ISO dates and rejects invalid date ranges", async () => {
  resetState();
  const invalidRange = await content.saveEventAction(
    {},
    eventForm({
      startsAt: "2026-12-25T12:00:00.000Z",
      endsAt: "2026-12-25T10:00:00.000Z",
    }),
  );
  assert.deepEqual(invalidRange, {
    error: "End time must be after the start time.",
  });
  assert.deepEqual(state.calls.queries, []);

  resetState();
  state.access = activeAccess("member");
  state.membership = { data: { role: "admin", status: "active" }, error: null };
  const created = await content.saveEventAction(
    {},
    eventForm({
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
      location: "  ",
    }),
  );
  assert.deepEqual(created, {
    message: "Event saved as draft.",
  });
  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "events");
  assert.equal(insert.payload.slug, "portal-community-event");
  assert.equal(insert.payload.club_id, CLUB_ID);
  assert.equal(insert.payload.location, null);
  assert.equal(insert.payload.starts_at, "2026-12-25T10:00:00.000Z");
  assert.equal(insert.payload.ends_at, "2026-12-25T12:00:00.000Z");
  assert.equal(insert.payload.created_by, ACTOR_ID);
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}/events`));

  resetState();
  const invalidDate = await content.saveEventAction(
    {},
    eventForm({ startsAt: "not-a-date" }),
  );
  assert.equal(typeof invalidDate.error, "string");
  assert.deepEqual(state.calls.queries, []);
});

test("deleteContentAction validates kind, id and club ownership before deleting", async () => {
  resetState();
  const unknown = await content.deleteContentAction(
    {},
    form({ kind: "users", id: PROJECT_ID }),
  );
  assert.deepEqual(unknown, { error: "Unknown content type." });
  assert.deepEqual(state.calls.queries, []);

  resetState();
  const invalidId = await content.deleteContentAction(
    {},
    form({ kind: "projects", id: "not-a-uuid" }),
  );
  assert.deepEqual(invalidId, { error: "Choose a valid record." });
  assert.deepEqual(state.calls.queries, []);

  resetState();
  const missing = await content.deleteContentAction(
    {},
    form({ kind: "projects", id: PROJECT_ID }),
  );
  assert.deepEqual(missing, { error: "The record could not be found." });
  assert.equal(
    state.calls.queries.some((query) => query.operation === "delete"),
    false,
  );

  resetState();
  state.existing.news_articles = {
    data: { club_id: OTHER_CLUB_ID },
    error: null,
  };
  const crossClub = await content.deleteContentAction(
    {},
    form({
      kind: "news_articles",
      id: NEWS_ID,
      clubId: CLUB_ID,
      clubSlug: CLUB_SLUG,
    }),
  );
  assert.deepEqual(crossClub, {
    error: "The record could not be found.",
  });
  assert.equal(
    state.calls.queries.some((query) => query.operation === "delete"),
    false,
  );
});

test("deleteContentAction deletes then revalidates and redirects for global and club scope", async () => {
  resetState();
  state.existing.projects = {
    data: { club_id: null },
    error: null,
  };
  await assert.rejects(
    () =>
      content.deleteContentAction(
        {},
        form({ kind: "projects", id: PROJECT_ID }),
      ),
    /NEXT_REDIRECT:\/admin\/projects/,
  );
  const deletion = state.calls.queries.find(
    (query) => query.operation === "delete",
  );
  assert.equal(deletion.table, "projects");
  assert.deepEqual(deletion.filters, [{ column: "id", value: PROJECT_ID }]);
  assert.deepEqual(state.calls.revalidate, [
    "/admin",
    "/",
    "/projects",
    "/admin/projects",
  ]);
  assert.deepEqual(state.calls.redirects, ["/admin/projects"]);

  resetState();
  state.access = activeAccess("member");
  state.membership = { data: { role: "admin", status: "active" }, error: null };
  state.existing.news_articles = {
    data: { club_id: CLUB_ID },
    error: null,
  };
  await assert.rejects(
    () =>
      content.deleteContentAction(
        {},
        form({
          kind: "news_articles",
          id: NEWS_ID,
          clubId: CLUB_ID,
          clubSlug: CLUB_SLUG,
        }),
      ),
    new RegExp(`NEXT_REDIRECT:/clubs/${CLUB_SLUG}/admin`),
  );
  const clubDeletion = state.calls.queries.find(
    (query) => query.operation === "delete",
  );
  assert.equal(clubDeletion.table, "news_articles");
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}`));
  assert.ok(state.calls.revalidate.includes(`/clubs/${CLUB_SLUG}/news`));
  assert.deepEqual(state.calls.redirects, [`/clubs/${CLUB_SLUG}/admin`]);

  resetState();
  state.existing.events = {
    data: { club_id: null },
    error: null,
  };
  state.mutationResults["delete:events"] = {
    error: { message: "permission denied for table events" },
  };
  const denied = await content.deleteContentAction(
    {},
    form({ kind: "events", id: EVENT_ID }),
  );
  assert.deepEqual(denied, {
    error: "Your account is not allowed to change this content.",
  });
  assert.deepEqual(state.calls.redirects, []);
});

test("uploadMediaAction requires an active main administrator session", async () => {
  for (const access of [
    { kind: "unauthenticated" },
    { kind: "profile-missing", user: { id: ACTOR_ID } },
    { kind: "pending", profile: profileRow("member", { status: "pending" }) },
    activeAccess("member"),
  ]) {
    resetState();
    state.access = access;
    const file = new File([new Uint8Array([1, 2, 3])], "photo.jpg", {
      type: "image/jpeg",
    });
    const result = await content.uploadMediaAction(
      {},
      form({ title: "Portal Photo", altText: "Alt", file }),
    );
    assert.deepEqual(result, {
      error: "Administrator access is required.",
    });
    assert.deepEqual(state.calls.queries, []);
    assert.deepEqual(state.calls.storage, []);
  }
});

test("uploadMediaAction validates metadata and image files before storage writes", async () => {
  resetState();
  const missingFile = await content.uploadMediaAction(
    {},
    form({ title: "Portal Photo", altText: "Alt" }),
  );
  assert.deepEqual(missingFile, { error: "Choose an image file." });

  resetState();
  const emptyFile = await content.uploadMediaAction(
    {},
    form({
      title: "Portal Photo",
      altText: "Alt",
      file: new File([], "empty.png", { type: "image/png" }),
    }),
  );
  assert.deepEqual(emptyFile, { error: "Choose an image file." });

  resetState();
  const oversized = await content.uploadMediaAction(
    {},
    form({
      title: "Portal Photo",
      altText: "Alt",
      file: new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.jpg", {
        type: "image/jpeg",
      }),
    }),
  );
  assert.deepEqual(oversized, {
    error: "The image must be 5 MB or smaller.",
  });

  resetState();
  const disallowed = await content.uploadMediaAction(
    {},
    form({
      title: "Portal Photo",
      altText: "Alt",
      file: new File(["plain text"], "notes.txt", { type: "text/plain" }),
    }),
  );
  assert.deepEqual(disallowed, {
    error: "Use a JPEG, PNG, WebP or GIF image.",
  });

  resetState();
  const invalidTitle = await content.uploadMediaAction(
    {},
    form({
      title: "   ",
      altText: "Alt",
      file: new File([new Uint8Array([1])], "photo.png", {
        type: "image/png",
      }),
    }),
  );
  assert.equal(typeof invalidTitle.error, "string");
  assert.deepEqual(state.calls.storage, []);
  assert.equal(
    state.calls.queries.some((query) => query.operation === "insert"),
    false,
  );
});

test("uploadMediaAction uploads under uploads/ and inserts media metadata", async () => {
  resetState();
  state.access = activeAccess("admin");
  const file = new File([new Uint8Array([1, 2, 3, 4])], "Photo.PNG", {
    type: "image/png",
  });
  const result = await content.uploadMediaAction(
    {},
    form({ title: " Portal Photo ", altText: " Club service photo ", file }),
  );
  assert.match(
    result.message,
    /^Image uploaded\. Public URL: https:\/\/storage\.example\.invalid\/storage\/v1\/object\/public\/club-media\/mock\.png$/,
  );
  assert.equal(state.calls.storage.length, 2);
  const upload = state.calls.storage[0];
  assert.equal(upload.bucket, "club-media");
  assert.equal(upload.operation, "upload");
  assert.match(upload.path, /^uploads\/[0-9a-f-]{36}\.png$/);
  assert.deepEqual(upload.options, {
    contentType: "image/png",
    upsert: false,
  });
  assert.deepEqual(upload.file, {
    name: "Photo.PNG",
    size: 4,
    type: "image/png",
  });

  const insert = state.calls.queries.find(
    (query) => query.operation === "insert",
  );
  assert.equal(insert.table, "media_assets");
  assert.deepEqual(insert.payload, {
    bucket: "club-media",
    path: upload.path,
    title: "Portal Photo",
    alt_text: "Club service photo",
    mime_type: "image/png",
    size_bytes: 4,
    uploaded_by: ACTOR_ID,
  });
  assert.deepEqual(state.calls.revalidate, ["/admin/media"]);
  assert.deepEqual(state.calls.storage[1], {
    bucket: "club-media",
    operation: "getPublicUrl",
    path: upload.path,
  });
});

test("uploadMediaAction reports upload errors and removes storage on metadata insert failure", async () => {
  resetState();
  state.uploadResult = { error: { message: "storage rls denied" } };
  const file = new File([new Uint8Array([1, 2, 3])], "photo.webp", {
    type: "image/webp",
  });
  const uploadFailed = await content.uploadMediaAction(
    {},
    form({ title: "Portal Photo", file }),
  );
  assert.deepEqual(uploadFailed, {
    error:
      "The image could not be uploaded. Check storage access and try again.",
  });
  assert.equal(
    state.calls.queries.some((query) => query.operation === "insert"),
    false,
  );

  resetState();
  state.insertResults.media_assets = {
    error: { message: "database unavailable" },
  };
  const insertFailed = await content.uploadMediaAction(
    {},
    form({ title: "Portal Photo", altText: "", file }),
  );
  assert.deepEqual(insertFailed, {
    error: "The image record could not be saved.",
  });
  const upload = state.calls.storage.find(
    (call) => call.operation === "upload",
  );
  assert.deepEqual(state.calls.storage[1], {
    bucket: "club-media",
    operation: "remove",
    paths: [upload.path],
  });
  assert.deepEqual(state.calls.revalidate, []);
});
