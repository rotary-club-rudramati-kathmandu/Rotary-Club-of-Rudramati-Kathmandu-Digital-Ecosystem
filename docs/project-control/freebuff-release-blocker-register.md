# Freebuff Release Blocker Register (Web Release Candidate)

**Owner:** Freebuff
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6`
**Scope:** Web only. Mobile deferred.

Severity: Critical (release blocker) · High (must fix before release) · Medium (fix or document before release) · Low (improve when possible).

Each blocker has: ID, severity, description, owner, evidence, dependency, acceptance criteria, status.

## B-001 — Empty production sitemap (site URL missing)
- Severity: High
- Description: `/sitemap.xml` returns empty `<urlset>` and robots has no `Sitemap:` line when `NEXT_PUBLIC_SITE_URL` is absent/invalid.
- Owner: Deployment ops / OpenCode
- Evidence: `apps/web/app/sitemap.ts` returns `[]` when `getOptionalSiteUrl()` is null; OpenCode audit: 110-byte empty urlset.
- Dependency: Vercel env configuration (A6/A7 approval).
- Acceptance criteria: `NEXT_PUBLIC_SITE_URL` set to exact HTTPS origin in Vercel Preview and Production; verify sitemap and robots contain the origin.
- Status: Open (F-001).

## B-002 — Retired Cloudflare check (non-blocking legacy status)
- Severity: Low (administrative cleanup; not a release blocker)
- Description: A legacy Cloudflare Workers Builds check may remain visible on historical PRs. Cloudflare is retired from this project; Vercel is the sole hosting platform.
- Owner: Repository administrator
- Evidence: Historical check-run metadata only; it is not part of the Vercel deployment path.
- Dependency: Optional GitHub ruleset/check-list cleanup.
- Acceptance criteria: Ensure branch protection and release gates do not require the obsolete Cloudflare check. Do not reconnect Cloudflare or treat its failure as a release blocker.
- Status: Deferred / non-blocking.

## B-003 — Security finding M2 / SEC scope
- Severity: High
- Description: Security finding M2 remains unresolved; full scope unknown in this doc; plus SEC-001/002/005 and Cline #1-#3 on PR7.
- Owner: Cline (review) / OpenCode (fix)
- Evidence: Release readiness notes M2 unresolved; master tracker SEC-001..SEC-009; Cline review §16.1.
- Dependency: SB-04..SB-09 (OpenCode), SB-11 (Cline).
- Acceptance criteria: Close M2 or document mitigation; SEC-001/002/005 fixed with SQL + app evidence; Cline review no unresolved High.
- Status: Open (F-003).

## B-004 — Club Admin broad row update on `clubs`
- Severity: High (security)
- Description: `clubs_club_admin_update` allows any club admin to UPDATE the whole `clubs` row (no column guard); can reparent/deactivate/change slug.
- Owner: OpenCode
- Evidence: `supabase/migrations/20261221000000_portal_clubs.sql` policy `clubs_club_admin_update` (SEC-001/SEC-A).
- Dependency: SB-05.
- Acceptance criteria: Restrictive WITH CHECK/trigger limits club admin updates to safe columns; super admin retains full update; SQL tests for allowed/disallowed.
- Status: Open.

## B-005 — Club-admin storage policy gap
- Severity: High (security)
- Description: `media_assets_club_admin_all` DB policy exists but no matching `storage.objects` club-admin policy for `club-media` bucket (main policies admin-only); uploads inconsistent/blocked.
- Owner: OpenCode
- Evidence: PR6 `20261219000000_release1_content.sql` storage policies admin-only; PR7 migration adds none (SEC-002/SEC-B).
- Dependency: SB-08.
- Acceptance criteria: Storage insert/update/delete/select policies aligned with club-admin DB policy; path scoping prevents cross-club overwrite; tests.
- Status: Open.

## B-006 — `create_club_membership` privilege escalation
- Severity: High (security)
- Description: SECURITY DEFINER RPC grants club admin ability to grant `admin` role / reactivate arbitrary users in their club; no audit event.
- Owner: OpenCode
- Evidence: `20261221000000_portal_clubs.sql` `create_club_membership` (SEC-005, Cline #2/#5).
- Dependency: SB-04.
- Acceptance criteria: Club admin cannot escalate to club admin or alter protected roles; direct RPC denial for forbidden cases; audit event.
- Status: Open.

## B-007 — Stale session after revocation/status change
- Severity: High (security)
- Description: No global session invalidation on revoke/reject/pending changes; existing Supabase session cookies remain valid until expiry.
- Owner: OpenCode
- Evidence: `apps/web/lib/membership.ts`, `apps/web/lib/club-access.ts`, `proxy.ts`; login action re-checks; revocation functions do not revoke sessions (Cline #3).
- Dependency: SB-07.
- Acceptance criteria: Next protected request/API action denied and session cleared/blocked after status becomes revoked/rejected/pending.
- Status: Open.

## B-008 — Club member profile exposure (least privilege)
- Severity: Medium (security)
- Description: Club members/admin pages read parent `member_profiles` directly; exposes email/role/status; RLS blocks non-admin but code path overreaches.
- Owner: OpenCode
- Evidence: `apps/web/app/clubs/[slug]/members/page.tsx`, `apps/web/app/clubs/[slug]/admin/actions.ts` (Cline #1, SEC-C).
- Dependency: SB-06.
- Acceptance criteria: Club-scoped directory RPC returning least-privilege fields; no direct parent profile scrape; club ownership enforced.
- Status: Open.

## B-009 — Hosted Supabase migration history not compared/applied
- Severity: Medium
- Description: Hosted project lacks content migrations (2) and portal migration (1); history not compared.
- Owner: Backend owner / OpenCode guidance
- Evidence: Migration register: hosted not applied; `supabase/migrations/` has 10 files.
- Dependency: Human approval (A6).
- Acceptance criteria: Compare hosted history with `supabase/migrations/`; apply only approved missing migrations in filename order; verify RLS.
- Status: Open.

## B-010 — Auth redirect/SMTP/domain/Vercel env unverified
- Severity: Medium
- Description: Production Auth redirect URLs, Site URL, SMTP/Resend, domain/DNS, Vercel env var presence not verified (no authenticated access).
- Owner: Ops / OpenCode guidance
- Evidence: Deployment prerequisites; no authenticated Vercel/Supabase access.
- Dependency: Human approval (A7).
- Acceptance criteria: Env vars present (names only), Auth redirects exact, SMTP configured or explicitly deferred, domain decided.
- Status: Open.

## B-011 — Super Admin bootstrap not completed
- Severity: Medium
- Description: Initial Super Admin bootstrap and token removal not done.
- Owner: Ops
- Evidence: Deployment prerequisites §5.
- Dependency: A7 approval.
- Acceptance criteria: Bootstrap POST via secure shell; `/admin/members` loads as Super Admin; token removed and redeployed.
- Status: Open.

## B-012 — Direct API/RPC bypass unverified
- Severity: Medium
- Description: No automated regression proving denial cases for cross-club, revoked session, direct REST/RPC.
- Owner: Qoder (tests) / OpenCode (fix)
- Evidence: Cline #6 unverified; test gaps.
- Dependency: SB-09/SB-10.
- Acceptance criteria: Unit/integration denials for create/save/delete content, club RPCs, membership actions; `supabase test db` passes.
- Status: Open.

## B-013 — Sitemap uses static content only
- Severity: Medium
- Description: Sitemap maps static Phase 2 content; DB-published projects/news/events/announcements not included; detail URLs generated for all three prefixes per project may not match real slugs.
- Owner: OpenCode / content owner
- Evidence: `apps/web/app/sitemap.ts` (F-004/F-005).
- Dependency: Content decision.
- Acceptance criteria: Either include published DB rows (anon read) or document deferral to Release 2; verify each generated URL resolves 200.
- Status: Open.

## B-014 — Admin edit/unpublish/delete/media not browser-verified
- Severity: Medium
- Description: Admin content CRUD and media upload implemented but not fully browser-verified.
- Owner: Kilo / OpenCode
- Evidence: Feature matrix (F-008).
- Dependency: Preview smoke.
- Acceptance criteria: Manual QA pass recorded for edit/unpublish/delete and media upload.
- Status: Open.

## B-015 — Invitation/recovery live email-link flows not exercised
- Severity: Medium
- Description: Accept-invitation and password recovery via live token not exercised end-to-end.
- Owner: OpenCode / QA
- Evidence: Feature matrix (F-009).
- Dependency: Preview + test inbox (no real emails).
- Acceptance criteria: Test accept-invitation and reset-password via Mailpit/test inbox on Preview.
- Status: Open.

## B-016 — No automated content RLS tests
- Severity: Medium
- Description: No automated DB tests cover content tables and storage policies.
- Owner: Qoder / backend
- Evidence: Release readiness (F-010).
- Dependency: SB-10.
- Acceptance criteria: Add content RLS SQL tests; run `supabase test db`.
- Status: Open.

## B-017 — `club-media` bucket publicly readable by URL
- Severity: Medium
- Description: Media exposure decision pending; bucket public.
- Owner: Security / ops
- Evidence: Integration register (F-011).
- Dependency: Security decision.
- Acceptance criteria: Decide public-read policy; document in release notes.
- Status: Open.

## B-018 — Branch protection absent
- Severity: Medium
- Description: No GitHub branch protection/rulesets; merges can happen without required checks.
- Owner: Human admin
- Evidence: OpenCode audit (F-013).
- Dependency: Human admin.
- Acceptance criteria: Add ruleset requiring `workspace` and `database` checks plus review.
- Status: Open.

## B-019 — Mobile app untested on device
- Severity: Low
- Description: Physical device and native SecureStore untested.
- Owner: Mobile owner
- Evidence: Feature matrix (F-015).
- Dependency: Deferred; does not block web release.
- Acceptance criteria: Device smoke on iPhone/Android recorded. Deferred from web release.
- Status: Deferred.

## B-020 — Retained `disableResumeDataCacheCompression`
- Severity: Low
- Description: `experimental.disableResumeDataCacheCompression` retained from Cloudflare evaluation; removal unverified on Vercel.
- Owner: OpenCode
- Evidence: Deployment readiness (F-014).
- Dependency: Separate change.
- Acceptance criteria: Verify removal in separate change; do not bundle with release.
- Status: Open.

## B-021 — Focus styles not audited
- Severity: Low
- Description: Admin focus styles rely on Tailwind defaults; no keyboard-only walkthrough.
- Owner: Kilo
- Evidence: F-016, A-003.
- Dependency: SB-12.
- Acceptance criteria: Keyboard-only walkthrough of admin pages; fix missing focus rings; define one focus-ring utility.
- Status: Open.

## B-022 — Real email delivery blocked
- Severity: Low
- Description: Real email delivery blocked pending SMTP/domain approval; `EMAIL_DELIVERY_ENABLED` must remain false.
- Owner: Ops
- Evidence: F-017.
- Dependency: A7 approval.
- Acceptance criteria: Configure only after approval; keep `EMAIL_DELIVERY_ENABLED=false` until then.
- Status: Open.

## B-023 — Three `<img>` lint warnings
- Severity: Low
- Description: Admin media components use `<img>` (3 warnings).
- Owner: Kilo
- Evidence: Lint (F-012, A-005).
- Dependency: SB-12.
- Acceptance criteria: Convert to `next/image` where appropriate or document exception with dimensions.
- Status: Open.

## Summary

- Total blockers: 23 (B-001..B-023).
- Critical: 0.
- High: 6 (B-001, B-003, B-004, B-005, B-006, B-007). B-002 is retired legacy integration cleanup and is non-blocking.
- Medium: 11.
- Low: 6 (including B-002 legacy cleanup and deferred mobile).
- Release is NOT approved until all High items are resolved or explicitly risk-accepted with owner signoff, and preview smoke passes.