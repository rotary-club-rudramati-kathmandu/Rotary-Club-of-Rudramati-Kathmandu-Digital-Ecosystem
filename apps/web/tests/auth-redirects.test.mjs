import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultDashboardForRole,
  isRedirectAllowedForRole,
  resolvePostLoginDestination,
  sanitizeInternalRedirectPath,
} from "../lib/auth-redirects.ts";

test("default dashboards route by active role", () => {
  assert.equal(defaultDashboardForRole("member"), "/member");
  assert.equal(defaultDashboardForRole("admin"), "/admin");
  assert.equal(defaultDashboardForRole("super_admin"), "/admin");
});

test("sanitizeInternalRedirectPath accepts only internal relative paths", () => {
  assert.equal(sanitizeInternalRedirectPath("/member/profile"), "/member/profile");
  assert.equal(sanitizeInternalRedirectPath("/admin/members?tab=pending"), "/admin/members?tab=pending");
  assert.equal(sanitizeInternalRedirectPath("https://evil.example"), null);
  assert.equal(sanitizeInternalRedirectPath("//evil.example"), null);
  assert.equal(sanitizeInternalRedirectPath("javascript:alert(1)"), null);
  assert.equal(sanitizeInternalRedirectPath("/\\evil"), null);
  assert.equal(sanitizeInternalRedirectPath(""), null);
});

test("role-incompatible admin destinations are rejected for members", () => {
  assert.equal(isRedirectAllowedForRole("/admin/members", "member"), false);
  assert.equal(isRedirectAllowedForRole("/admin", "member"), false);
  assert.equal(isRedirectAllowedForRole("/admin/members", "admin"), true);
  assert.equal(isRedirectAllowedForRole("/admin/members", "super_admin"), true);
});

test("resolvePostLoginDestination preserves valid internal next for allowed role", () => {
  assert.equal(resolvePostLoginDestination({ role: "member", requestedNext: "/member/profile" }), "/member/profile");
  assert.equal(resolvePostLoginDestination({ role: "admin", requestedNext: "/admin/members" }), "/admin/members");
});

test("resolvePostLoginDestination rejects external and role-incompatible next", () => {
  assert.equal(resolvePostLoginDestination({ role: "member", requestedNext: "https://evil.example" }), "/member");
  assert.equal(resolvePostLoginDestination({ role: "member", requestedNext: "//evil.example" }), "/member");
  assert.equal(resolvePostLoginDestination({ role: "member", requestedNext: "/admin" }), "/member");
  assert.equal(resolvePostLoginDestination({ role: "admin", requestedNext: "/login" }), "/admin");
});

test("sanitizeInternalRedirectPath decodes encoded admin paths and still enforces role rules", () => {
  assert.equal(sanitizeInternalRedirectPath("/%61dmin?tab=1"), "/admin?tab=1");
  assert.equal(isRedirectAllowedForRole("/%61dmin?tab=1", "member"), false);
  assert.equal(isRedirectAllowedForRole("/%61dmin?tab=1", "admin"), true);
  assert.equal(resolvePostLoginDestination({ role: "member", requestedNext: "/%61dmin?tab=1" }), "/member");
});

test("sanitizeInternalRedirectPath rejects encoded slashes and traversal tricks", () => {
  assert.equal(sanitizeInternalRedirectPath("/member/%2e%2e/admin"), null);
  assert.equal(sanitizeInternalRedirectPath("/member/%2Fadmin"), null);
  assert.equal(sanitizeInternalRedirectPath("/member/..;/admin"), "/member/..;/admin"); // literal segment text, not traversal
});
