import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildAuthCallbackUrl,
  isPublicHttpsOrigin,
  parseConfiguredSiteUrl,
  requiresPublicSiteOrigin,
  resolveActionSiteOrigin,
  resolveMetadataSiteUrl,
  resolveSiteOrigin,
} from "../lib/site-origin.ts";

const productionEnv = { NODE_ENV: "production" };
const productionBuildEnv = {
  NODE_ENV: "production",
  NEXT_PHASE: "phase-production-build",
};
const developmentEnv = { NODE_ENV: "development" };

test("a deployed production runtime requires a public site origin", () => {
  assert.equal(requiresPublicSiteOrigin({ NODE_ENV: "production" }), true);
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

test("loopback, reserved, and non-HTTPS origins are rejected", () => {
  for (const value of [
    "http://club.example.org",
    "https://localhost:3000",
    "https://localhost.",
    "https://app.localhost.",
    "https://localhost..",
    "https://localhost.localdomain",
    "https://printer.local",
    "https://host.internal",
    "https://host.home.arpa",
    "https://127.0.0.1:3000",
    "https://127.0.0.2",
    "https://0.0.0.0",
    "https://10.0.0.1",
    "https://192.168.1.1",
    "https://169.254.169.254",
    "https://[::1]:3000",
    "https://[::]",
    "https://[::ffff:127.0.0.1]",
    "https://[::ffff:7f00:1]",
    "https://[::ffff:10.0.0.1]",
    "https://[fe80::1]",
    "https://[fc00::1]",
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

test("production resolves a valid public HTTPS origin and normalizes it", () => {
  const result = resolveSiteOrigin(
    "https://club.example.org/about?source=test",
    productionEnv,
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.origin, "https://club.example.org");
    assert.equal(result.url.origin, "https://club.example.org");
    assert.equal(
      buildAuthCallbackUrl(result.origin, { invitation: "token-123" }),
      "https://club.example.org/auth/callback?invitation=token-123",
    );
    assert.equal(
      buildAuthCallbackUrl(result.origin, { flow: "recovery" }),
      "https://club.example.org/auth/callback?flow=recovery",
    );
  }

  assert.deepEqual(resolveActionSiteOrigin("https://club.example.org/", productionEnv), {
    ok: true,
    origin: "https://club.example.org",
  });
  assert.equal(
    resolveMetadataSiteUrl("https://club.example.org/about", productionEnv)?.origin,
    "https://club.example.org",
  );
});

test("production missing origin never falls back to localhost", () => {
  for (const value of [null, "", "   "]) {
    const resolved = resolveSiteOrigin(value, productionEnv);
    assert.equal(resolved.ok, false, String(value));
    if (!resolved.ok) {
      assert.equal(resolved.code, "missing");
    }

    const actionResult = resolveActionSiteOrigin(value, productionEnv);
    assert.equal(actionResult.ok, false, String(value));
    if (!actionResult.ok) {
      assert.match(actionResult.error, /public site URL/i);
    }

    assert.throws(
      () => resolveMetadataSiteUrl(value, productionEnv),
      /configured in production/,
    );
  }
});

test("production rejects malformed origins with controlled action errors", () => {
  for (const value of ["not a url", "ftp://club.example.org"]) {
    const resolved = resolveSiteOrigin(value, productionEnv);
    assert.equal(resolved.ok, false, value);
    if (!resolved.ok) {
      assert.equal(resolved.code, "malformed", value);
    }

    const actionResult = resolveActionSiteOrigin(value, productionEnv);
    assert.equal(actionResult.ok, false, value);
    if (!actionResult.ok) {
      assert.match(actionResult.error, /public site URL/i);
    }

    assert.throws(
      () => resolveMetadataSiteUrl(value, productionEnv),
      /absolute URL|http or https/,
    );
  }
});

test("production rejects non-HTTPS and loopback-equivalent origins as insecure", () => {
  for (const value of [
    "http://club.example.org",
    "https://localhost:3000",
    "https://localhost.",
    "https://app.localhost.",
    "https://127.0.0.2",
    "https://0.0.0.0",
    "https://10.0.0.1",
    "https://192.168.1.1",
    "https://[::1]:3000",
    "https://[::]",
    "https://[::ffff:127.0.0.1]",
    "https://[::ffff:7f00:1]",
    "https://[fc00::1]",
    "https://app.localhost",
  ]) {
    const resolved = resolveSiteOrigin(value, productionEnv);
    assert.equal(resolved.ok, false, value);
    if (!resolved.ok) {
      assert.equal(resolved.code, "insecure", value);
    }

    const actionResult = resolveActionSiteOrigin(value, productionEnv);
    assert.equal(actionResult.ok, false, value);
    if (!actionResult.ok) {
      assert.match(actionResult.error, /public site URL/i);
    }

    assert.throws(
      () => resolveMetadataSiteUrl(value, productionEnv),
      /public HTTPS origin/,
    );
  }
});

test("development and local production builds may fall back for actions only", () => {
  for (const env of [developmentEnv, productionBuildEnv]) {
    const resolved = resolveSiteOrigin(null, env);
    assert.equal(resolved.ok, true);
    if (resolved.ok) {
      assert.equal(resolved.origin, "http://127.0.0.1:3000");
    }

    assert.deepEqual(resolveActionSiteOrigin(null, env), {
      ok: true,
      origin: "http://127.0.0.1:3000",
    });
    assert.equal(resolveMetadataSiteUrl(null, env), undefined);
  }

  assert.equal(
    resolveMetadataSiteUrl("http://localhost:3000", productionBuildEnv)?.origin,
    "http://localhost:3000",
  );
  assert.equal(
    resolveSiteOrigin("http://localhost:3000", developmentEnv).ok,
    true,
  );
});

test("malformed configured origins still fail outside production", () => {
  for (const env of [developmentEnv, productionBuildEnv]) {
    assert.equal(resolveSiteOrigin("not a url", env).ok, false);
    assert.throws(
      () => resolveMetadataSiteUrl("not a url", env),
      /absolute URL/,
    );
  }
});
