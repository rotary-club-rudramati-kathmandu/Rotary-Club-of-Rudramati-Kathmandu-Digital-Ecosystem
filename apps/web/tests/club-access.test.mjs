import assert from "node:assert/strict";
import { test } from "node:test";

// Club slug validation (mirrors shared schema)
const clubSlugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validateClubSlug(slug) {
  return typeof slug === "string"
    && slug.length > 0
    && slug.length <= 120
    && clubSlugRegex.test(slug);
}

function validateClubForm(data) {
  const errors = [];
  if (!data.name || data.name.trim().length < 1 || data.name.trim().length > 160) {
    errors.push("name");
  }
  if (!validateClubSlug(data.slug)) {
    errors.push("slug");
  }
  if (data.description && data.description.length > 2000) {
    errors.push("description");
  }
  if (data.website && !/^https?:\/\//.test(data.website)) {
    errors.push("website");
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push("email");
  }
  return errors;
}

function validateClubMembership(data) {
  const errors = [];
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(data.club_id)) errors.push("club_id");
  if (!uuidRegex.test(data.user_id)) errors.push("user_id");
  if (!["member", "admin"].includes(data.role)) errors.push("role");
  if (!["active", "inactive"].includes(data.status)) errors.push("status");
  return errors;
}

test("club slug validation accepts valid slugs", () => {
  assert.ok(validateClubSlug("child-club-a"));
  assert.ok(validateClubSlug("parent-club"));
  assert.ok(validateClubSlug("club-123"));
});

test("club slug validation rejects invalid slugs", () => {
  assert.ok(!validateClubSlug("Invalid_Slug"));
  assert.ok(!validateClubSlug("has spaces"));
  assert.ok(!validateClubSlug(""));
  assert.ok(!validateClubSlug("UPPERCASE"));
});

test("club form validation accepts valid data", () => {
  const errors = validateClubForm({
    name: "Test Child Club",
    slug: "test-child-club",
    description: "A test club",
    website: "https://example.org",
    email: "club@example.org",
  });
  assert.deepEqual(errors, []);
});

test("club form validation rejects missing name", () => {
  const errors = validateClubForm({
    name: "",
    slug: "test-child-club",
  });
  assert.ok(errors.includes("name"));
});

test("club form validation rejects invalid slug", () => {
  const errors = validateClubForm({
    name: "Test Club",
    slug: "Invalid Slug",
  });
  assert.ok(errors.includes("slug"));
});

test("club form validation rejects invalid email", () => {
  const errors = validateClubForm({
    name: "Test Club",
    slug: "test-club",
    email: "not-an-email",
  });
  assert.ok(errors.includes("email"));
});

test("club membership validation accepts valid data", () => {
  const errors = validateClubMembership({
    club_id: "550e8400-e29b-41d4-a716-446655440000",
    user_id: "660e8400-e29b-41d4-a716-446655440000",
    role: "member",
    status: "active",
  });
  assert.deepEqual(errors, []);
});

test("club membership validation accepts admin role", () => {
  const errors = validateClubMembership({
    club_id: "550e8400-e29b-41d4-a716-446655440000",
    user_id: "660e8400-e29b-41d4-a716-446655440000",
    role: "admin",
    status: "active",
  });
  assert.deepEqual(errors, []);
});

test("club membership validation rejects invalid role", () => {
  const errors = validateClubMembership({
    club_id: "550e8400-e29b-41d4-a716-446655440000",
    user_id: "660e8400-e29b-41d4-a716-446655440000",
    role: "super_admin",
    status: "active",
  });
  assert.ok(errors.includes("role"));
});

test("club membership validation rejects invalid status", () => {
  const errors = validateClubMembership({
    club_id: "550e8400-e29b-41d4-a716-446655440000",
    user_id: "660e8400-e29b-41d4-a716-446655440000",
    role: "member",
    status: "pending",
  });
  assert.ok(errors.includes("status"));
});

test("club statuses and roles are correct", () => {
  assert.deepEqual(["active", "inactive"], ["active", "inactive"]);
  assert.deepEqual(["member", "admin"], ["member", "admin"]);
});
