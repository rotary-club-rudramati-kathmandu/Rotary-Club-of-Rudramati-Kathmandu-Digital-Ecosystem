# Email Notification Implementation Report

## Initial defects

- Invitation creation could succeed (HTTP 200 from `create_membership_invitation`) while `find_auth_user_id` and `set_invitation_delivery_status` returned HTTP 401. The invitation row could exist with delivery not completed.
- Email delivery was disabled by default (`EMAIL_DELIVERY_ENABLED=false` historical value).
- Existing preview templates were disconnected from actual delivery, and content/membership events did not share a durable queue, audience resolver, retry policy, or webhook reconciliation.
- The admin area exposed only previews, not event settings, history, retries, or a controlled test send.

## Invitation root cause and repair

Root cause status: **partially isolated; production credential state not directly inspectable.**

- Observed production flow: `create_membership_invitation` succeeded, then `find_auth_user_id` and `set_invitation_delivery_status` returned 401.
- Read-only production checks showed the functions grant `service_role` execution, so the observed 401 is consistent with a Vercel server credential/project mismatch (wrong key role or key for a different Supabase project) rather than a missing SQL grant. Existing project documentation recorded the same interpretation.
- The exact Vercel environment values could not be verified because the connected Vercel integration returned `forbidden` / `invalidToken`. No credential was rotated and no production secret/env file was read or written.
- Added `apps/web/lib/supabase/admin-config.ts` with safe diagnostics (never returns key values) for missing URL/key, wrong key role, malformed URL, and JWT project-ref mismatch. `createSupabaseAdminClient()` now throws a safe configuration error for invalid service-role configuration.
- `createInvitationAction` and `reissueInvitationAction` validate the admin client before creating/reissuing an invitation or rotating a token, so a configuration failure does not silently create a usable invitation record while reporting delivery success.
- Added `isValidEmailAddress` guard in `deliverInvitation` before any provider call.
- Provider acceptance followed by a failed delivery-status RPC update now reports that delivery state could not be recorded; it is never reported as success. Failure paths sanitize RPC/provider details.
- Invitation delivery remains Supabase Auth owned with the existing branded Auth templates and secure one-time token flow. No custom token link was introduced.
- Controlled live delivery was **not** executed. Tests use mocked provider/Auth/RPC responses only.

Owner action required for production invitation delivery:

1. In the Vercel project (`prj_IA95aKlKXbFZ5SiYmlVuUlGsUqYB`) confirm Preview/Production `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` belong to the same project and the key has role `service_role` (not anon/publishable). Do not paste values into reports or chat.
2. Confirm `EMAIL_DELIVERY_ENABLED=true` only in the approved environment and verify Resend/Supabase Auth sender configuration.
3. Re-run an authorized controlled invitation test against the approved environment.

## Implemented architecture

- New migration `supabase/migrations/20261227000000_email_notification_center.sql`: settings, events, deliveries, suppressions, service-role-only RLS, content/membership/invitation triggers, claim RPCs with stale recovery and `SKIP LOCKED`, unique idempotency, indexes, and retention comments.
- New modules in `apps/web/lib/notifications/`: `events.ts`, `audience.ts`, `retry.ts`, `db.ts`, `settings.ts`, `render.ts`, `queue.ts`.
- New `apps/web/lib/email/webhook.ts`: Svix/Resend signature verification and parsing.
- Templates extended in `apps/web/lib/email/templates/index.ts` for event, project, news, and announcement published/updated/cancelled plus membership lifecycle, invitation acceptance, and admin delivery failure notices. Existing templates were kept.
- Content actions wake the shared worker only after successful published/event-cancelled/event-deleted commits. Drafts and failed mutations do not wake the queue. Database triggers create events transactionally from committed rows and compare material fields for published updates.
- Membership decision and invitation-acceptance helpers wake the shared worker; triggers create the durable event. Invitation failure alerts are queued for configured admin addresses.
- `apps/web/lib/supabase/admin.ts` and `admin-config.ts` provide safe service-role validation.

## Admin experience

Unified area: `/admin/email-notifications` (navigation label "Email notifications").

- Delivery status summary: environment flag, database switch, provider configuration status, webhook secret presence, test recipient presence, service-role validation.
- Super Admin: database delivery switch and per-event toggles; controlled test send using fixed server recipient and shared renderer.
- Club Admin and Super Admin: event catalog with audience/transport/default policy, template previews via `/admin/email-notifications/templates/[template]` using the shared renderer, masked delivery history, safe error codes, and retry for failed/dead/skipped deliveries.
- Ordinary members cannot access the admin area (existing admin middleware/access checks plus server-action role checks).
- Legacy `/admin/email-previews` routes were preserved for compatibility; primary navigation now points to the unified area.

## Environment configuration required

Values are not recorded here.

- Existing: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `EMAIL_DELIVERY_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO_ADDRESS`, `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`, `EMAIL_PREVIEWS_ENABLED`.
- New: `RESEND_WEBHOOK_SECRET`, `EMAIL_TEST_RECIPIENT_ADDRESS`, `CRON_SECRET`.
- Scope: all new values are server-only. `RESEND_WEBHOOK_SECRET` and `CRON_SECRET` must never be exposed with `NEXT_PUBLIC_`. Keep `EMAIL_DELIVERY_ENABLED` unset/false in Preview and production until approved. Tests and builds do not require real secrets.
- Database: apply migration `20261227000000` only after review and explicit authorization in the target environment.
- Resend: register the webhook URL for the target environment and configure its signing secret. Verify sending domain DKIM/DNS before enabling delivery; the historical duplicate `resend._domainkey` record was not changed.

## Database and migration status

- Migration file created and statically tested only.
- Not applied to production (`bgmekngdcyvgpryofxdx`) or staging (`zqkylgkibwqgnjyxostm`).
- Local Docker/Supabase database was not available for execution tests; no claim was made that the migration ran against Postgres.

## Verification summary

- `pnpm --filter web test`: 147 tests passed, 0 failed.
- `pnpm --filter web typecheck`: passed.
- `pnpm --filter web lint`: passed with warnings only (existing `<img>` warnings; see test report).
- `pnpm --filter web build`: passed; routes include `/admin/email-notifications`, template preview, `/api/cron/email-notifications`, and `/api/webhooks/resend`.
- `git diff --check`: passed.
- Secret scan of diff: no added secret values found.
- Browser and live Preview verification are recorded in `EMAIL_NOTIFICATION_PREVIEW_VERIFICATION.md`.

## Known limitations

- No real email was sent and no inbox delivery is claimed.
- Provider acceptance is tracked as `sent`; only signed webhook events can mark `delivered`, `bounced`, or `complained`.
- Production invitation 401 cannot be declared fixed until the owner verifies Vercel credentials and runs an authorized controlled test.
- No Vercel cron schedule was added; operator must schedule the endpoint for unattended recovery.
- Migration is not applied to hosted environments.
- Unauthenticated admin browser access and authenticated UI behavior could not be fully verified without authorized Preview access.

## Git and Preview record

- Branch: `feat/centralized-email-notifications`
- Base: `609cea767dc3b03b02d163e4a5e3d5b184a7daeb7b7828a434d79faa8320d68f`
- Feature commit SHA: `7c9c7dd4c065a27ef35b771fc3f16d5539306f32659460cc127204b6efcdf19a`
- Push: succeeded to `origin/feat/centralized-email-notifications`.
- Vercel Preview: `https://rotary-club-of-rudramati-kathmandu-digital-git-1b4d7e-aura-ff3b.vercel.app`; Vercel commit status `success` (`Deployment has completed`); preview is Vercel SSO protected, so browser/log verification is blocked without authorized access. See `EMAIL_NOTIFICATION_PREVIEW_VERIFICATION.md`.
