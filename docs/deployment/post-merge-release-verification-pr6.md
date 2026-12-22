# Post-merge release verification — PR #6 (web)

**Status:** Preview blocked (Vercel Deployment Protection/SSO) + production readiness blocked on human approvals/config. No production changes made.

## Scope / guardrails

- Post-merge validation only. PR #6 was not reopened/rebuilt; no code changed; no tests rerun (all passing results were independently reproduced before this step).
- No production deploy, no DNS changes, no production env var changes, no hosted Supabase changes/migrations, no real email delivery, no unrelated merges.
- Preserved: original checkout `/Users/prajolpandey/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem` remains on `feat/phase-2-public-website@695c341` (dirty) with all overnight/mobile/.agents/ui-wireframe/uncommitted work; all other worktrees unchanged.

## 1) PR / deployment identity (verified)

| Item | Evidence |
|---|---|
| PR | https://github.com/rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem/pull/6 (`feat(web): admin content management, media library, and email previews`, MERGED 2026-12-21T03:16:30Z by sudippandey, base `main`) |
| PR head (validated) | `ff0625dd50530fc59a92838612f42db90c7f47164feb9af0f960e081a2221358` (`release/web-completion`, local release worktree `/private/tmp/rotary-release-web` clean/up-to-date; `git diff origin/main...HEAD` empty) |
| Merge commit | `4c545482a3054ac04c4330019c5a8ed4296eb24fe8f568cbe27c619022990b55` |
| Vercel project (from Vercel bot PR comment payload) | `rotary-club-of-rudramati-kathmandu-digital-ecosystem` (`prj_IA95aKlKXbFZ5SiYmlVuUlGsUqYB`, team `aura-ff3b`) |
| Vercel deployment (preview) | Inspector: https://vercel.com/aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem/ZhymZAyA98M1ZUwXnWJH5EFaie4c — Preview **Ready** / `nextCommitStatus=DEPLOYED` for commit `ff0625d` (Vercel check-run success). |
| Actual preview URL (from Vercel bot comment) | https://rotary-club-of-rudramati-kathmandu-digital-git-dae057-aura-ff3b.vercel.app |
| Checks (ff0625d) | GitHub Actions: `workspace` SUCCESS, `database` SUCCESS. Vercel: SUCCESS. Vercel Preview Comments: SUCCESS. Cloudflare Workers Builds: **FAILURE** (see §3). |

## 2) Live preview smoke test (NOT completed — blocked)

**Attempted (read-only HTTP):** `GET`/`HEAD` to preview URL for public routes (`/`, `/about`, `/projects`, `/news`, `/events`, `/leadership`, `/areas-of-focus`, `/membership`, `/contact`, `/announcements`), auth routes (`/login`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/pending-approval`, `/membership-unavailable`), protected routes (`/member`, `/admin/*`), and API (`/api/admin/media`).

**Observed:** every request returned **302** to Vercel SSO (`location: https://vercel.com/sso-api?url=...`, `set-cookie: _vercel_sso_nonce=...; Secure; HttpOnly; SameSite=Lax`, `x-robots-tag: noindex`, `server: Vercel`). No application content/headers were reachable.

**Blocker:** Vercel Deployment Protection (SSO) gates the preview. No Vercel SSO/access credentials and no authorized non-production app test credentials were available in the workspace/session. Bypassing protection would be unsafe/unauthorized.

**Not verified (blocked):** public page rendering/404/500/hydration, login/logout, unauthorized-vs-admin route protection, member management, content CRUD, media library/upload, API authorization behavior, real-session auth flows. (No real invitations/emails/data writes attempted.)

## 3) Cloudflare Workers Builds failure (investigated)

| Item | Evidence |
|---|---|
| Failing check | `Workers Builds: rotary-club-of-rudramati-kathmandu-digital-ecosystem` (app `cloudflare-workers-and-pages`) — FAILURE. Details: https://dash.cloudflare.com/366fc12c0e9041429371086e0330bd78/workers/services/view/rotary-club-of-rudramati-kathmandu-digital-ecosystem/production/builds/aba82a3d-ea42-4779-85c1-157693b492bd |
| Cloudflare bot PR comment | "Not deployed" for commit `ff0625d`. |
| Repo config | No `wrangler.toml`/Cloudflare Workers/Pages config; only `apps/web/eslint.config.mjs` contains "cloudflare" (ignore pattern). Web is configured for Vercel/Next.js (`docs/deployment/vercel-deployment.md`, ADR-0002). |
| GitHub branch protection (`main`) | None (`GET /branches/main/protection` => 404 "Branch not protected"). |
| PR state | Merged; Vercel + GitHub Actions checks succeeded. |

**Assessment:** Obsolete/misaligned external Cloudflare Git integration (account/repo-level) for a Vercel-hosted Next.js app — **not** a Vercel/web release defect evidenced by code/config, and **not required by GitHub branch protection**. It is a red check noise/risk for perception only. **Action (human, no code/hosting change):** disable/disconnect the Cloudflare Workers build integration for this repo (or mark non-blocking) in Cloudflare/GitHub app settings; do not restore Cloudflare hosting.

## 4) Production deployment checklist (evidence-based)

Sources: `docs/deployment-readiness.md`, `docs/deployment/vercel-deployment.md` (read).

### Completed (code/repo/CI evidence)
- [x] Public web routes/content/SEO metadata/robots/sitemap implemented; build passes (local).
- [x] Baseline security headers + `/auth/*` noindex/referrer policy implemented (per runbook/code).
- [x] Invite-only auth, membership authorization, server-side admin gating, RLS/content/storage policies implemented; unit+DB+integration gates reproduced passing on PR head.
- [x] Vercel selected/Documented; monorepo Next.js app (`apps/web`) builds with Vercel-default build.
- [x] PR #6 merged to `main`; Vercel preview deployment Ready for `ff0625d`; GitHub Actions checks green.
- [x] No secrets committed; service role key usage server-only.

### Incomplete / unverified (must be done)
- [ ] **Preview smoke test on real preview** (blocked by Vercel SSO) — public/auth/admin/member/content/media/API/security, no real invites/emails/data writes.
- [ ] Confirm Vercel project settings (Root `apps/web`, Node 24.x, pnpm, default build) match runbook in dashboard.
- [ ] Configure Vercel env vars per-environment (Preview/Production) exactly as runbook; `NEXT_PUBLIC_SITE_URL` public HTTPS correct per env.
- [ ] Hosted Supabase (existing project): compare migration history vs `supabase/migrations/`, apply only missing migrations in order with explicit approval (see §5).
- [ ] Hosted Supabase Auth: signup/anon disabled, email confirmation enabled, password min 12, rate limits, `site_url` + exact redirect URLs for deployed origin(s); SMTP configured; templates match `supabase/templates/`.
- [ ] Confirm RLS enabled and `private` schema/service-role functions not exposed to anon/authenticated on hosted project.
- [ ] Real-invite/recovery/admin/membership flows verified on Preview with controlled non-prod test accounts (manual).
- [ ] Backups/restore tested; monitoring/alerts/log hygiene; rollback exercised on preview.
- [ ] Remove `SUPER_ADMIN_BOOTSTRAP_TOKEN` after successful bootstrap.

### Approval-required / human-only
- [ ] Approve and apply only missing hosted Supabase migrations (never reset/prod-destructive). 
- [ ] Production SMTP/email delivery enablement (`EMAIL_DELIVERY_ENABLED`, Resend keys/addresses) — keep off until approved; no real emails.
- [ ] Super Admin bootstrap (trusted verified Auth account + one-time secret) — manual, controlled.
- [ ] Custom domain/DNS (optional, later) + matching `NEXT_PUBLIC_SITE_URL`/Supabase redirect updates.
- [ ] Disable/disconnect Cloudflare Workers build integration (or accept as non-blocking noise).

## 5) Production Supabase migration sequence (verified safe-to-review; NOT applied)

- Repo migrations (9, filename-ordered): `20261211000000_phase3_membership.sql`, `20261211001000_invitation_reissue_cooldown.sql`, `20261211002000_invitation_lifecycle.sql`, `20261211003000_fix_super_admin_check_null.sql`, `20261211004000_remove_unconfirmed_auth_lookup.sql`, `20261212151846_harden_membership_functions.sql`, `20261212153419_clear_revoked_membership_metadata.sql`, `20261219000000_release1_content.sql`, `20261219001000_fix_content_read_policies.sql`.
- Local/isolated verification evidence: isolated DB shows 9/9 applied; all 5 SQL suites (112 assertions) pass on that schema (transaction + ROLLBACK). `supabase test db` suite also includes invitation reissue integration (passes).
- Safety review (static): migrations are ordered, schema/RLS/function/policy changes; no TRUNCATE/DELETE of production data; only `drop function`/`drop policy if exists` for controlled replacements; content migration creates tables/policies and inserts storage bucket `on conflict do nothing`. Not fully idempotent for re-create-table cases (expected for tracked migrations) — therefore **apply only missing migrations in filename order after comparing hosted migration history**, with explicit approval. No reset. No hosted changes performed.

## 6) Verdict / exact next action

**Verdict:** **Preview blocked** (Vercel SSO prevents live smoke) → **production readiness blocked** pending human validation/config.

**Exact next action for project owner (in order):**
1. In Vercel (project `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`), grant authorized non-production tester access or temporarily allow protected-preview bypass for a controlled tester, then run the Preview smoke checklist against https://rotary-club-of-rudramati-kathmandu-digital-git-dae057-aura-ff3b.vercel.app (commit `ff0625d`) covering public pages, login/logout, admin authorization, member management, content CRUD, media upload/library, and API authz — **no real invitations/emails/production data writes**.
2. In Cloudflare/GitHub integration settings, disable/disconnect the obsolete Workers Build for this repo (non-Vercel, not branch-protection-required).
3. On the existing hosted Supabase project (human-approved): compare migration history to the 9 repo migrations and apply only missing ones in order; confirm Auth/SMTP/redirect/RLS exposure settings per runbooks; keep email delivery off until approved.
4. After (1)-(3) pass with evidence, perform controlled bootstrap/production env configuration per runbooks and re-issue go/no-go.

*Report generated from observed evidence; no production systems modified.*
