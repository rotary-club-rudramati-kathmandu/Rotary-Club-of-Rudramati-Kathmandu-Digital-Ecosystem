# Vercel Deployment Runbook

**Status:** Vercel is the selected hosting platform for the Next.js web application (`apps/web`). This document defines the intended deployment architecture and the manual steps required before production use. No Vercel project, DNS, Supabase setting, or production deployment is modified by this repository change.

Related documents:

- [Deployment readiness runbook](../deployment-readiness.md)
- [Phase 3 authentication and membership](../phase-3-auth-membership.md)
- [Deployment and operations direction](../../rotary-monorepo-v1-docs/docs/08-deployment-and-operations/README.md)
- [ADR-0002: Vercel hosting](../../rotary-monorepo-v1-docs/docs/decisions/ADR-0002-vercel-hosting.md)

## 1. Hosting architecture

- **Web app:** Next.js 16 (App Router) in `apps/web`. The app is not a static export; it uses server-rendered routes, route handlers, server actions, middleware/proxy, and HttpOnly cookie-based Supabase sessions.
- **Hosting:** Vercel (primary application hosting and deployment target).
- **Repository:** existing GitHub organization repository (monorepo).
- **Backend:** existing Supabase project (unchanged).
- **Database/Auth/Storage:** Supabase PostgreSQL, Supabase Auth, Supabase Storage.
- **Server-side functionality:** Next.js server features on Vercel. Supabase Edge Functions remain available where appropriate, but none are required by this migration.
- **Mobile app:** `apps/mobile` (React Native + Expo) is separate and not deployed by the Vercel web project.

## 2. Monorepo configuration

Repository facts (verified from source):

- Package manager: `pnpm` (`packageManager: pnpm@10.34.9`).
- Node version: `24` (`.nvmrc`) / `^24.3.0` (`package.json` engines). Keep Vercel's Node.js version aligned with this supported range.
- Workspace config: `pnpm-workspace.yaml` (`apps/*`, `packages/*`).
- Next.js app location: `apps/web`.

Recommended Vercel project settings (verify in Vercel dashboard before first deploy):

| Setting | Value | Notes |
| --- | --- | --- |
| Root Directory | `apps/web` | Required for this monorepo layout. |
| Framework Preset | Next.js | Auto-detected when root is correct. |
| Package Manager | pnpm | Repo declares pnpm 10.34.9. |
| Install Command | Vercel default (preferred) | Verify workspace install succeeds from `apps/web` root. If Vercel needs an explicit command, use `pnpm install --frozen-lockfile` and validate from the selected root. |
| Build Command | Vercel default `next build` (preferred) | After Root Directory is set to `apps/web`, default Next.js build is the expected path. Do not add a custom command unless preview build logs prove it is necessary. |
| Output Directory | Next.js default (`.next`) | Do not override. |
| Node.js version | 24.x compatible with repo | Align with `.nvmrc`/`engines`. |

## 3. Vercel project setup (manual)

1. In Vercel, create/import a project from the existing GitHub repository (human action; not performed by this change).
2. Set **Root Directory** to `apps/web`.
3. Confirm Framework Preset is Next.js and package manager is pnpm.
4. Configure environment variables for Preview and Production (names below). Do not paste secrets into source control or logs.
5. Confirm the Production Branch matches the repository's intended production branch (current repository default is `main`; verify in GitHub/Vercel before release).
6. Trigger a Preview deployment from a PR/branch and validate the checklist in this document before any production release.

## 4. GitHub integration

Intended workflow:

1. Developer pushes a feature branch.
2. A GitHub pull request is opened.
3. Vercel creates a Preview deployment for the PR/branch.
4. Developer tests the Preview deployment.
5. Changes are merged into the configured production branch.
6. Vercel deploys Production.

CI in GitHub Actions remains responsible for repository quality checks (lint/typecheck/tests/build validation as configured). Vercel is responsible for Preview/Production deployments. Do not add a second GitHub Actions deployment workflow that conflicts with Vercel Git integration.

## 5. Environment variable matrix

Set variables in Vercel Project Settings for the appropriate environments. Never commit values.

| Variable | Exposure | Environments | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (`NEXT_PUBLIC_*`) | Development/Preview/Production as appropriate | Supabase project URL used by browser/server Supabase clients. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (`NEXT_PUBLIC_*`) | Development/Preview/Production as appropriate | Supabase publishable/anon key; RLS remains enforced. |
| `NEXT_PUBLIC_SITE_URL` | Public (`NEXT_PUBLIC_*`) | Preview/Production (and local as needed) | Canonical site origin used for Auth redirects, metadata, sitemap, robots, and origin checks. Must be a public HTTPS origin in deployed production runtime. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Preview/Production as needed; local dev only in `.env.local` | Privileged Supabase admin operations (invitation delivery/admin lookup/bootstrap). Never expose to browser/client bundles. |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | **Server-only, temporary** | Production (or controlled environment) only during bootstrap | One-time bootstrap bearer token for initial Super Admin creation. Remove after successful bootstrap. |
| `EMAIL_DELIVERY_ENABLED` | Server-only | Preview/Production; keep `false` until approved | Explicit opt-in for real Resend delivery and Supabase Auth invitation emails. Leave unset/false locally and in Preview. |
| `RESEND_API_KEY` | **Server-only** | Production only after approval | Resend API key for application notifications. Never expose to the browser. |
| `EMAIL_FROM_ADDRESS` | Server-only | Production only after approval | Verified sender address for application email. |
| `EMAIL_REPLY_TO_ADDRESS` | Server-only | Production only after approval | Reply-to address for application email. |
| `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` | **Server-only** | Production only after approval | Comma-separated administrator addresses for invitation delivery failure alerts. Empty or delivery-disabled means no alerts. |
| `EMAIL_PREVIEWS_ENABLED` | Server-only | Local/controlled preview only | Enables `/admin/email-previews`. Keep `false` in production unless explicitly approved. |

Security rules:

- `NEXT_PUBLIC_*` values are exposed to the browser by design; only put non-secret/public values there.
- `SUPABASE_SERVICE_ROLE_KEY` and `SUPER_ADMIN_BOOTSTRAP_TOKEN` must never be prefixed with `NEXT_PUBLIC_`, never used in client components, and never logged.
- `NEXT_PUBLIC_SITE_URL` must match the deployed origin used for Auth redirects. Preview and Production origins differ; configure values per environment.

## 6. Supabase integration (Vercel)

No Supabase project settings are changed by this migration. The following are required manual checks/configuration in the existing Supabase project:

- Keep the existing Supabase project (do not create a replacement).
- Confirm Auth redirect URLs / Site URL include the exact deployed origins used by Vercel:
  - Production: `https://<production-domain>/auth/callback` (and site URL as appropriate).
  - Preview: Vercel preview URLs are dynamic; use an explicit, safe preview strategy (e.g. add only required preview URLs during testing, or a controlled wildcard policy only if approved by project security/ops). Do not use overly broad wildcards without review.
- Ensure `NEXT_PUBLIC_SITE_URL` is set to the exact origin for the environment being tested so invitation/recovery links and origin checks are correct.
- Confirm email templates and SMTP settings remain configured in the hosted Supabase project (see Phase 3/deployment readiness docs).
- Verify cookie/session handling, server actions, route handlers, proxy/middleware behavior, and `/auth/complete-session` on Vercel Preview.
- Verify membership administration and bootstrap endpoint behavior only in a controlled environment.

Pending manual Supabase dashboard operations (names/actions only):

- Verify Site URL / Redirect URLs for Vercel Production and Preview.
- Verify SMTP/Auth email templates remain correct for deployed origins.
- Verify anon key/service-role key values match the existing Supabase project.

## 7. Domain configuration

- Initial production validation can use the default Vercel-assigned domain.
- Custom domain setup is a manual Vercel/DNS operation and is not performed here.
- After a custom domain is configured, update Vercel `NEXT_PUBLIC_SITE_URL` (Production) and Supabase Auth Site URL/Redirect URLs to the exact custom-domain callback URLs.
- Existing Cloudflare DNS may remain in use for DNS management if the project chooses; Cloudflare is not the application hosting/deployment target.

## 8. Build and deployment troubleshooting

Checks before debugging Vercel:

- Root Directory is `apps/web`.
- Node version matches repo (`24.x`).
- pnpm is used (lockfile present).
- Required env vars are set for the target Vercel environment.
- `NEXT_PUBLIC_SITE_URL` is HTTPS and matches the deployed origin.
- Supabase redirect URLs include the exact callback URL.

Common issues:

- **Auth callback fails on preview:** missing preview redirect URL in Supabase or wrong `NEXT_PUBLIC_SITE_URL`.
- **Server-side auth/admin errors:** missing `SUPABASE_SERVICE_ROLE_KEY` in Vercel server environment (server-only).
- **Metadata/sitemap/robots show wrong origin:** `NEXT_PUBLIC_SITE_URL` not set or incorrect for environment.
- **Build fails in monorepo:** verify Root Directory and install/build command defaults; avoid custom commands unless required.

## 9. Rollback procedure

- **Application rollback (Vercel):** use Vercel deployment rollback/promote previous deployment (manual dashboard action) after verifying the previous deployment is healthy.
- **Code rollback:** revert the offending PR on GitHub; Vercel will redeploy from the production branch.
- **Database:** do not roll back by resetting production. Use forward-fix migrations reviewed and approved separately.
- **Auth/bootstrap:** do not re-run bootstrap or expose bootstrap token after initial use.

## 10. Production readiness checklist

- [ ] Vercel project created from existing GitHub repo (manual).
- [ ] Root Directory set to `apps/web`.
- [ ] Node/pnpm settings verified.
- [ ] Preview and Production env vars configured (names as above).
- [ ] `NEXT_PUBLIC_SITE_URL` is public HTTPS and correct per environment.
- [ ] Supabase Auth redirect URLs/Site URL configured for deployed origins.
- [ ] Preview deployment tested: sign-in, sign-out, invitation callback, password recovery, `/auth/complete-session`, cookies, server actions, protected routes.
- [ ] Admin membership flows tested on Preview with controlled test accounts.
- [ ] Production deployment verified.
- [ ] `SUPER_ADMIN_BOOTSTRAP_TOKEN` removed after successful bootstrap.

## 11. Manual steps requiring human action

- Create/configure Vercel project and GitHub integration.
- Set Vercel environment variables/secrets.
- Confirm production branch in Vercel.
- Configure/verify Supabase Auth URLs for Vercel domains.
- Configure custom domain/DNS (optional, later).
- Run Preview/Production smoke tests.
- Perform and then remove Super Admin bootstrap secret.
