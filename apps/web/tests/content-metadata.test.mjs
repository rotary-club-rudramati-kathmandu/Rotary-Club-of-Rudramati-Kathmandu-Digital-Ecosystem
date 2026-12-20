import test from "node:test";
import assert from "node:assert/strict";

import { resolveContentWriteMetadata } from "../lib/content-metadata.ts";

test("create draft sets creator and keeps published_at null", () => {
  const result = resolveContentWriteMetadata({
    existing: null,
    status: "draft",
    actorId: "user-2",
    nowIso: "2026-12-19T10:00:00.000Z",
    creatorField: "created_by",
  });

  assert.deepEqual(result, {
    published_at: null,
    created_by: "user-2",
  });
});

test("first publish sets published_at once", () => {
  const result = resolveContentWriteMetadata({
    existing: { created_by: "user-1", published_at: null },
    status: "published",
    actorId: "user-2",
    nowIso: "2026-12-19T10:00:00.000Z",
    creatorField: "created_by",
  });

  assert.deepEqual(result, {
    published_at: "2026-12-19T10:00:00.000Z",
    created_by: "user-1",
  });
});

test("editing a published record preserves original creator and published_at", () => {
  const result = resolveContentWriteMetadata({
    existing: { author_id: "user-1", published_at: "2026-12-01T08:00:00.000Z" },
    status: "published",
    actorId: "user-9",
    nowIso: "2026-12-19T10:00:00.000Z",
    creatorField: "author_id",
  });

  assert.deepEqual(result, {
    published_at: "2026-12-01T08:00:00.000Z",
    author_id: "user-1",
  });
});

test("unpublish preserves historical published_at and creator", () => {
  const result = resolveContentWriteMetadata({
    existing: { created_by: "user-1", published_at: "2026-12-01T08:00:00.000Z" },
    status: "draft",
    actorId: "user-9",
    nowIso: "2026-12-19T10:00:00.000Z",
    creatorField: "created_by",
  });

  assert.deepEqual(result, {
    published_at: "2026-12-01T08:00:00.000Z",
    created_by: "user-1",
  });
});

test("republish preserves historical published_at", () => {
  const result = resolveContentWriteMetadata({
    existing: { created_by: "user-1", published_at: "2026-12-01T08:00:00.000Z" },
    status: "published",
    actorId: "user-9",
    nowIso: "2026-12-19T10:00:00.000Z",
    creatorField: "created_by",
  });

  assert.deepEqual(result, {
    published_at: "2026-12-01T08:00:00.000Z",
    created_by: "user-1",
  });
});
