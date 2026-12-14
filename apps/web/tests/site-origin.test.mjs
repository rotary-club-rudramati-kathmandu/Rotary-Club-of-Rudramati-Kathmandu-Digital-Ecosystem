import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isLocalOpenNextPreview,
  isPublicHttpsOrigin,
  parseConfiguredSiteUrl,
  requiresPublicSiteOrigin,
} from "../lib/site-origin.ts";

test("a deployed production runtime requires a public site origin", () => {
  assert.equal(requiresPublicSiteOrigin({ NODE_ENV: "production" }), true);
  assert.equal(
    requiresPublicSiteOrigin({
      NODE_ENV: "production",
      NEXTJS_ENV: "production",
    }),
    true,
  );
});

test("the Wrangler preview is identified by NEXTJS_ENV=development", () => {
  assert.equal(isLocalOpenNextPreview({ NEXTJS_ENV: "development" }), true);
  assert.equal(
    requiresPublicSiteOrigin({
      NODE_ENV: "production",
      NEXTJS_ENV: "development",
    }),
    false,
  );
});

test("other OpenNext environment modes are not treated as local previews", () => {
  assert.equal(isLocalOpenNextPreview({ NEXTJS_ENV: "test" }), false);
  assert.equal(
    requiresPublicSiteOrigin({ NODE_ENV: "production", NEXTJS_ENV: "test" }),
    true,
  );
});

test("a local production build may use a loopback site origin", () => {
  assert.equal(
    requiresPublicSiteOrigin({
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
    }),
    false,
  );
});

test("a development server does not require a public site origin", () => {
  assert.equal(requiresPublicSiteOrigin({ NODE_ENV: "development" }), false);
});

test("a public HTTPS origin is accepted", () => {
  assert.equal(
    isPublicHttpsOrigin(new URL("https://club.example.org")),
    true,
  );
});

test("loopback and non-HTTPS origins are rejected", () => {
  for (const value of [
    "http://club.example.org",
    "https://localhost:3000",
    "https://127.0.0.1:3000",
    "https://[::1]:3000",
    "https://app.localhost",
  ]) {
    assert.equal(isPublicHttpsOrigin(new URL(value)), false, value);
  }
});

test("the configured site URL parser enforces an absolute HTTP(S) URL", () => {
  assert.equal(
    parseConfiguredSiteUrl("http://localhost:3000")?.origin,
    "http://localhost:3000",
  );
  assert.equal(
    parseConfiguredSiteUrl("https://club.example.org")?.origin,
    "https://club.example.org",
  );
  assert.equal(parseConfiguredSiteUrl(""), undefined);
  assert.throws(() => parseConfiguredSiteUrl("not a url"), /absolute URL/);
  assert.throws(
    () => parseConfiguredSiteUrl("ftp://club.example.org"),
    /http or https/,
  );
});
