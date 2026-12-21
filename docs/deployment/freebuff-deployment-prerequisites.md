# Freebuff Deployment Prerequisites

**Owner:** Freebuff
**Scope:** Web deployment to Vercel. No production settings are changed by this document.
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6`
**Companion docs:** `docs/deployment/vercel-deployment.md`, `docs/deployment/deployment-readiness.md`, `docs/project-control/opencode-deployment-infrastructure-audit.md`, `docs/project-control/freebuff-release-blocker-register.md`.

## 1. Vercel project

- [ ] Project imported from the existing GitHub repository.
- [ ] Project slug confirmed: `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`.
- [ ] Root Directory set to `apps/web`.
- [ ] Framework Preset: Next.js.
- [ ] Package Manager: pnpm (10.34.9).
- [ ] Install Command: Vercel default preferred; use `pnpm install --frozen-lockfile` only if needed.
- [ ] Build Command: Vercel default `next build` preferred.
- [ ] Output Directory: Next.js default (`.next`); do not override.
- [ ] Node.js version: 24.x (align with `.nvmrc` / `package.json` engines).
- [ ] Production Branch confirmed as `main`.
- [ ] Preview deployments enabled for pull requests.

## 2. Environment variables (names only; never values)

Required in Vercel for Preview and Production as appropriate:

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `NEXT_PUBLIC_SITE_URL` (exact HTTPS origin for that environment) — **missing/unverified; B-001**
- [ ] `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- [ ] `SUPER_ADMIN_BOOTSTRAP_TOKEN` (server-only, temporary) — **B-011**

Email-related (only when approved):

- [ ] `EMAIL_DELIVERY_ENABLED` (keep false until approved)
- [ ] `RESEND_API_KEY`
- [ ] `EMAIL_FROM_ADDRESS`
- [ ] `EMAIL_REPLY_TO_ADDRESS`
- [ ] `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`
- [ ] `EMAIL_PREVIEWS_ENABLED` (false in production unless approved)

Rules:

- `NEXT_PUBLIC_*` values are browser-visible; never put secrets there.
- Server-only keys must not be prefixed with `NEXT_PUBLIC_`, must not be used in client components, and must never be logged.
- `NEXT_PUBLIC_SITE_URL` must match the deployed origin used for Auth redirects.

Missing/unverified values (no secret values exposed): `NEXT_PUBLIC_SITE_URL` (B-001), `SUPABASE_SERVICE_ROLE_KEY` presence (B-010), `SUPER_ADMIN_BOOTSTRAP_TOKEN` (B-011), all email vars (B-022).

## 3. Supabase migration history comparison

Candidate migrations (in filename order), 10 total:

1. `20261211000000_phase3_membership.sql`
2. `20261211001000_invitation_reissue_cooldown.sql`
3. `20261211002000_invitation_lifecycle.sql`
4. `20261211003000_fix_super_admin_check_null.sql`
5. `20261211004000_remove_unconfirmed_auth_lookup.sql`
6. `20261212151846_harden_membership_functions.sql`
7. `20261212153419_clear_revoked_membership_metadata.sql`
8. `20261219000000_release1_content.sql` (content/media/RLS; 2 missing on hosted)
9. `20261219001000_fix_content_read_policies.sql`
10. `20261221000000_portal_clubs.sql` (PR7: clubs, memberships, club-scoped content, RLS, helper functions) — **new in candidate**

- [ ] Compare hosted migration history with `supabase/migrations/`; identify missing migrations (read-only compare).
- [ ] Apply only approved missing migrations, in filename order. Never reset production. Never edit applied migration history.
- [ ] Regenerate/verify `packages/database/src/database.types.ts` against reconciled schema (OpenCode).
- [ ] `supabase test db` passes including club/portal RLS coverage (Qoder).

PR #8 migration `20261220000000_child_club_membership.sql` is rejected for integration (wrong base lineage); do not apply.

## 4. Supabase Auth configuration

- [ ] Use the existing hosted Supabase project; do not create a replacement.
- [ ] Auth settings: email sign-up disabled, anonymous sign-in disabled, email confirmation enabled, minimum password length 12.
- [ ] `site_url` set to the production origin.
- [ ] `additional_redirect_urls` contains only exact callback URLs (e.g. `https://<host>/auth/callback`). No broad wildcards without review.
- [ ] Preview redirect strategy documented and limited.
- [ ] SMTP configured in hosted Supabase Auth; templates match `supabase/templates/` (or explicitly deferred).
- [ ] RLS enabled on `member_profiles`, `membership_invitations`, `membership_decisions`, `membership_audit_events`, `platform_bootstrap`, `clubs`, `club_memberships`, `media_assets`, content tables.
- [ ] `private` schema not exposed through the API.
- [ ] Service-role-only functions not executable by `anon` or `authenticated`.

## 5. SMTP / Resend readiness

- [ ] `EMAIL_DELIVERY_ENABLED` remains false in Preview and Production until approved (B-022).
- [ ] If approved: configure Resend API key, from/reply-to addresses, admin notification addresses in Supabase Auth SMTP and/or Vercel env.
- [ ] Verify templates in `supabase/templates/` (invite, magic_link, recovery) match hosted Auth templates.
- [ ] No real email sends during validation; use Mailpit/test inbox on Preview for accept-invitation/reset-password flows.
- [ ] Document delivery decision in release notes.

## 6. Domain and DNS

- [ ] Initial validation can use the default Vercel-assigned domain.
- [ ] If a custom domain is added later, update `NEXT_PUBLIC_SITE_URL` (Production) and Supabase Auth Site URL/Redirect URLs.
- [ ] Cloudflare may remain for DNS management; it is not the application host.
- [ ] Cloudflare Workers/Pages GitHub App disposition recorded (disconnect or restrict) before release (B-002). No GitHub/Cloudflare settings changed by Freebuff; human admin action required.

## 7. Super Admin bootstrap

- [ ] Create or verify the initial administrator's Auth account through a trusted Supabase admin interface.
- [ ] Run the one-time bootstrap POST to `/api/admin/bootstrap` with the bearer token from a secure shell (never browser JavaScript).
- [ ] Verify `/admin/members` loads as Super Admin.
- [ ] Remove `SUPER_ADMIN_BOOTSTRAP_TOKEN` from Vercel and redeploy.

## 8. Storage and RLS (PR7)

- [ ] `club-media` bucket exists (public read by URL per current policy) — exposure decision pending (B-017).
- [ ] Storage policies aligned with club-admin DB policy (currently admin-only; gap SEC-002/B-005) — fix before release.
- [ ] Club-scoped content RLS verified: club member/admin isolation, parent isolation, revoked/pending denied.
- [ ] No `club_id` added to `member_profiles` (design constraint).

## 9. Preview deployment smoke tests

- [ ] Preview deployment created for the release candidate commit.
- [ ] Public routes return 200: `/`, `/about`, `/leadership`, `/areas-of-focus`, `/projects`, `/events`, `/news`, `/announcements`, `/membership`, `/contact`.
- [ ] Project/news/event detail routes return 200 for every published slug.
- [ ] Member portal routes return 200 for active member; redirect for signed-out (new in PR7).
- [ ] Club portal routes return 200 for club member; redirect otherwise (new in PR7).
- [ ] `/login` renders; signed-out `/member` and `/admin` redirect correctly.
- [ ] `/auth/callback` returns 200 with `Referrer-Policy: no-referrer`.
- [ ] `/auth/complete-session` works.
- [ ] Cookie/session behavior verified.
- [ ] Server actions and route handlers work.
- [ ] `robots.txt` and `sitemap.xml` contain the Preview origin.
- [ ] Admin membership flows tested with controlled test accounts.

## 10. Production smoke tests

- [ ] Production deployment verified over HTTPS.
- [ ] HTTP redirects to HTTPS.
- [ ] Security headers present (`nosniff`, frame denial, permissions policy, HSTS).
- [ ] Public routes and detail routes return 200.
- [ ] Member/club portal routes behave correctly (redirects, no data leak).
- [ ] `/robots.txt` disallows private routes and includes `Sitemap:`.
- [ ] `/sitemap.xml` is non-empty and uses the production origin.
- [ ] No runtime error markers in sampled pages.
- [ ] Super Admin bootstrap completed and token removed.
- [ ] Monitoring and alerting configured (Supabase, email, Vercel).

## 11. Rollback

- [ ] Application rollback: redeploy previous known-good build via Vercel.
- [ ] Code rollback: revert the offending PR on GitHub; Vercel redeploys.
- [ ] Database: prefer forward-fix migrations; no production reset.
- [ ] Super Admin unavailable: use separately reviewed operational procedure.
- [ ] Portal/club schema: forward-fix only; never reset.

## 12. Release gate

Release is approved only when:

- Automated checks pass (`pnpm lint`, `pnpm typecheck`, `pnpm --filter web test`, `pnpm --filter web build`, GitHub `workspace` and `database`).
- No open Critical or High items in the route/navigation issue register (F-001..F-003 resolved or accepted).
- Security blockers B-004..B-007 resolved or risk-accepted with signoff.
- Preview smoke tests pass.
- Hosted migrations applied and verified.
- Production smoke tests pass.
- Mobile remains deferred and does not block.