# Email Notification Baseline Audit

Date: 2026-12-24
Worktree: `/private/tmp/rotary-email-notifications`
Branch: `feat/centralized-email-notifications`
Base commit: `609cea767dc3b03b02d163e4a5e3d5b184a7daeb7b7828a434d79faa8320d68f` (`origin/main`, "docs: record web-only release reconciliation (#16)")

## Preservation check

- The original checkout at `/Users/prajolpandey/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem` was not modified.
- The OpenCode worktree `/private/tmp/rotary-release1-web-only-verified` was not modified.
- The Freebuff worktree `/private/tmp/rotary-p0-admin-25674` was not modified.
- Work was isolated in a new worktree and feature branch at the canonical `origin/main` commit.
- No production or staging database migration, environment variable, DNS record, or deployment was changed.

## Existing email architecture

- Shared brand and site helpers: `apps/web/lib/email/brand.ts`, `apps/web/lib/email/render.ts`.
- Existing branded templates and catalog: `apps/web/lib/email/templates/index.ts`.
- Provider abstraction: `apps/web/lib/email/provider.ts`, implemented by `apps/web/lib/email/providers/resend.ts`.
- Application sender and logging: `apps/web/lib/email/application-sender.ts`, `apps/web/lib/email/send.ts`, `apps/web/lib/email/delivery-log.ts`.
- Workflow helper: `apps/web/lib/email/workflow-notifications.ts`.
- Preview routes: `apps/web/app/admin/email-previews/` (gated by `EMAIL_PREVIEWS_ENABLED` in production).
- Supabase Auth branded HTML templates: `supabase/templates/invite.html`, `supabase/templates/magic_link.html`, `supabase/templates/recovery.html`.
- No prior durable outbox, audience resolver, delivery webhook handler, suppression table, or central notification worker existed.

## Existing invitation architecture

- Administrator actions: `apps/web/app/actions/membership.ts`.
- Invitation delivery helpers: `apps/web/lib/invitations.ts`, `apps/web/lib/invitation-email.ts`, `apps/web/lib/invitation-token.ts`.
- Secure invitation tokens and Auth-owned delivery use Supabase Auth (`inviteUserByEmail` / magic-link flow) and the branded Auth templates. The one-time token flow was preserved; no custom plain-email token link was introduced.
- Delivery state is recorded through `set_invitation_delivery_status`.
- Existing-user detection uses `find_auth_user_id`.

## Environment variable names (values omitted)

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `EMAIL_DELIVERY_ENABLED` (default is off / not `true`)
- `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO_ADDRESS`
- `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`
- `EMAIL_PREVIEWS_ENABLED`
- Added by this work: `RESEND_WEBHOOK_SECRET`, `EMAIL_TEST_RECIPIENT_ADDRESS`, `CRON_SECRET`

## Relevant database objects observed read-only

- Production project reference: `bgmekngdcyvgpryofxdx`.
- Staging project reference: `zqkylgkibwqgnjyxostm`.
- Production had migrations through `20261226000000`; staging had migrations through `20261221183735`.
- Neither environment had the new notification tables.
- Production grants for `find_auth_user_id` and `set_invitation_delivery_status` included `service_role`.
- Production had two pending invitations with `delivery_status = pending`.
- Existing invitation tables/functions already exist in migrations; no duplicate invitation system was created.

## Existing tests

- `apps/web/tests/*.test.mjs` covered auth actions, membership actions, invitation lifecycle/reissue, admin navigation, content metadata, calendar, site origin, and branded Auth template contracts.
- Test command in `apps/web/package.json`: `pnpm --filter web test`.
- No prior tests covered the new outbox, audience resolver, webhook verification, retry policy, or service-key role/project diagnostics.

## Conflicting files and ownership

- The original checkout and other worktrees contain unrelated dirty work (invitation/media/sidebar/docs and P0 admin changes). They were left untouched.
- This branch owns only the files added or changed for centralized notifications and related tests/docs:
  - `supabase/migrations/20261227000000_email_notification_center.sql`
  - `apps/web/lib/notifications/*`
  - `apps/web/lib/email/webhook.ts`
  - `apps/web/lib/email/templates/index.ts` (additive templates)
  - `apps/web/lib/email/workflow-notifications.ts`
  - `apps/web/lib/supabase/admin-config.ts`, `apps/web/lib/supabase/admin.ts`
  - `apps/web/lib/invitations.ts`
  - `apps/web/app/actions/content.ts`, `apps/web/app/actions/membership.ts`, `apps/web/app/actions/notifications.ts`
  - `apps/web/app/admin/email-notifications/*`, admin page/navigation/sidebar/forms
  - `apps/web/app/api/webhooks/resend/route.ts`, `apps/web/app/api/cron/email-notifications/route.ts`
  - `apps/web/.env.example`
  - affected and new tests under `apps/web/tests/`
  - the six email project-control documents.

## Known security and delivery risks at baseline

1. Invitation creation could return HTTP 200 while `find_auth_user_id` and `set_invitation_delivery_status` returned HTTP 401, leaving delivery state inaccurate.
2. `EMAIL_DELIVERY_ENABLED` was previously false; no real email delivery is authorized during implementation.
3. The exact production Vercel credential/project mismatch could not be inspected because the Vercel integration returned `forbidden` / `invalidToken`. Existing project docs point to a Vercel service-role/project mismatch; the exact environment values remain unverified.
4. A duplicate DKIM TXT record at `resend._domainkey` was reported historically. DNS was not modified, and sending-domain readiness is not proven.
5. The legacy preview area was gated by `EMAIL_PREVIEWS_ENABLED` and disconnected from delivery. It remains for compatibility, while the new admin area uses the shared renderer.
6. No production migration or webhook registration has been applied; the new queue tables and routes are inert until reviewed and deployed with the migration.
