import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getTrustedOrigins,
  isTrustedRequestOrigin,
  normalizeOrigin,
} from "../lib/request-origin.ts";

const siteUrl = "http://127.0.0.1:3001";

test("a loopback origin stays valid when the framework canonicalises request.url", () => {
  // Regression: Next.js dev reported request.url as http://localhost:3001 for
  // a request served at http://127.0.0.1:3001, so the old exact comparison
  // rejected the browser's genuine same-origin POST with "Invalid request
  // origin" and invitation/recovery links never completed.
  assert.equal(
    isTrustedRequestOrigin({
      origin: "http://127.0.0.1:3001",
      host: "127.0.0.1:3001",
      requestUrl: "http://localhost:3001/auth/complete-session",
      siteUrl,
    }),
    true,
  );
});

test("the localhost origin is trusted when the host header matches", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: "http://localhost:3001",
      host: "localhost:3001",
      requestUrl: "http://localhost:3001/auth/complete-session",
      siteUrl,
    }),
    true,
  );
});

test("a configured public site origin is trusted in production", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: "https://club.example.org",
      host: "club.example.org",
      forwardedProto: "https",
      requestUrl: "https://internal-upstream/auth/complete-session",
      siteUrl: "https://club.example.org",
    }),
    true,
  );
});

test("a forwarded https protocol is used for the host origin", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: "https://club.example.org",
      host: "club.example.org",
      forwardedProto: "https, http",
      requestUrl: "http://10.0.0.4:8080/auth/complete-session",
    }),
    true,
  );
});

test("another site is rejected", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: "https://evil.example",
      host: "127.0.0.1:3001",
      requestUrl: "http://localhost:3001/auth/complete-session",
      siteUrl,
    }),
    false,
  );
});

test("a missing origin is rejected", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: null,
      host: "127.0.0.1:3001",
      requestUrl: "http://localhost:3001/auth/complete-session",
      siteUrl,
    }),
    false,
  );
});

test("an unparsable origin is rejected", () => {
  assert.equal(
    isTrustedRequestOrigin({
      origin: "null",
      host: "127.0.0.1:3001",
      requestUrl: "http://localhost:3001/auth/complete-session",
      siteUrl,
    }),
    false,
  );
});

test("a host header containing a path is ignored", () => {
  const trusted = getTrustedOrigins({
    origin: null,
    host: "127.0.0.1:3001/evil",
    requestUrl: "http://localhost:3001/auth/complete-session",
    siteUrl: null,
  });

  assert.equal(trusted.has("http://127.0.0.1:3001"), false);
});

test("normalizeOrigin keeps only http and https origins", () => {
  assert.equal(normalizeOrigin("https://club.example.org/path"), "https://club.example.org");
  assert.equal(normalizeOrigin("javascript:alert(1)"), null);
  assert.equal(normalizeOrigin("not a url"), null);
});
