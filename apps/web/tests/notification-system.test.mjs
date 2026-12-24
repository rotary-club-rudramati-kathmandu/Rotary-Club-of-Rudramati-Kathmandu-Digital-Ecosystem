import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export default {};", shortCircuit: true };
    }
    if (specifier === "@rotary/shared") {
      return { url: new URL("index.ts", sharedRoot).href, shortCircuit: true };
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

const { resolveNotificationRecipients } = await import("../lib/notifications/audience.ts");
const { inspectSupabaseServiceConfiguration } = await import(
  "../lib/supabase/admin-config.ts"
);
const { getNotificationEventPolicy, notificationEventTypes } = await import(
  "../lib/notifications/events.ts"
);
const { classifyDeliveryAttempt, nextRetryAt, shouldMoveToDead } = await import(
  "../lib/notifications/retry.ts"
);
const {
  isEventTypeEnabled,
  isGlobalDeliveryEnabled,
  unavailableNotificationSettings,
} = await import("../lib/notifications/settings.ts");
const { parseResendWebhookEvent, verifyResendWebhookSignature } = await import(
  "../lib/email/webhook.ts"
);
const { renderNotificationTemplate, renderableTemplateIds, sampleVariablesForTemplate } =
  await import("../lib/notifications/render.ts");

const ACTIVE_MEMBERS = [
  { id: "m1", email: "member@example.invalid", display_name: "Active Member", role: "member", status: "active" },
  { id: "m2", email: "admin@example.invalid", display_name: "Admin Member", role: "admin", status: "active" },
  { id: "m3", email: "super@example.invalid", display_name: "Super Admin", role: "super_admin", status: "active" },
  { id: "m4", email: "pending@example.invalid", display_name: "Pending", role: "member", status: "pending" },
  { id: "m5", email: "rejected@example.invalid", display_name: "Rejected", role: "member", status: "rejected" },
  { id: "m6", email: "revoked@example.invalid", display_name: "Revoked", role: "member", status: "revoked" },
  { id: "m7", email: "suppressed@example.invalid", display_name: "Suppressed", role: "member", status: "active" },
  { id: "m8", email: "not-an-email", display_name: "Invalid", role: "member", status: "active" },
];

test("event catalog covers membership, content, cancellation, and admin events", () => {
  for (const required of [
    "membership.invitation_created",
    "membership.invitation_reissued",
    "membership.approved",
    "membership.rejected",
    "membership.revoked",
    "event.published",
    "event.updated",
    "event.cancelled",
    "project.published",
    "project.updated",
    "news.published",
    "news.updated",
    "announcement.published",
    "announcement.updated",
  ]) {
    assert.ok(notificationEventTypes.includes(required), required);
  }
  assert.equal(getNotificationEventPolicy("membership.invitation_created")?.transport, "supabase_auth");
  assert.equal(getNotificationEventPolicy("event.published")?.audience, "active_members");
  assert.equal(getNotificationEventPolicy("membership.approved")?.audience, "affected_member");
  assert.equal(getNotificationEventPolicy("admin.invitation_delivery_failed")?.audience, "configured_administrators");
});

test("club content audience includes only active valid non-suppressed members", () => {
  const recipients = resolveNotificationRecipients(
    "event.published",
    { id: "e1" },
    {
      activeMembers: ACTIVE_MEMBERS,
      affectedMember: null,
      invitationEmail: null,
      adminAddresses: ["admin@example.invalid"],
      suppressedEmails: ["SUPPRESSED@example.invalid"],
    },
  );
  assert.deepEqual(
    recipients.map((recipient) => recipient.email).sort(),
    ["admin@example.invalid", "member@example.invalid", "super@example.invalid"],
  );
});

test("individual lifecycle messages go only to the affected member", () => {
  const pending = ACTIVE_MEMBERS.find((member) => member.id === "m4");
  const recipients = resolveNotificationRecipients(
    "membership.approved",
    { member_id: "m4" },
    {
      activeMembers: ACTIVE_MEMBERS,
      affectedMember: pending,
      invitationEmail: null,
      adminAddresses: ["admin@example.invalid"],
      suppressedEmails: [],
    },
  );
  assert.deepEqual(recipients.map((recipient) => recipient.email), ["pending@example.invalid"]);
});

test("empty audience and invalid or unapproved recipients are excluded", () => {
  assert.deepEqual(
    resolveNotificationRecipients(
      "event.published",
      {},
      {
        activeMembers: ACTIVE_MEMBERS.filter((member) => member.status !== "active"),
        affectedMember: null,
        invitationEmail: null,
        adminAddresses: [],
        suppressedEmails: [],
      },
    ),
    [],
  );
  assert.deepEqual(
    resolveNotificationRecipients(
      "membership.approved",
      {},
      {
        activeMembers: ACTIVE_MEMBERS,
        affectedMember: { id: "bad", email: "not-an-email", display_name: "Bad", status: "active" },
        invitationEmail: null,
        adminAddresses: [],
        suppressedEmails: [],
      },
    ),
    [],
  );
});

test("administrator alerts use only configured server addresses", () => {
  const recipients = resolveNotificationRecipients(
    "admin.invitation_delivery_failed",
    { recipient_email: "invitee@example.invalid" },
    {
      activeMembers: ACTIVE_MEMBERS,
      affectedMember: null,
      invitationEmail: null,
      adminAddresses: ["ops@example.invalid", "OPS@example.invalid", "bad"],
      suppressedEmails: ["ops@example.invalid"],
    },
  );
  assert.deepEqual(recipients, []);
});

test("shared renderer escapes untrusted content and validates variables and URLs", () => {
  const rendered = renderNotificationTemplate("event-published", {
    recipientName: "<script>alert(1)</script>",
    title: "Workshop <b>alert</b>",
    startsAt: "10 January 2027, 9:00 AM",
    location: "Kathmandu",
    contentUrl: "https://club.example.org/events/workshop",
  });
  assert.match(rendered.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(rendered.html, /<script>alert/);
  assert.match(rendered.subject, /Workshop/);
  assert.match(rendered.text, /View event/);

  assert.throws(
    () => renderNotificationTemplate("event-published", { title: "x" }),
    /Missing template variable/,
  );
  assert.throws(
    () => renderNotificationTemplate("unknown-template", {}),
    /does not exist/,
  );
  assert.throws(
    () =>
      renderNotificationTemplate("event-published", {
        recipientName: "Asha",
        title: "Test",
        startsAt: "10 January 2027",
        contentUrl: "javascript:alert(1)",
      }),
    /Unsafe URL/,
  );
});

test("every renderable template has a complete safe preview sample", () => {
  for (const templateId of renderableTemplateIds) {
    const vars = sampleVariablesForTemplate(
      templateId,
      "https://club.example.org",
      "Asha Shrestha",
    );
    const rendered = renderNotificationTemplate(templateId, vars);
    assert.ok(rendered.subject.length > 0, templateId);
    assert.match(rendered.html, /<!doctype html>/i, templateId);
    assert.match(rendered.html, /Rotary Club of Rudramati Kathmandu/, templateId);
    assert.ok(rendered.text.length > 0, templateId);
  }
});

test("retry policy uses bounded backoff and separates permanent failures", () => {
  assert.equal(nextRetryAt(1, 0), new Date(60_000).toISOString());
  assert.equal(nextRetryAt(2, 0), new Date(120_000).toISOString());
  assert.equal(nextRetryAt(20, 0), new Date(360 * 60_000).toISOString());
  assert.equal(shouldMoveToDead(5, 5), true);
  assert.equal(shouldMoveToDead(4, 5), false);

  assert.equal(
    classifyDeliveryAttempt({ ok: true, outcome: "sent", providerMessageId: "msg-1" }).status,
    "sent",
  );
  assert.equal(
    classifyDeliveryAttempt({
      ok: true,
      outcome: "disabled",
      skipped: true,
      providerMessageId: null,
      reason: "disabled",
    }).status,
    "skipped",
  );
  assert.equal(
    classifyDeliveryAttempt({
      ok: false,
      outcome: "configuration_missing",
      error: "missing",
    }).retryable,
    true,
  );
  const temporal = classifyDeliveryAttempt({
    ok: false,
    outcome: "provider_failure",
    error: "server",
    statusCode: 503,
  });
  assert.equal(temporal.status, "failed");
  assert.equal(temporal.retryable, true);
  const permanent = classifyDeliveryAttempt({
    ok: false,
    outcome: "provider_failure",
    error: "bad request",
    statusCode: 422,
  });
  assert.equal(permanent.status, "dead");
  assert.equal(permanent.retryable, false);
});

test("global delivery requires both environment opt-in and database switch", () => {
  const enabled = { available: true, deliveryEnabled: true, eventOverrides: {} };
  assert.equal(isGlobalDeliveryEnabled({ EMAIL_DELIVERY_ENABLED: "true" }, enabled), true);
  assert.equal(isGlobalDeliveryEnabled({ EMAIL_DELIVERY_ENABLED: "false" }, enabled), false);
  assert.equal(
    isGlobalDeliveryEnabled({ EMAIL_DELIVERY_ENABLED: "true" }, unavailableNotificationSettings),
    false,
  );
  assert.equal(
    isEventTypeEnabled({ ...enabled, eventOverrides: { "event.published": false } }, "event.published"),
    false,
  );
});

function signWebhook({ id, timestamp, rawBody, secret }) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest("base64");
  return `v1,${signature}`;
}

test("Resend webhook verification accepts valid signatures and rejects tampering or staleness", () => {
  const secret = `whsec_${Buffer.from("test-signing-secret").toString("base64")}`;
  const id = "msg_webhook_1";
  const timestamp = "1766563200";
  const rawBody = JSON.stringify({ type: "email.delivered", data: { email_id: "re_123" } });
  const nowMs = Number(timestamp) * 1000;
  const signature = signWebhook({ id, timestamp, rawBody, secret });

  assert.deepEqual(
    verifyResendWebhookSignature({
      rawBody,
      secret,
      nowMs,
      headers: { id, timestamp, signature },
    }),
    { ok: true },
  );
  assert.equal(
    verifyResendWebhookSignature({
      rawBody: `${rawBody} `,
      secret,
      nowMs,
      headers: { id, timestamp, signature },
    }).ok,
    false,
  );
  assert.equal(
    verifyResendWebhookSignature({
      rawBody,
      secret: `whsec_${Buffer.from("different-secret").toString("base64")}`,
      nowMs,
      headers: { id, timestamp, signature },
    }).ok,
    false,
  );
  assert.equal(
    verifyResendWebhookSignature({
      rawBody,
      secret,
      nowMs: nowMs + 10 * 60_000,
      headers: { id, timestamp, signature },
    }).ok,
    false,
  );
  assert.equal(
    verifyResendWebhookSignature({
      rawBody,
      secret,
      nowMs,
      headers: { id: null, timestamp, signature },
    }).ok,
    false,
  );
});

test("Resend webhook parser extracts supported fields safely", () => {
  const parsed = parseResendWebhookEvent({
    type: "email.bounced",
    data: { email_id: "re_123", to: ["Member@Example.org"] },
  });
  assert.deepEqual(parsed, {
    type: "email.bounced",
    providerMessageId: "re_123",
    recipientEmail: "member@example.org",
  });
  assert.equal(parseResendWebhookEvent({ type: "email.bounced", data: {} }), null);
  assert.equal(parseResendWebhookEvent(null), null);
});

function fakeJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.signature`;
}

test("service-role diagnostics detect wrong key role and project mismatch without exposing keys", () => {
  const projectRef = "abcdefghijklmnopqrst";
  const url = `https://${projectRef}.supabase.co`;
  const valid = fakeJwt({ role: "service_role", ref: projectRef, secret: "do-not-leak" });
  assert.deepEqual(
    inspectSupabaseServiceConfiguration({ url, serviceRoleKey: valid }),
    { ok: true },
  );

  const wrongRole = inspectSupabaseServiceConfiguration({
    url,
    serviceRoleKey: fakeJwt({ role: "anon", ref: projectRef }),
  });
  assert.equal(wrongRole.ok, false);
  assert.equal(wrongRole.code, "wrong_key_role");
  assert.equal(JSON.stringify(wrongRole).includes("do-not-leak"), false);

  const mismatch = inspectSupabaseServiceConfiguration({
    url,
    serviceRoleKey: fakeJwt({ role: "service_role", ref: "zyxwvutsrqponmlkjihg" }),
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.code, "project_mismatch");

  assert.equal(
    inspectSupabaseServiceConfiguration({
      url,
      serviceRoleKey: "sb_publishable_fake",
    }).code,
    "wrong_key_role",
  );
  assert.equal(
    inspectSupabaseServiceConfiguration({
      url,
      serviceRoleKey: "sb_secret_fake",
    }).ok,
    true,
  );
  assert.equal(
    inspectSupabaseServiceConfiguration({ url: "", serviceRoleKey: "" }).ok,
    false,
  );
});

test("outbox migration is additive, server-only, atomic, and concurrency-safe", () => {
  const sql = readFileSync(
    new URL(
      "../../../supabase/migrations/20261227000000_email_notification_center.sql",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(sql, /create table if not exists public\.email_notification_events/);
  assert.match(sql, /create table if not exists public\.email_notification_deliveries/);
  assert.match(sql, /create table if not exists public\.email_suppressions/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on table[\s\S]*from public, anon, authenticated/);
  assert.match(sql, /grant select, insert, update, delete on table[\s\S]*to service_role/);
  assert.match(sql, /unique \(event_id, recipient_email\)/);
  assert.match(sql, /for update skip locked/);
  assert.match(sql, /after insert or update on public\.projects/);
  assert.match(sql, /after insert or update on public\.news_articles/);
  assert.match(sql, /after insert or update on public\.announcements/);
  assert.match(sql, /after insert or update on public\.events/);
  assert.match(sql, /after delete on public\.events/);
  assert.match(sql, /after insert on public\.membership_decisions/);
  assert.match(sql, /after update of status on public\.membership_invitations/);
  assert.match(sql, /OLD\.status = 'published' and NEW\.status = 'archived'/);
  assert.match(sql, /event_type in \([\s\S]*event\.published[\s\S]*event\.updated[\s\S]*event\.cancelled/);
  assert.match(sql, /status in \([\s\S]*sent[\s\S]*delivered[\s\S]*bounced[\s\S]*complained[\s\S]*failed[\s\S]*skipped/);
  assert.doesNotMatch(sql, /RESEND_API_KEY|SUPABASE_SERVICE_ROLE_KEY|whsec_/);
});

test("unified admin area uses shared renderer, masked recipients, and sandboxed previews", () => {
  const hub = readFileSync(
    new URL("../app/admin/email-notifications/page.tsx", import.meta.url),
    "utf8",
  );
  const preview = readFileSync(
    new URL("../app/admin/email-notifications/templates/[template]/page.tsx", import.meta.url),
    "utf8",
  );
  const forms = readFileSync(
    new URL("../components/admin/email-notification-forms.tsx", import.meta.url),
    "utf8",
  );
  assert.match(hub, /renderableTemplateIds/);
  assert.match(hub, /maskEmail/);
  assert.match(hub, /EMAIL_DELIVERY_ENABLED/);
  assert.match(hub, /RetryDeliveryForm/);
  assert.match(hub, /isSuperAdmin/);
  assert.match(preview, /sandbox=""/);
  assert.match(preview, /renderNotificationTemplate/);
  assert.doesNotMatch(preview, /sendApplicationEmail/);
  assert.match(forms, /EMAIL_TEST_RECIPIENT_ADDRESS/);
  assert.doesNotMatch(forms, /name="recipient"/);
});
