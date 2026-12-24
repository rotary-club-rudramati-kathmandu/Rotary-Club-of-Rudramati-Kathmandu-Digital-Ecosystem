# Email Notification Architecture

## Overview

The system uses one event-driven pipeline for application-owned email:

1. An authorized application mutation commits.
2. A database trigger or application insert creates one durable row in `public.email_notification_events` with a deterministic `idempotency_key`.
3. The shared worker claims events with `FOR UPDATE SKIP LOCKED`, resolves the audience on the server, renders a branded template, and creates delivery rows with a unique `(event_id, recipient_email)` constraint.
4. The shared provider adapter sends through Resend only when both `EMAIL_DELIVERY_ENABLED=true` and the database delivery switch are enabled.
5. Delivery state is updated. Provider acceptance is `sent`; `delivered`, `bounced`, and `complained` require signed Resend webhook events.
6. Failed deliveries use bounded exponential backoff; permanent failures move to `dead`. Bounces and complaints add suppressions.

Invitation emails remain owned by Supabase Auth to preserve secure one-time token semantics. The shared system records the event and dispatches the branded Supabase Auth invite/magic-link message through `inviteUserByEmail` or the existing magic-link flow. Invitation-created and invitation-reissued are not toggleable application sends.

## Database model

Migration: `supabase/migrations/20261227000000_email_notification_center.sql` (additive; not applied to production or staging by this task).

Tables:

- `email_notification_settings` (singleton row): database delivery switch and per-event overrides.
- `email_notification_events`: event type, entity, deterministic idempotency key, sanitized payload, status, attempts, next attempt, stale-lock metadata, safe error code.
- `email_notification_deliveries`: one row per `(event_id, recipient_email)`, recipient display name/email, template, status, attempts, provider name and message id, safe error code, timestamps, unique idempotency key `event.idempotency_key:recipient.email`.
- `email_suppressions`: unique lowercased email, reason (`bounce` or `complaint`), provider message id.

Security:

- RLS is enabled on every new table with no client policies.
- Table privileges are revoked from `public`, `anon`, and `authenticated`; only `service_role` has table access.
- `claim_email_notification_events` and `claim_email_notification_deliveries` are `SECURITY DEFINER`, use `SET search_path = ''`, and reject callers where `auth.role() <> 'service_role'`.
- Claim functions recover stale `processing` rows older than 10 minutes and use `FOR UPDATE SKIP LOCKED` to prevent concurrent processing.
- Limits and indexes support queued/failed selection, event lookup, and delivery cleanup. Retention/cleanup is documented in migration comments; no automatic destructive cleanup was added.

## Event catalog and policy

| Event | Transport | Trigger | Default audience | Toggleable |
| --- | --- | --- | --- | --- |
| `membership.invitation_created` | Supabase Auth | Invitation mutation succeeds; auth event recorded | Invitee only | No |
| `membership.invitation_reissued` | Supabase Auth | Reissue succeeds with a fresh token | Invitee only | No |
| `membership.invitation_accepted` | Shared engine | Invitation status changes to accepted | Affected member only | Yes |
| `membership.approved` | Shared engine | `membership_decisions` insert with `approved` | Affected member only | Yes |
| `membership.rejected` | Shared engine | `membership_decisions` insert with `rejected` | Affected applicant only | Yes |
| `membership.revoked` | Shared engine | `membership_decisions` insert with `revoked` | Affected member only | Yes |
| `admin.invitation_delivery_failed` | Shared engine | Application queue insert after failed delivery | Configured admin addresses only | Yes |
| `event.published` | Shared engine | Event insert as published or transition to published | Active approved members | Yes |
| `event.updated` | Shared engine | Material field change to an already-published event | Active approved members | Yes |
| `event.cancelled` | Shared engine | Published event archived or deleted | Active approved members | Yes |
| `project.published` | Shared engine | Project insert as published or transition to published | Active approved members | Yes |
| `project.updated` | Shared engine | Material field change to an already-published project | Active approved members | Yes |
| `news.published` | Shared engine | News insert as published or transition to published | Active approved members | Yes |
| `news.updated` | Shared engine | Material field change to an already-published article | Active approved members | Yes |
| `announcement.published` | Shared engine | Announcement insert as published or transition to published | Active approved members | Yes |
| `announcement.updated` | Shared engine | Material field change to an already-published announcement | Active approved members | Yes |

Draft saves, failed saves, previews, reads, and revalidation create no event. Published updates compare material JSON fields while ignoring `created_at`, `updated_at`, and `published_at`. Repeated submissions use deterministic keys and conflict handling so they do not create duplicate events or deliveries. Event cancellation from deletion uses a deterministic delete key.

## Audience rules

Audience resolution is server-side in `apps/web/lib/notifications/audience.ts`; clients cannot supply recipient lists.

- Club content: `status = 'active'` members with valid email addresses, including active admins and super admins under the same membership rule. Pending, rejected, and revoked profiles are excluded. Invalid and suppressed addresses are excluded.
- Affected-member lifecycle events: only the single affected member, even if their profile status is pending/rejected. They are still validated and suppression-checked.
- Admin failure alerts: only valid addresses from server variable `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`. That list is empty unless `EMAIL_DELIVERY_ENABLED=true`.
- Invitation: the invitee's email only, passed to Supabase Auth. No recipient list is rendered in message bodies, and recipients cannot see other recipients.

## Shared renderer and templates

- `apps/web/lib/notifications/render.ts` is the single validated renderer. It wraps the existing Rotary template shell and brand helpers in `apps/web/lib/email/templates/index.ts` and `apps/web/lib/email/render.ts`.
- Templates added: event/project/news/announcement published, updated, and cancelled; membership approved, rejected, revoked/status changed; invitation accepted; admin invitation delivery failure.
- Existing invitation, magic-link, recovery, and existing preview templates were preserved.
- Rendering validates required variables, escapes untrusted values, rejects unsafe URL schemes, requires safe absolute URLs, and produces HTML plus plain text.
- Admin previews under `/admin/email-notifications/templates/[template]` call the same renderer with fictional test data. No email is sent from preview pages.

## Queue, retries, and delivery tracking

- Worker: `apps/web/lib/notifications/queue.ts`, invoked after committed content/membership mutations, after admin retry, and by protected cron route `/api/cron/email-notifications` (`Authorization: Bearer <CRON_SECRET>`).
- Sending requires `EMAIL_DELIVERY_ENABLED=true`, database `delivery_enabled=true`, and an enabled event override. Otherwise deliveries are recorded as `skipped` with a safe reason. Invitation delivery requires `EMAIL_DELIVERY_ENABLED=true` and is not sent when disabled.
- States: `queued`, `processing`, `sent`, `delivered`, `dispatched` (Supabase Auth invitation accepted by provider), `bounced`, `complained`, `failed`, `dead`, `skipped`, `suppressed`.
- Retry policy: exponential backoff capped at 360 minutes, maximum 5 attempts, permanent provider/configuration classes move to `dead`, stale processing recovered after 10 minutes.
- Provider acceptance never sets `delivered`. A verified Resend webhook is required for delivery, bounce, and complaint reconciliation.

## Resend webhook

Route: `POST /api/webhooks/resend`.

- Verifies Svix/Resend signature headers `svix-id`, `svix-timestamp`, and `svix-signature` with HMAC-SHA256 over `${id}.${timestamp}.${rawBody}`, timing-safe comparison, and 5-minute timestamp tolerance. Missing secret returns 503; invalid signature returns 401.
- Parses only supported event types and updates matching delivery by `provider_message_id`.
- `email.bounced` and `email.complained` also insert a suppression. Unknown message IDs are acknowledged and ignored.
- No raw payload, recipient address, or secret is logged.

## Residual risks and operational dependencies

- The database trigger guarantees event creation in the same transaction as the content/membership mutation. Worker execution is post-commit; a crash after commit leaves a `queued` event, which is recovered by a later mutation, admin retry, or scheduled cron call.
- The cron route exists, but no deployment schedule was added in this branch. The owner/operator must schedule it with the shared secret for unattended recovery.
- The Resend webhook must be registered in the Resend dashboard with the signing secret configured in the environment and migration applied before delivery events can reconcile.
- Migration is not applied to any hosted environment by this task. The admin area reports `migration_required`-style guidance while tables are missing.
