# Proposal: durable email delivery outbox (deferred, not implemented)

**Status:** proposal only. No migration has been applied, no production database was changed, and no background worker exists. The local SQL sketch lives at `docs/proposals/email-outbox/20261218000000_email_delivery_outbox.sql`, deliberately **outside** `supabase/migrations/` so it cannot be applied by a routine `supabase db push`.

## Assessment for the currently implemented notifications

A durable outbox is **not necessary** for the messages wired today:

- `invitation-accepted` (one recipient, triggered after a successful acceptance);
- `membership-approved` / `membership-rejected` / `membership-status-changed` (one recipient, triggered after an admin decision is persisted);
- `admin-invitation-delivery-failure` (admin recipients from server config, triggered on an invitation delivery failure).

Reasons:

- Volume is low and per-user; there is no bulk send path.
- The authoritative state is already in the database: a member can check their status in the app, and an admin can see membership state in `/admin/members`. A missed notification does not lose data.
- Failures are not silently swallowed: the sender returns a safe failure, logs structured metadata, and the action reports a short user-safe note while keeping the persisted decision intact.
- Retries are available through existing user actions (re-decide a membership, reissue an invitation), and deterministic idempotency keys reduce duplicate sends within the provider's dedupe window.

## When an outbox becomes justified

Introduce it before enabling any of the following:

- bulk or scheduled notifications (reminders, announcements);
- guaranteed at-least-once delivery or automatic exponential-backoff retries;
- delivery-status auditing, dead-letter handling, or bounce/complaint correlation;
- a requirement that a notification failure never be surfaced to the admin at all (fire-and-forget with durable replay).

## Proposed design (if approved later)

- `public.email_delivery_outbox` table, service-role only, RLS enabled with no public policies.
- One row per logical message with a **unique `dedupe_key`** (the same deterministic key used for the provider `Idempotency-Key` header).
- Columns for template ID, recipient, rendered payload, status (`pending`/`sending`/`sent`/`failed`/`dead`), attempt count, next-attempt time, provider name/message ID, and a safe error code. No tokens, API keys, or message bodies in logs.
- A claim-and-send worker (server route + cron/queue) calls the same provider-independent `EmailProvider` interface; the worker applies backoff and moves exhausted rows to `dead`.
- The outbox stores recipient addresses and rendered content, which are personal data: define a retention/purge policy (for example, delete rows after confirmed delivery or a short TTL) before enabling it.
- Delivery remains at-least-once; the provider's idempotency window is still the first line of duplicate protection. Unique `dedupe_key` is the second.

## Operational implications (must be reviewed before proceeding)

- A new database migration requires explicit approval and a controlled apply; none was performed here.
- A worker adds an always-on execution path, queue backlog monitoring, retry storm risk, and cost/-rate-limit considerations.
- Privacy: outbox rows hold PII; retention, access control, and deletion policy must be approved.
- Observability: delivery status, dead-letter queue, and provider webhook handling (bounces/complaints) need a runbook.
- Complexity is only justified when bulk/automatic-retry requirements exist; keep the current direct-send path for the existing low-volume notifications.
