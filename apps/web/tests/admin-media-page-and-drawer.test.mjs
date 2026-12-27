import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const readApp = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("admin media page loads only the displayed columns with an explicit row bound", () => {
  const page = readApp("app/admin/media/page.tsx");
  const query = page.match(/from\("media_assets"\)([\s\S]*?)const assets/)?.[1];

  assert.ok(query, "media_assets query is present");
  assert.match(
    query,
    /\.select\("id,title,alt_text,bucket,path,mime_type,size_bytes,created_at"\)/,
  );
  assert.doesNotMatch(query, /select\("\*"\)/);
  assert.doesNotMatch(query, /uploaded_by/);
  assert.match(query, /\.limit\(100\)/);
  assert.match(page, /await requireActiveAdmin\(\)/);
});

test("admin mobile drawer dialog is unmounted when closed and keeps focus handling", () => {
  const sidebar = readApp("components/admin/admin-sidebar.tsx");
  const drawer = sidebar.match(/\{open \? \([\s\S]*?role="dialog"[\s\S]*?\) : null\}/);

  assert.ok(drawer, "dialog is rendered conditionally when open");
  assert.doesNotMatch(drawer[0], /hidden=\{!open\}/);
  assert.match(drawer[0], /aria-modal="true"/);
  assert.match(drawer[0], /aria-label="Administration menu"/);
  assert.match(sidebar, /if \(!open\) \{[\s\S]*?return;/);
  assert.match(sidebar, /event\.key === "Escape"/);
  assert.match(sidebar, /buttonRef\.current\?\.focus\(\)/);
  assert.match(sidebar, /aria-expanded=\{open\}/);
  assert.match(sidebar, /aria-controls=\{panelId\}/);
});
