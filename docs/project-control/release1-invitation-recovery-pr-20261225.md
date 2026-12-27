# Release 1 — Invitation Recovery & Media Upload Integration (2026-12-25)

## Scope

Web-only Release 1 integration based on pushed commit `f75c1a9` (`fix/release1-invitation-workflow-20261224`), which already carries the invitation preflight fix:

- `apps/web/app/actions/membership.ts` — runs `prepareInvitationDelivery` before `create_membership_invitation`, preventing orphan `pending` invitations when the service-role credential is rejected; wraps `createSupabaseAdminClient()` in try/catch for both create and reissue actions.
- `apps/web/lib/invitation-email.ts` — `isServiceRoleAuthFailure` detects PostgREST 401 / `PGRST301` / invalid-JWT errors and returns a secret-free actionable message.
- `apps/web/lib/invitations.ts` — reports 401 status-write failures with the same actionable message; validates recipient email before delivery.
- `apps/web/tests/invitation-delivery.test.mjs`, `membership-actions.test.mjs`, `invitation-lifecycle.test.mjs`, `auth-actions.test.mjs` — regression and negative coverage.

Selectively carried over from the canonical dirty worktree (`/private/tmp/rotary-release1-web-only-verified`, original preserved untouched):

- `apps/web/app/api/admin/media/route.ts` — `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff` on all admin media API responses.
- `apps/web/app/admin/media/page.tsx` — explicit media column projection and `.limit(100)` instead of unbounded `.select("*")`.
- `apps/web/components/admin/admin-sidebar.tsx` — mobile admin dialog unmounts when closed instead of remaining in the DOM with `hidden`.
- `apps/web/app/actions/membership.ts` + `apps/web/tests/membership-actions.test.mjs` — membership decision/revocation results disclose when email delivery is disabled (`notification.skipped`).
- `apps/web/tests/admin-media-page-and-drawer.test.mjs`, `admin-media-route.test.mjs`, `resend-provider.test.mjs` — related tests.

Additional independently verified fix:

- `apps/web/next.config.ts` + `apps/web/tests/upload-body-limit.test.mjs` — set `experimental.serverActions.bodySizeLimit: "6mb"` so admin media uploads up to the existing 5 MB `MAX_UPLOAD_BYTES` (`apps/web/app/actions/content.ts`) are not rejected by Next.js's default 1 MB Server Action body limit (confirmed production HTTP 413 on `/admin/media`, 2026-12-23T03:28:05Z). `uploadMediaAction` still enforces admin authorization, MIME type allowlist, and 5 MB size cap. Body parsing happens before authorization, so the limit is kept bounded at 6 MB.

## Root cause and owner gates (unchanged)

P1 invitation delivery remains blocked by owner-controlled Production `SUPABASE_SERVICE_ROLE_KEY` (demo HS256 `supabase-demo` key incompatible with hosted ES256 project `bgmekngdcyvgpryofxdx`), producing HTTP 401 on `find_auth_user_id` and `set_invitation_delivery_status`, plus `EMAIL_DELIVERY_ENABLED=false`. Five historical invitations remain `pending`. No env, DB, DNS, email, merge, or production deployment action has been performed.

Production `NEXT_PUBLIC_SITE_URL` was verified effective on 2026-12-25: `https://rcrudramatikathmandu.org.np/robots.txt` and `/sitemap.xml` emit the canonical origin, and `/login`, `/events`, `/admin`, `/news`, `/projects`, `/announcements` all return HTTP 200 with no `NEXT_PUBLIC_SITE_URL must be configured in production.` error. Repeated runtime errors through 2026-12-24T10:51:36Z were associated with preview deployment `dpl_2p61kNAQ6KW4KPFDLtBp7wzmBegp` (`f75c1a9`), which lacked a branch-specific Preview value. Owner approval is still required for any Vercel env change, including Preview value for this PR branch.

## Deferred (separate approval required)

W-03 media privacy (public `club-media` bucket / `media_assets_read_all` / migration drift), W-04 Kathmandu timezone, W-10 un-gated `resetPasswordForEmail`, W-17 full pagination, and Cloudflare stale build integration.
