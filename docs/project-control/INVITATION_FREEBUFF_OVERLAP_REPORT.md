# Invitation Fix — Freebuff Overlap and Integration Report

- Date: 2026-12-24 (UTC)
- Primary worktree: `/private/tmp/rotary-release1-web-only-verified` (branch `release/1-web-only-verified`, HEAD `609cea767dc3b03b02d163e4a5e3d5b184a7daeb7b7828a434d79faa8320d68f`)
- Freebuff worktree inspected read-only: `/private/tmp/rotary-email-notifications` (branch `feat/centralized-email-notifications`, HEAD `609cea7`, uncommitted: 6 modified + 7 new files; not pushed)
- Dedicated invitation branch: `fix/release1-invitation-workflow-20261224` (based on `origin/main` `609cea7`)

## 1. Overlap Matrix

| File | Freebuff change | Invitation-fix branch change | Conflict / decision |
|---|---|---|---|
| `apps/web/app/actions/membership.ts` | Wraps `createSupabaseAdminClient()` in try/catch in `createInvitationAction` and `reissueInvitationAction` with actionable misconfiguration error; adds W-08 disabled-delivery note in `decideMembershipAction`/`revokeMemberAction`. **Keeps insert-before-preflight ordering** in `createInvitationAction`. | Same admin-client try/catch (aligned wording), **plus** `prepareInvitationDelivery()` moved before `create_membership_invitation`; removes 401-triggered post-insert `recordInvitationDeliveryFailure`/admin-alert path. Excludes W-08 hunks. | **Semantic conflict on core fix.** Do not merge blindly: take our preflight-before-insert ordering (prevents orphan `pending` invitations), keep the shared admin-client try/catch (identical), then any W-08 note is a separate small hunk owned by Freebuff's notification work. |
| `apps/web/lib/invitations.ts` | Adds `isValidEmailAddress(email)` guard before delivery (pre-existing work shared with primary worktree). | Same guard **plus** `isServiceRoleAuthFailure` classification in `recordInvitationDeliveryFailure`. | **Compatible additive.** Keep our 401 classification; guard is identical. |
| `apps/web/lib/invitation-email.ts` | Not modified. | Adds `isServiceRoleAuthFailure`, `SERVICE_ROLE_AUTH_FAILURE_MESSAGE`, and 401-aware error in `prepareInvitationDelivery`. | **No conflict.** |
| `apps/web/lib/supabase/admin.ts` + new `apps/web/lib/supabase/admin-config.ts` | Decodes service-role JWT `role`/`ref` and accepts `sb_secret_` keys; throws on mismatch. | Not modified (uses existing `createSupabaseAdminClient()`). | **No code conflict; optional future integration.** Freebuff's diagnostic can complement 401 handling after PR review, but is not required for this invitation fix and does not change the 401 root cause. |
| `apps/web/lib/email/workflow-notifications.ts` + `apps/web/lib/notifications/*` + `supabase/migrations/20261227000000_email_notification_center.sql` | Replaces direct application-email sends with a durable DB outbox + queue worker; keeps `notifyInvitationAccepted`, `notifyMembershipDecision`, `notifyInvitationDeliveryFailure` signatures. | Not modified. | **No invitation duplication.** The outbox handles membership decision/acceptance/failure-alert notifications; Supabase Auth still sends the actual invitation/acceptance email via `lib/invitations.ts` + `lib/invitation-email.ts` + `supabase/templates/invite.html`. Do not implement a competing invitation template inside the notification engine. |
| `apps/web/lib/email/templates/index.ts` | Adds/extends templates; `membershipInvitationTemplate` untouched. | Not modified. | **No conflict.** |
| `apps/web/app/actions/content.ts`, `apps/web/tests/*` | Freebuff touches content actions (P0-01/P0-02 cache freshness overlap) and does not touch invitation tests. | Only invitation-related test files + `auth-actions.test.mjs` ordering assertion. | **No conflict.** |

## 2. Smallest Safe Integration Proposal

1. Land this dedicated invitation-fix branch (`fix/release1-invitation-workflow-20261224`) first: it is based directly on `origin/main` `609cea7`, contains only the invitation workflow fix, tests, and documentation, and passes all checks.
2. When integrating Freebuff's notification engine branch:
   - Resolve `apps/web/app/actions/membership.ts` by taking **our preflight-before-insert `createInvitationAction`** plus the **shared admin-client try/catch**; keep Freebuff's W-08 notification note only as part of the notification PR.
   - Keep our `isServiceRoleAuthFailure` classification in `lib/invitation-email.ts` and `lib/invitations.ts`; keep Freebuff's `isValidEmailAddress` guard (identical).
   - Optionally adopt `admin-config.ts` diagnostic (owner review) as an additional preflight guard; it does not replace the correct production `SUPABASE_SERVICE_ROLE_KEY`.
   - Keep invitation acceptance/invite email delivery in Supabase Auth; do not add an invite email path to `lib/notifications/*`.
3. Do not merge Freebuff's branch from this worktree and do not modify `/private/tmp/rotary-email-notifications`.

## 3. Guardrails

- No production env/credential change, no `EMAIL_DELIVERY_ENABLED=true`, no real email, no production deployment.
- No commit/push to `main`; feature branch only.
