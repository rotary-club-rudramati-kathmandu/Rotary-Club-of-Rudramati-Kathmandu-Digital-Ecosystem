import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const templatePaths = {
  invite: "../../../supabase/templates/invite.html",
  magicLink: "../../../supabase/templates/magic_link.html",
  recovery: "../../../supabase/templates/recovery.html",
};

function readFromRepo(relativePath) {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

test("Supabase auth emails use the branded, email-safe shell", () => {
  for (const [name, path] of Object.entries(templatePaths)) {
    const html = readFromRepo(path);

    assert.match(html, /<!doctype html>/i, `${name}: doctype`);
    assert.match(html, /role="presentation"/, `${name}: table layout`);
    assert.match(html, /style="/, `${name}: inline styles`);
    assert.match(html, /rotary-club-logo\.jpg/, `${name}: real club logo`);
    assert.match(html, /#082447/i, `${name}: navy header token`);
    assert.match(html, /#f7a81b/i, `${name}: gold accent token`);
    assert.match(html, /Rotary Club of Rudramati Kathmandu/, `${name}: club name`);
    assert.match(html, /Kathmandu, Nepal/, `${name}: club location`);
    assert.match(html, /rotary\.rudramati@gmail\.com/, `${name}: verified contact`);

    assert.doesNotMatch(html, /<script\b/i, `${name}: no scripts`);
    assert.doesNotMatch(html, /<link\b/i, `${name}: no external stylesheet`);
    assert.doesNotMatch(html, /\bclass=/i, `${name}: no site CSS dependency`);
  }
});

test("auth emails keep Supabase variables and the correct semantics", () => {
  const invite = readFromRepo(templatePaths.invite);
  const magicLink = readFromRepo(templatePaths.magicLink);
  const recovery = readFromRepo(templatePaths.recovery);

  for (const [name, html] of Object.entries({ invite, magicLink, recovery })) {
    assert.match(html, /\{\{\s*\.ConfirmationURL\s*\}\}/, `${name}: confirmation URL`);
    assert.match(html, /\{\{\s*\.SiteURL\s*\}\}/, `${name}: site URL for logo/links`);
  }

  assert.match(invite, /You are invited to join the member area/);
  assert.match(invite, /pending until a club administrator/i);
  assert.match(magicLink, /Your secure member area link/);
  assert.match(magicLink, /intended for the invited recipient/i);
  assert.match(recovery, /Reset your password/);
  assert.match(recovery, /If you did not request a password reset, you can ignore this email/i);
});

test("auth emails never contain secrets, credentials or one-time tokens", () => {
  for (const [name, path] of Object.entries(templatePaths)) {
    const html = readFromRepo(path);

    assert.doesNotMatch(html, /service[-_ ]?role/i, `${name}: no service role`);
    assert.doesNotMatch(html, /api[_-]?key/i, `${name}: no API key`);
    assert.doesNotMatch(html, /Bearer\s+\S+/i, `${name}: no bearer token`);
    assert.doesNotMatch(html, /password\s*:\s*\S+/i, `${name}: no password value`);
    assert.doesNotMatch(html, /SUPABASE_|RESEND_/i, `${name}: no env var names`);
  }
});

test("local Supabase config points to all three branded templates", () => {
  const config = readFromRepo("../../../supabase/config.jsonc");

  for (const file of ["invite", "magic_link", "recovery"]) {
    assert.ok(
      config.includes(`"content_path": "./supabase/templates/${file}.html"`),
      `config references ${file}.html`,
    );
  }
});

test("provider interface is separated from the Resend implementation", () => {
  const provider = readFromRepo("../lib/email/provider.ts");
  const resend = readFromRepo("../lib/email/providers/resend.ts");
  const send = readFromRepo("../lib/email/send.ts");

  assert.match(provider, /export interface EmailProvider/);
  assert.match(provider, /export type EmailMessage/);
  assert.doesNotMatch(provider, /api\.resend\.com/, "interface has no vendor endpoint");
  assert.doesNotMatch(provider, /process\.env/, "interface reads no environment");

  assert.match(resend, /api\.resend\.com/, "vendor endpoint lives in the adapter");
  assert.match(resend, /RESEND_API_KEY/);
  assert.match(resend, /Idempotency-Key/);

  assert.doesNotMatch(send, /api\.resend\.com/, "orchestrator has no vendor endpoint");
  assert.doesNotMatch(send, /RESEND_API_KEY/, "orchestrator reads no vendor key");
  assert.match(send, /inspectResendConfiguration/, "orchestrator composes the adapter");
  assert.match(resend, /inspectResendConfiguration/, "adapter reports configuration state");
});

test("email delivery is disabled by default in every environment", () => {
  const send = readFromRepo("../lib/email/send.ts");
  const outcomes = readFromRepo("../lib/email/application-sender.ts");
  assert.match(send, /EMAIL_DELIVERY_ENABLED/);
  assert.match(send, /isDeliveryPermitted/);
  assert.doesNotMatch(send, /NODE_ENV === "production"/, "production-only guard is not relied upon");
  assert.match(outcomes, /event: "skipped"/, "disabled delivery skips without sending");
  assert.match(outcomes, /Email delivery is not enabled for this environment/, "disabled delivery has an explicit outcome");
  assert.match(outcomes, /outcome: "configuration_missing"/, "missing configuration is an explicit failure outcome");
  assert.match(outcomes, /outcome: "invalid_configuration"/, "invalid configuration is an explicit failure outcome");
  assert.match(outcomes, /outcome: "provider_failure"/, "provider failure is an explicit failure outcome");

  const notifications = readFromRepo("../lib/email/workflow-notifications.ts");
  assert.match(notifications, /EMAIL_DELIVERY_ENABLED/);
  assert.match(notifications, /return \[\]/, "admin recipients are empty until delivery is opted in");
});

test("delivery logs redact message ids and dedupe keys and never log recipients", () => {
  const log = readFromRepo("../lib/email/delivery-log.ts");
  assert.match(log, /messageId: event\.messageId \? "present" : undefined/);
  assert.match(log, /dedupeKey: event\.dedupeKey \? "present" : undefined/);
  assert.doesNotMatch(log, /event\.(to|recipient|subject|html|text)\b/);
  assert.doesNotMatch(log, /process\.env/);
  assert.match(log, /console\.info\("\[email-delivery\]", JSON\.stringify\(safe\)\)/);
});

test("notification helpers never throw and use deterministic dedupe keys", () => {
  const notifications = readFromRepo("../lib/email/workflow-notifications.ts");
  const queue = readFromRepo("../lib/notifications/queue.ts");
  const migration = readFromRepo("../../../supabase/migrations/20261227000000_email_notification_center.sql");
  assert.match(notifications, /try \{/);
  assert.match(notifications, /catch \{/);
  assert.match(notifications, /admin\.invitation_delivery_failed:/);
  assert.match(queue, /idempotency_key: `\$\{event\.idempotency_key\}:\$\{recipient\.email\}`/);
  assert.match(migration, /idempotency_key text not null unique/);
  assert.match(migration, /on conflict \(idempotency_key\) do nothing/);
  assert.match(migration, /v_event \|\| ':' \|\| NEW\.id::text/);
});

test("membership decisions are persisted before notification and failures are reported", () => {
  const actions = readFromRepo("../app/actions/membership.ts");
  const persisted = actions.indexOf("p_decision: parsed.data.decision");
  const notified = actions.indexOf("notifyMembershipDecision", persisted);
  assert.ok(persisted > -1 && notified > persisted, "decision RPC runs before notification");
  assert.match(actions, /notificationNote/, "notification failure is surfaced without rollback");
});

test("email preview iframes are sandboxed and never send email", () => {
  const index = readFromRepo("../app/admin/email-previews/page.tsx");
  const detail = readFromRepo("../app/admin/email-previews/[template]/page.tsx");
  assert.match(detail, /sandbox=""/);
  assert.match(index, /assertPreviewAccess/);
  assert.match(detail, /assertPreviewAccess/);
  assert.doesNotMatch(index, /sendApplicationEmail/);
  assert.doesNotMatch(detail, /sendApplicationEmail/);
});
