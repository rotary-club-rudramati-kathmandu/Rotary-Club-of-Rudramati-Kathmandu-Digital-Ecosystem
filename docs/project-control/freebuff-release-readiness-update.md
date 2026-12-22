# Freebuff Web Release Readiness Report (Consolidated)

**Owner:** Freebuff (release QA and deployment documentation)
**Date:** 2026-12-21
**Canonical lineage:** PR #7 `feat/portal-platform` at `062eea6` (based on `origin/main` `4c54548`)
**Worktree:** `/private/tmp/rotary-freebuff-docs` (docs-only branch `docs/freebuff-release-readiness`)
**Scope:** Web application only (`apps/web`). Mobile is explicitly deferred and preserved.
**Mode:** Documentation only. No application code, tests, migrations, CI, deployment settings, or secrets changed.

## 1. Purpose

This report consolidates Freebuff's release QA, route/navigation, responsive/accessibility, deployment prerequisite, and preview validation documentation. It is reconciled against the selected PR7 candidate lineage. It does not repeat OpenCode's full engineering audit or Qoder's complete test inventory. It focuses on web release quality, navigation, accessibility, and deployment prerequisites.

## 2. Canonical lineage decision

- **Canonical web release candidate lineage: PR #7 `feat/portal-platform`** (base `origin/main` `4c54548`, merge-base confirmed).
- **PR #8 `feat/child-club-portal` is NOT merged.** It is based on old pre-PR6 lineage, is DIRTY, and conflicts with PR7. Any unique PR8 value (e.g. `actions/clubs.ts`, `club-access.test.mjs`, child-club docs) is a selective-port decision only (SB-02/SB-03), not a merge.
- PR #7 adds: main member portal (`/member/*`), child club portal (`/clubs/[slug]/*`), club-scoped content, mobile Expo app (deferred), portal migration `20261221000000_portal_clubs.sql`, project-control/release readiness docs.
- Mobile delivery is deferred and preserved; it does not block the web release candidate.

## 3. Verified state (web, PR7 candidate)

Evidence sources: PR7 CI (workspace + database green, Vercel green), portal implementation reports, local pgTAP 5 files / 112 tests pass, web typecheck pass observed.

- Lint: PR6 baseline 0 errors, 3 `<img>` warnings (carried). PR7 lint not re-run this session; treat as to-be-verified on candidate.
- Typecheck: pass observed (web + mobile tsx) per portal report.
- Tests: PR6 91/91 web tests; PR7 CI workspace + database green. Full local repro on PR7 pending (QA-010).
- Production build: PR6 pass (exit 0). PR7 build pending repro.
- Public routes present: `/`, `/about`, `/leadership`, `/areas-of-focus`, `/projects`, `/events`, `/news`, `/announcements`, `/membership`, `/contact`, plus detail routes.
- Member portal routes present (PR7): `/member`, `/member/profile`, `/member/directory`, `/member/projects`, `/member/projects/[slug]`, `/member/events`, `/member/events/[slug]`, `/member/news`, `/member/news/[slug]`, `/member/announcements`.
- Club portal routes present (PR7): `/clubs/[slug]`, `/clubs/[slug]/profile`, `/clubs/[slug]/projects`, `/clubs/[slug]/events`, `/clubs/[slug]/news`, `/clubs/[slug]/announcements`, `/clubs/[slug]/members`, `/clubs/[slug]/admin`.
- Admin routes present: `/admin`, `/admin/members`, `/admin/email-previews`, `/admin/projects`, `/admin/events`, `/admin/news`, `/admin/announcements`, `/admin/media`.
- Auth routes present: `/login`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/auth/callback`, `/auth/complete-session`, `/pending-approval`, `/membership-unavailable`, `/access-denied`.

## 4. Open issues summary

See `freebuff-route-navigation-issue-register.md` for full detail. Counts against PR7 candidate:

- Critical: 0
- High: 3 (F-001 site URL/sitemap, F-002 retired Cloudflare (not used for hosting) check disposition, F-003 security finding M2/SEC scope)
- Medium: 10 (carried) + portal-specific additions (see blocker register)
- Low: 4 (carried)

No Critical issues. Three High issues must be resolved or explicitly accepted before release. Security findings SEC-001/SEC-002/SEC-005 and Cline #1-#3 remain open on PR7 and are release blockers (see blocker register).

## 5. Security posture (PR7 candidate)

From Cline review and master tracker §16.1-16.2 (unverified items remain unverified):

- SEC-001 High: `clubs_club_admin_update` allows broad row UPDATE on `clubs` (no column guard). OpenCode fix (SB-05).
- SEC-002 High: `media_assets_club_admin_all` DB policy exists but no matching `storage.objects` club-admin policy for `club-media` bucket (main policies admin-only). OpenCode fix (SB-08).
- SEC-005 Medium: `create_club_membership` SECURITY DEFINER upserts role/status (incl admin) with no audit event and no restriction preventing club admin granting admin role. OpenCode fix (SB-04).
- Cline #1: club members page reads parent `member_profiles` directly (least-privilege exposure). Fix SB-06.
- Cline #3: no global session invalidation on revocation/status change; stale session window. Fix SB-07.
- Cline #6: direct API/RPC bypass unverified; needs regression tests (SB-09/SB-10).

Status of each: unverified/needs fix. None are closed.

## 6. Documentation set owned by Freebuff (reconciled)

- `docs/project-control/freebuff-release-qa-checklist.md` — evidence-based QA checklist (local/preview/production separated).
- `docs/project-control/freebuff-route-navigation-issue-register.md` — route/navigation issue register (issues classified against PR7 candidate).
- `docs/project-control/freebuff-responsive-accessibility-findings.md` — responsive/accessibility findings (code-review based; no browser automation).
- `docs/deployment/freebuff-deployment-prerequisites.md` — deployment prerequisites checklist.
- `docs/project-control/freebuff-preview-validation-report.md` — preview validation report template (to be filled on Preview).
- `docs/project-control/freebuff-release-blocker-register.md` — blocker register with owner/severity/evidence/dependency/acceptance criteria.

## 7. Items not owned by Freebuff

- Architecture and integration: OpenCode.
- UI implementation: Kilo.
- Security review: Cline.
- Automated testing: Qoder.
- Backend/migrations/Supabase/email: backend owner.

Conflicts or requests should be routed to OpenCode rather than editing other agents' files.

## 8. Recommended next actions

1. Resolve F-001 by setting `NEXT_PUBLIC_SITE_URL` in Vercel Preview/Production and verifying sitemap/robots.
2. Obtain retired Cloudflare (not used for hosting) build log and record disposition for F-002 (external integration issue; no settings change).
3. Close or document mitigation for security finding M2/F-003.
4. Complete OpenCode security fixes SB-04..SB-09 on PR7 lineage; Cline review SB-11; Qoder tests SB-10.
5. Run the preview validation report against a Vercel Preview deployment of the PR7 candidate.
6. Compare hosted Supabase migration history with `supabase/migrations/` and apply approved missing migrations in filename order (9 baseline + portal migration).
7. Configure production Auth redirect URLs/Site URL; bootstrap Super Admin; remove bootstrap token.
8. Decide/configure production email delivery (keep `EMAIL_DELIVERY_ENABLED=false` until approved).
9. Integrate PR #7 (with security fixes) after approval; never merge PR #8.

## 9. What remains unverified

- No live Preview or Production validation performed by Freebuff this session. Preview URL and credentials are not available; all preview/production items are unchecked templates.
- PR7 full web lint/typecheck/test/build not re-run locally this session (CI evidence reused; local repro pending QA-010).
- Hosted Supabase migration history not compared or applied.
- Auth redirect URLs, SMTP/Resend, domain/DNS, and Vercel env var presence not verified (no authenticated access).
- retired retired Cloudflare (not used for hosting) Workers Builds legacy check check disposition not resolved (no dashboard access).
- Browser/E2E smoke not run; responsive/a11y findings are code-review based only.
- No real email delivery tested; `EMAIL_DELIVERY_ENABLED` must remain false until approved.