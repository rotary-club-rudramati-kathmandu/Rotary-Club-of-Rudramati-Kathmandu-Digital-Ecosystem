# Freebuff Route and Navigation Issue Register

**Owner:** Freebuff
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6` (base `origin/main` `4c54548`)
**Scope:** Web routes, navigation, sitemap, robots, admin route coverage, member/club portal routes.

Severity: Critical (release blocker) · High (must fix before release) · Medium (fix or document before release) · Low (improve when possible).

Classification per issue: **Confirmed** (reproduced/verified on candidate), **Fixed with evidence**, **Not reproducible** (could not reproduce on candidate), **Unverified** (not tested; no evidence either way).

## 1. Critical

None identified in the reviewed candidate.

## 2. High

| ID | Severity | Classification | Location | Issue | Evidence | Owner | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| F-001 | High | Confirmed (code) | `apps/web/app/sitemap.ts`, `apps/web/lib/public-site.ts` | Production sitemap is empty because `NEXT_PUBLIC_SITE_URL` is absent or invalid in the deployed build. | Code returns `[]` when site URL missing; OpenCode audit: 110-byte empty `<urlset>`; no canonical/og:url; robots has no `Sitemap:` line. | Deployment ops / OpenCode | Set `NEXT_PUBLIC_SITE_URL` to exact HTTPS origin in Vercel Preview and Production; verify sitemap and robots contain the origin. |
| F-002 | High | Unverified (external) | `docs/project-control/opencode-deployment-infrastructure-audit.md` §6, PR checks | External Cloudflare "Workers Builds" check fails on PRs with no verified disposition. | CheckRun authored by `cloudflare-workers-and-pages`, status FAILURE, build `7ac0b2a1-...`; no dashboard access. | Human admin / OpenCode | Inspect Cloudflare build log; record root cause; disable obsolete integration only with approval. Separate external integration issue; no GitHub/Cloudflare settings changed. |
| F-003 | High | Unverified | Security review (Cline) / M2; SEC-001/002/005 | Security finding M2 remains unresolved; plus SEC-001 (club admin broad update), SEC-002 (storage policy gap), SEC-005 (membership RPC escalation) on PR7. | Release readiness notes M2 unresolved; master tracker SEC findings; Cline review §16.1. | Cline / OpenCode | Close M2 or document mitigation; fix SEC-001/002/005 with SQL + app evidence before release. |

## 3. Medium

| ID | Severity | Classification | Location | Issue | Evidence | Owner | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| F-004 | Medium | Confirmed (code) | `apps/web/app/sitemap.ts` | Sitemap uses static Phase 2 content only; database-published projects, news, events, announcements are not included. | `sitemap.ts` maps `clubContent.projects` only; no DB query. Carried into PR7 (no change). | OpenCode / content owner | Either include published DB rows (anon read) or document deferral to Release 2. |
| F-005 | Medium | Confirmed (code) | `apps/web/app/sitemap.ts` | Detail URLs are generated for `/projects`, `/news`, and `/events` using the same project slug, which may not match real news/event slugs. | `clubContent.projects.flatMap` builds three prefixes per project. | Content owner | Verify each generated URL resolves to 200; remove or correct non-matching ones. |
| F-006 | Medium | Unverified | Production deployment | `/member` and `/admin/members` return cached 200 shells; cannot confirm from HTTP alone that protected data is not embedded or redirects are safe. | OpenCode audit live checks. PR7 adds `/member/*` and `/clubs/[slug]/*` protected routes; same concern extends to them. | Cline / auth owner | Browser-level verification on Preview; confirm no protected data in shell and correct redirects (incl. member/club routes). |
| F-007 | Medium | Confirmed (config) | `supabase/migrations/` | Hosted Supabase lacks content migrations (2) and portal migration (1). | Migration register: hosted not applied; 10 migration files present in candidate. | Backend owner | Apply approved missing migrations in filename order after comparison; verify RLS. |
| F-008 | Medium | Unverified | Admin content routes | Admin edit, unpublish, delete, and media upload form are implemented but not fully browser-verified. | Feature matrix. | Kilo / OpenCode | Manual QA pass for edit/unpublish/delete and media upload; record results. |
| F-009 | Medium | Unverified | Auth flows | Invitation acceptance and password recovery live email-link flows are not exercised end-to-end. | Feature matrix. | OpenCode / QA | Test accept-invitation and reset-password via Mailpit/test inbox on Preview. |
| F-010 | Medium | Confirmed (gap) | Content RLS | No automated DB tests cover content tables and storage policies. | Release readiness. | Qoder / backend | Add content RLS SQL tests; run `supabase test db`. |
| F-011 | Medium | Confirmed (config) | Media storage | `club-media` bucket is publicly readable by URL; media exposure decision pending. | Integration register: bucket public. PR7 adds `club_id` column but storage policies remain admin-only (SEC-002). | Security / ops | Decide public-read policy; document in release notes. |
| F-012 | Medium | Confirmed (lint) | `apps/web/eslint.config.mjs` | Three `<img>` lint warnings remain. | Independent review: 3 `<img>` warnings. | Kilo | Convert to `next/image` where appropriate or document exception. |
| F-013 | Medium | Confirmed (config) | Branch protection | No GitHub branch protection or rulesets; merges can happen without required checks. | OpenCode audit: `main` not protected; rulesets empty. | Human admin | Add ruleset requiring `workspace` and `database` checks plus review. |

### Medium additions for PR7 candidate (portal/club)

| ID | Severity | Classification | Location | Issue | Evidence | Owner | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| F-018 | Medium | Confirmed (code) | `apps/web/app/clubs/[slug]/members/page.tsx`, `admin/actions.ts` | Club member page reads parent `member_profiles` directly; least-privilege exposure and RLS mismatch. | Cline #1; SEC-C. | OpenCode | Club-scoped directory RPC returning minimal fields; no direct parent profile scrape. |
| F-019 | Medium | Confirmed (code) | `apps/web/app/clubs/[slug]/admin/page.tsx` and actions | Club admin scope too broad: full club row update and role granting possible via RPC. | SEC-001, SEC-005, Cline #2/#5. | OpenCode | Hardening migrations; tests. |
| F-020 | Medium | Unverified | Member/club portals | Portal routes not browser-smoke verified (responsive/a11y/loading/empty/error). | PR7 UI exists; no E2E. | Kilo (UI) + Qoder (checks) | Browser smoke recorded. |

## 4. Low

| ID | Severity | Classification | Location | Issue | Evidence | Owner | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| F-014 | Low | Confirmed (code) | `apps/web/next.config.ts` | `experimental.disableResumeDataCacheCompression` retained from Cloudflare evaluation; removal unverified on Vercel. | Deployment readiness doc. | OpenCode | Verify removal in a separate change; do not bundle with release. |
| F-015 | Low | Deferred | Mobile app | Physical device and native SecureStore untested. | Feature matrix. | Mobile owner | Device smoke recorded. Deferred from web release; does not block. |
| F-016 | Low | Unverified | `apps/web/components/admin/*` | Focus styles on admin controls rely on Tailwind defaults; not audited with keyboard-only walkthrough. | No axe audit. | Kilo | Keyboard-only walkthrough; fix missing focus rings. |
| F-017 | Low | Confirmed (config) | Email delivery | Real email delivery blocked pending SMTP/domain approval. | Integration register. | Ops | Configure only after approval; keep `EMAIL_DELIVERY_ENABLED=false` until then. |

## 5. Verified navigation (no issue) — PR7 candidate

- Public header navigation items all map to existing routes under `apps/web/app`.
- Footer "Explore" items all map to existing routes.
- Admin sidebar items with `available: true` all map to existing admin routes (Overview, Members, Email previews, Projects, Events & Meetings, News & Articles, Announcements, Media Library).
- Planned admin items (Roles & Permissions, Settings) render as disabled, non-link entries.
- Member portal routes (`/member/*`) all exist.
- Club portal routes (`/clubs/[slug]/*`) all exist.
- `robots.ts` disallows all private/auth routes and includes sitemap when site URL is set.
- `sitemap.ts` excludes private routes by construction.

## 6. Issue count summary

- Critical: 0
- High: 3 (F-001, F-002, F-003)
- Medium: 13 (F-004..F-013, F-018..F-020)
- Low: 4 (F-014..F-017)
- Total: 20

No Critical issues. Three High issues must be resolved or explicitly accepted before release. Security blockers B-004..B-007 are tracked in the blocker register.