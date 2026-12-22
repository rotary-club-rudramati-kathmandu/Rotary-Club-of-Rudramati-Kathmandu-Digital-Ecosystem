# OpenCode Deployment Infrastructure Audit

**Scope:** Vercel / Cloudflare / hosting deployment chain only. Supabase, authentication internals, database security, storage, and email backend configuration are owned by CodeBuddy and are not audited here except where a deployment reference is unavoidable.  
**Date:** 2026-12-20  
**Mode:** STRICTLY READ-ONLY. No deploy, DNS, Vercel, Cloudflare, GitHub, Supabase, or email configuration was changed.  
**Repository:** `<repo-root>`  
**Branch:** `feat/phase-2-public-website`  
**Expected / actual HEAD:** `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`  
**Vercel project supplied by owner:** `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`  
**Production website supplied by owner:** `https://rotary-club-of-rudramati-kathmandu.vercel.app/`

## 1. Executive summary

Vercel is the active application hosting platform for the supplied production URL. Live HTTP checks confirm HTTPS, HTTP-to-HTTPS redirect, Vercel response headers, reachable public routes, and reachable static assets. The repository at PR #3 HEAD contains no Wrangler or OpenNext deployment files; commit `695c341` removed them while migrating hosting to Vercel. The failed Cloudflare `Workers Builds` check is therefore best characterized as a stale/legacy external GitHub check from the earlier Cloudflare integration, but its exact build failure cause is **not verified** because Cloudflare dashboard access is unavailable.

Deployment readiness is blocked by three concrete gaps: (1) authenticated Vercel project settings and environment variable presence cannot be inspected from this machine; (2) production metadata evidence indicates `NEXT_PUBLIC_SITE_URL` was absent or invalid in the deployed build (empty sitemap, no canonical URL, no sitemap link in robots.txt); and (3) the Cloudflare check has no verified disposition and remains a failing external signal on PR #3. No evidence was found that the production domain is served by a Cloudflare Worker; DNS and headers point to Vercel.

**Verdict:** `READY AFTER SPECIFIC REMEDIATIONS`

## 2. Repository identity and Git status

### Identity / integrity (verified)

| Item | Result |
|---|---|
| Repository path | `<repo-root>` |
| Current branch | `feat/phase-2-public-website` |
| HEAD | `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075` |
| Expected HEAD match | Yes |
| `origin/feat/phase-2-public-website` | Same SHA (`git ls-remote --heads origin feat/phase-2-public-website`) |
| `origin/main` | `e27df08534c2d58ba99b1f9ed65f60f4e5bf54d52f17644500a68fa505812275` |
| Merge base `origin/main...HEAD` | `4abbdcc35561bfbc1e36c13c6f47466a791720b7d456ad4c51dcc94795c1521f` |
| PR #3 head | `695c341...`, matches local/origin/expected |

### Initial Git status (recorded before audit)

- `git status --short | wc -l`: **114** status lines (untracked directories are collapsed in short status).
- Tracked changes: **45** (44 modified, 1 deleted).
- Untracked paths (`git ls-files --others --exclude-standard | wc -l`): **726**.
- Representative tracked changes: `README.md`, `apps/mobile/*`, `apps/web/.env.example`, auth/membership actions, public event/news/project pages, `apps/web/app/globals.css`, `package.json`, `pnpm-lock.yaml`, shared/database types, Supabase config/templates/tests.
- No destructive/reset/stash/commit operation was performed.

### Final Git status (recorded after report creation)

- `git status --short | wc -l`: **114** status lines (the new report is inside the already-untracked `docs/project-control/` directory, so collapsed short-status count is unchanged).
- Tracked changes: **45** (unchanged: 44 modified, 1 deleted).
- Untracked paths: **728** (increase of 2 from the initial 726: this report, plus `.codebuddy/worktrees/safe-rose-81a9/supabase/.temp/cli-latest`, a Supabase CLI version marker created at 16:28 in a CodeBuddy worktree by another process — not by this read-only audit and not a database-state change).
- Only file created by this task: `docs/project-control/opencode-deployment-infrastructure-audit.md`.
- No repository file was modified by this task; no Git/settings/deployment/backend state was changed. The CodeBuddy worktree temp marker is noted for completeness and was left untouched.

## 3. Vercel configuration

### Access limitation

Authenticated Vercel inspection was unavailable:

- `vercel` CLI: not installed / no version output.
- `VERCEL_TOKEN`, `VERCEL_API_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`: absent in shell environment.
- Unauthenticated Vercel API request to project endpoint returned HTTP `403`.
- No `.vercel/` directory and no `vercel.json` / `apps/web/vercel.json` in the repository.
- Public Vercel project URL `https://vercel.com/aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem` returned an application shell; unauthenticated text included generic “No Production Deployment” / “Connect Git” UI, which is **not reliable evidence** about the authenticated project because the live production URL is reachable and served by Vercel.
- GitHub Deployments API for PR head: `0` records; GitHub status API produced no output. Vercel does not necessarily publish GitHub Deployment records, so this is not proof of absence of Vercel deployments.

### Verified from repository and live production

| Item | Finding | Evidence |
|---|---|---|
| Project identity / ownership | Supplied slug `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`; public page title matches project name. Full authenticated ownership/settings not verified. | Owner-provided project slug; webfetch page title. |
| GitHub repository connection | Intended per docs: Vercel Git integration from the GitHub repo; exact connected repo/branch not verifiable without Vercel auth. No duplicate deploy workflow exists in GitHub Actions. | `docs/deployment/vercel-deployment.md`; `.github/workflows/checks.yml`. |
| Production branch | Intended: `main` (repo default). Vercel setting not verified. Docs explicitly say confirm in Vercel. | `docs/deployment/vercel-deployment.md:5`, `docs/deployment-readiness.md`. |
| Root directory | Intended / required: `apps/web`. Vercel setting not verified. | Vercel runbook; monorepo layout; `pnpm-workspace.yaml`. |
| Framework preset | Intended: Next.js; repo app is Next.js `16.5.1`. Vercel preset not verified. | `apps/web/package.json`, Vercel runbook. |
| Install command | Docs prefer Vercel default; explicit fallback `pnpm install --frozen-lockfile`. CI uses `pnpm install --frozen-lockfile`. Actual Vercel command not verified. | `.github/workflows/checks.yml`, runbook. |
| Build command | Repo script `next build`; docs prefer Vercel default `next build`. Actual Vercel command not verified. | `apps/web/package.json`, runbook. |
| Node runtime | Repo requires Node `24` (`.nvmrc`) / `^24.3.0` (`package.json` engines). Vercel Node version not verified. | `.nvmrc`, root `package.json`. |
| Production domain | Supplied production URL is a Vercel default domain. DNS A records for the hostname are Vercel IPs; HTTPS response has `server: Vercel` and `x-vercel-id`. No custom domain evidence found. | `dig`, `curl -I`. |
| Preview deployment config | Not verified. No authenticated Vercel access or preview URL supplied. | Access limitation above. |
| Recent deployment history | Not verified. No authenticated Vercel deployment list; no GitHub Deployment records for head SHA. | Vercel API 403; GitHub Deployments API empty. |
| Most recent successful production deployment | Not verified. Live site is reachable, but build commit/deployment ID cannot be identified from headers. Production static asset `favicon.ico` had `last-modified: Thu, 17 Dec 2026 18:04:47 GMT`, suggesting a deployment around that date, but this is not conclusive. | `curl -I` production. |
| Recent failed deployments | Not verifiable without Vercel dashboard/API access. Cloudflare PR check failure is unrelated to Vercel. | Access limitation. |

## 4. Environment variable presence matrix

Names only; **no values were printed or inspected**. “Presence” means verified in Vercel project settings, which was not possible.

| Variable | Exposure | Required by PR #3 HEAD app code? | Verified in Vercel? | Deployment evidence / concern |
|---|---|---:|---:|---|
| `NEXT_PUBLIC_SITE_URL` | Public (`NEXT_PUBLIC_*`) | Yes | **No** | Strong runtime evidence of absence/invalid value in deployed build: `/sitemap.xml` is empty (`110` bytes), homepage has no canonical/`og:url` marker, and `robots.txt` has no `Sitemap:` line. Code intentionally omits these when site URL is missing/invalid. |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | No | Public site and `/login` render without obvious runtime error; this does not prove correct value. Backend verification is CodeBuddy-owned. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | No | Same as above. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Yes | No | Used by server admin client/actions. Must be set only in Vercel server environment; presence not verified. |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | Server-only, temporary | Yes (bootstrap only) | No | Should be removed after successful bootstrap; presence/lifecycle not verifiable from here. |
| `NODE_ENV` | Runtime | Framework-managed | N/A | Used to guard secure cookies/HSTS; Vercel production should set it automatically. |
| `EMAIL_DELIVERY_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO_ADDRESS`, `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`, `EMAIL_PREVIEWS_ENABLED` | Server-only email flags/secrets | Not in PR #3 HEAD; present in accumulated local working tree only | No | Relevant to later email PR, not PR #3. CodeBuddy owns backend/email configuration audit. |

Application references in PR #3 HEAD (`git grep -h -o -E 'process\.env\.[A-Z0-9_]+' HEAD -- apps/web | sort -u`) found exactly: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NODE_ENV`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPER_ADMIN_BOOTSTRAP_TOKEN`. Current dirty working tree additionally references the email variables listed above, but those files are not in PR #3 and were excluded from this deployment verdict.

## 5. Production website availability

Read-only HTTP checks against `https://rotary-club-of-rudramati-kathmandu.vercel.app`:

| Check | Result |
|---|---|
| HTTPS HEAD `/` | `HTTP/2 200`; `server: Vercel`; HSTS `max-age=31536000; includeSubDomains`; `x-content-type-options: nosniff`; `x-frame-options: DENY`; `permissions-policy` present; `x-vercel-cache: HIT`; `x-nextjs-prerender: 1`. |
| HTTP `http://.../` | `308 Permanent Redirect` to HTTPS. |
| Routes `/`, `/about`, `/areas-of-focus`, `/projects`, `/events`, `/news`, `/contact`, `/leadership`, `/membership` | All `200`. |
| Detail routes `/projects/bhotekoshi-flood-relief`, `/news/bhotekoshi-flood-relief`, `/events/bhotekoshi-flood-relief` | All `200`. |
| `/login` | `200`. |
| `/member` | `200`, served with `x-nextjs-prerender: 1`. This is a page shell; it is not proof of authenticated member functionality. |
| `/admin` | `404`. |
| `/admin/members` | `200`, served with `x-nextjs-prerender: 1`. Same caveat as `/member`; deployment-only audit does not assert authorization correctness. |
| `/auth/callback` | `200`; response includes `referrer-policy: no-referrer` and `x-robots-tag: noindex, nofollow`. |
| `/api/admin/bootstrap` GET | `405` (POST-only route behaves as expected for GET). |
| `/robots.txt` | `200`; disallows `/admin`, `/member`, `/api`, `/auth`, and auth pages; **no `Sitemap:` line**. |
| `/sitemap.xml` | `200` but empty `<urlset>` (110 bytes). |
| Static assets `/favicon.ico`, two Phase 2 images | All `200`. |
| Obvious runtime error markers in sampled public/auth page HTML | None found for `/`, `/about`, `/projects`, `/events`, `/news`, `/contact`, `/leadership`, `/membership`, `/login`. |
| Canonical URL | No `<link rel="canonical">` or `og:url` marker found in homepage HTML. |

Important limitation: HTTP 200 and absence of error strings do **not** prove application functionality, authentication correctness, database reads, email flows, or preview/production parity. Browser/runtime QA and backend testing remain required.

## 6. Cloudflare investigation

### Verified evidence

- PR #3 check `Workers Builds: rotary-club-of-rudramati-kathmandu-digital-ecosystem` is a **CheckRun** authored by external app `cloudflare-workers-and-pages`, not a GitHub Actions job in this repository.
- Check status: `FAILURE`, completed `2026-12-17T14:41:18Z`, duration 31s.
- Build ID: `7ac0b2a1-b974-4440-a014-981fc962e1ed`.
- Cloudflare bot PR comment says: “Failed”, “Not deployed”, commit `695c341`, and links to the Cloudflare dashboard build.
- Decoded bot metadata confirms `worker_name: rotary-club-of-rudramati-kathmandu-digital-ecosystem`, `status: Failed`, `deployment_state: Not deployed`. It does not include a root-cause error message.
- GitHub check-run output summary contains only the build ID/link; no failure log text.
- Cloudflare dashboard URL returned an unauthenticated “Loading dashboard” shell; no build log was accessible.

### Repository/deployment evidence

- PR #3 contains `31f9259 chore(web): prepare cloudflare worker preview readiness`, which added `apps/web/open-next.config.ts`, `apps/web/wrangler.jsonc`, Cloudflare-related package changes, and docs.
- PR #3 head `695c341 chore(deploy): migrate web hosting to Vercel` removed `apps/web/open-next.config.ts` and `apps/web/wrangler.jsonc` and migrated docs/config to Vercel.
- `git ls-tree -r --name-only HEAD | rg '(^|/)(wrangler|open-next)'` returned no files.
- `apps/web/package.json` at HEAD has no OpenNext/Cloudflare deploy dependency or script.
- `apps/web/next.config.ts` still contains a comment about a historical workerd/OpenNext cache limit, retained intentionally to avoid changing Vercel runtime behavior; this is not an active Cloudflare dependency.

### Conclusions

| Question | Finding |
|---|---|
| Cloudflare connected to GitHub? | It was connected at the time of the PR check/comment (bot authored check and comment on head commit). Current dashboard connection state not verified. |
| Workers/Pages project exists? | A Cloudflare Worker service with that name existed at least historically (check link and bot metadata). Current existence/config not verified. |
| Production domain uses it? | No evidence. Supplied production hostname resolves to Vercel IPs and serves Vercel headers. |
| Repository files still depend on Wrangler/OpenNext? | No active dependency at PR head; legacy config removed in `695c341`. A historical comment remains in `next.config.ts`. |
| Obsolete PR-check integration? | Likely stale/legacy after Vercel migration, but no verified disposition. Do not disable or disconnect without human approval. |
| Required by GitHub? | No. `main` branch protection returns `404 Branch not protected`; rulesets list is `[]`. |
| Vercel active deployment platform? | Yes for the supplied production URL, based on DNS/headers/docs. |
| Exact Cloudflare failure cause? | **Unverified.** No dashboard/log access. Do not invent a cause. |

## 7. Deployment compatibility

### GitHub → Vercel → Next.js

| Area | Assessment |
|---|---|
| Branch alignment | GitHub PR head matches expected SHA. Intended Vercel production branch is `main`; actual Vercel setting not verified. PR #3 is still Draft and not merged, so production `main` may not include this exact head. |
| Production URL consistency | Supplied URL is served by Vercel over HTTPS. But `NEXT_PUBLIC_SITE_URL` appears unset/invalid in the deployed build, so canonical URL, sitemap entries, and robots sitemap link are missing. |
| Environment variable names | PR head requires five variables (matrix above). Server-only variables are correctly named without `NEXT_PUBLIC_`; public variables use `NEXT_PUBLIC_*`. Presence/values not verified. |
| Server/client secret separation | Code-level separation is correct in PR head (`SUPABASE_SERVICE_ROLE_KEY`, `SUPER_ADMIN_BOOTSTRAP_TOKEN` server-only). Vercel environment scoping not verified. Client bundle secret leakage was not scanned; no values printed. |
| Node compatibility | Repo requires Node 24.x; Vercel setting not verified. GitHub Actions uses `.nvmrc` and CI checks passed on PR head. |
| Build configuration | Next `16.5.1`, pnpm `10.34.9`, `build: next build`, no `vercel.json`. Vercel defaults likely but not verified. |
| Runtime configuration | Next Cache Components, partial prefetching, server actions, route handlers, and proxy/middleware are in use; compatible with Vercel Next.js runtime in principle but preview runtime QA not performed. |
| Static assets | Sampled static assets and Phase 2 images return `200`. |
| Preview vs production | Cannot verify preview deployment URL/config/auth redirect URLs. This is a blocking verification gap for release. |
| Legacy Cloudflare config | Removed from PR head; only historical comment remains. No need to redesign hosting architecture. |

## 8. PR #3 implications

PR #3 live state (verified via `gh pr view 3` / `gh pr checks 3` / check-runs API):

- State: **OPEN**, **DRAFT**.
- Head: `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`.
- Base: `main`.
- Mergeable: `MERGEABLE`; merge state: `UNSTABLE`.
- `workspace`: SUCCESS (`50078483159` job `154392453722`).
- `database`: SUCCESS (`50078483159` job `154392453116`).
- `Workers Builds: rotary-club-of-rudramati-kathmandu-digital-ecosystem`: FAILURE (legacy/external Cloudflare check).
- No reviews, no requested changes, no review decision.
- Branch protection/rulesets: none, so failing check is not GitHub-enforced, but it remains a visible release signal.

Disposition: the Cloudflare failure has **no verified disposition**. Vercel configuration is only partly verified (live site + repo intent + headers), not sufficiently verified for release because authenticated settings, environment variable presence, preview deployment, and deployment history were inaccessible. PR #3 should remain Draft until these deployment-side gaps are closed.

## 9. Security and operational risks

1. **High — Canonical/SEO metadata not active in production deployment.** Empty sitemap and missing canonical/robots sitemap link strongly indicate `NEXT_PUBLIC_SITE_URL` is absent/invalid in the deployed build. This affects Auth redirect correctness assumptions and absolute metadata.
2. **High — Unverified server-only secrets in Vercel.** `SUPABASE_SERVICE_ROLE_KEY` and temporary `SUPER_ADMIN_BOOTSTRAP_TOKEN` must be configured only server-side; presence/scoping/removal lifecycle unknown.
3. **High — Failing external Cloudflare check unresolved.** Likely legacy, but exact cause and integration disposition unverified; it creates release ambiguity and CI noise.
4. **Medium — No branch protection/rulesets.** Merging can occur without required checks/review enforcement.
5. **Medium — Protected route shells are prerendered/cached.** `/member` and `/admin/members` return cached 200 HTML. Deployment audit cannot confirm that no protected data is embedded or that redirects are safe; backend/auth owner must verify.
6. **Medium — Vercel project settings unverified.** Production branch, root directory, framework preset, Node version, install/build commands, and preview configuration were not confirmed via authenticated dashboard/API.
7. **Low — Historical Cloudflare artifacts remain in comments/docs.** `next.config.ts` comment references workerd/OpenNext; harmless but should be understood before removing.

## 10. Missing external access

- Authenticated Vercel dashboard/API/CLI access (token/CLI absent; API 403).
- Vercel deployment list/history, deployment IDs, commit-to-deployment mapping, and build logs.
- Vercel environment variable names/presence/scoping (no values requested or printed).
- Vercel preview URLs and preview/production behavioral parity.
- Cloudflare dashboard build log for `7ac0b2a1-b974-4440-a014-981fc962e1ed` (unauthenticated page only).
- Custom domain/DNS records beyond the supplied `vercel.app` hostname and sampled lookups.
- GitHub App installation metadata (`user/installations` returned 403 for this token).
- Browser-level runtime QA of auth/admin flows on production/preview.

## 11. Recommended remediation sequence

1. **Human Vercel verification:** sign in to project `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`; confirm GitHub repo connection, Production Branch `main`, Root Directory `apps/web`, Framework Preset Next.js, Node 24.x, pnpm install/next build commands, and preview configuration. Do not change settings during this audit task.
2. **Environment variable presence-only check:** confirm required names exist in correct Vercel environments (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, temporary bootstrap token only if needed). Never print values. Set `NEXT_PUBLIC_SITE_URL` to the exact production HTTPS origin (`https://rotary-club-of-rudramati-kathmandu.vercel.app/`) if absent/invalid, then verify sitemap and canonical metadata.
3. **Preview deployment QA:** create/identify a Vercel Preview for PR #3 head and verify public routes, `/auth/complete-session`, cookies, protected routes, and that robots/sitemap/canonical use the preview origin. Backend/auth-specific verification remains CodeBuddy-owned.
4. **Cloudflare disposition:** inspect build `7ac0b2a1...` in Cloudflare dashboard; record actual failure. If the Workers Git integration is obsolete after Vercel migration, obtain explicit human approval before disabling/removing it; do not change it as part of this audit.
5. **GitHub release gate:** add branch protection/ruleset requiring `workspace` and `database` checks and human review before merge; decide explicitly whether the legacy Cloudflare check is non-gating.
6. **Re-run production smoke:** after the above, confirm HTTPS redirect, routes, static assets, canonical URL, sitemap contents, robots sitemap line, and absence of runtime error markers; do not infer functionality from HTTP 200 alone.
7. **Deployment sign-off:** only then mark Vercel configuration verified and allow PR #3 merge/release decision.

**Stop condition:** This audit ends here. No PR-1 extraction, deployment action, integration change, database change, or email action was performed.

## Verdict rationale

`READY AFTER SPECIFIC REMEDIATIONS`: Vercel is demonstrably active and the production site is reachable with correct baseline security headers/assets, but authenticated Vercel settings were not verifiable, environment variable presence is unconfirmed (with strong runtime evidence that `NEXT_PUBLIC_SITE_URL` is missing/invalid in the deployed build), and the external Cloudflare check lacks a verified disposition. These are specific, bounded remediations rather than evidence of a fundamental architecture failure.
