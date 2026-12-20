# Deployment Readiness Runbook

**Status:** Code-level readiness is good; production launch is blocked on
operator decisions and credentials. This document records what is complete,
what must be configured, what must be verified manually, and what remains out
of scope.

Related documents:

- [Vercel deployment runbook](deployment/vercel-deployment.md)
- [Phase 3 authentication and membership](phase-3-auth-membership.md)
- [Deployment and operations direction](../rotary-monorepo-v1-docs/docs/08-deployment-and-operations/README.md)
- [Security and permissions](../rotary-monorepo-v1-docs/docs/06-security-and-permissions/README.md)

## Readiness matrix

| Area | Status | Notes |
| --- | --- | --- |
| Public website routes and content | Complete | Home, about, leadership, areas of focus, projects, events, news, membership, and contact pages build successfully. |
| SEO metadata | Complete | Page metadata, Open Graph/Twitter metadata, `robots.txt`, and `sitemap.xml` are implemented. Absolute metadata requires `NEXT_PUBLIC_SITE_URL`. |
| Baseline security headers | Complete | `nosniff`, frame denial, permissions policy, and production HSTS. `/auth/*` also sends `Referrer-Policy: no-referrer` and `X-Robots-Tag`. |
| Strict Content-Security-Policy | Requires configuration | Not enabled; needs a nonce-based rollout verified against the Next.js runtime. |
| Invite-only authentication | Complete | Supabase Auth, hashed invitation tokens, email-bound acceptance, and HttpOnly server-managed sessions. |
| Membership authorization | Complete | RLS plus security-definer functions; service-role helpers are revoked from clients. |
| Database regression tests | Complete | Four pgTAP suites cover membership, invitation lifecycle, reissue cooldown, and Super Admin authorization. |
| Local database test repeatability | Complete | The membership suite clears pre-existing membership state inside its transaction. |
| Hosting target | Configuration and verification pending | Vercel is the selected hosting platform for `apps/web` (Next.js, monorepo Root Directory `apps/web`). Initial production can use the default Vercel domain; custom domain configuration comes later. Preview compatibility and the complete authentication flow must still be verified. |
| Hosted Supabase project | Requires configuration | Apply migrations, Auth settings, redirect URLs, SMTP, and templates to the hosted project. |
| Production email (SMTP) | Requires configuration | Supabase's default email service is not a production mail service. |
| Production secrets | Requires configuration | Set public Supabase values and server-only service-role key; use a secret manager. |
| Initial Super Admin bootstrap | Requires manual verification | Requires a verified Auth account and the one-time bootstrap secret. Remove the secret after success. |
| Backup and restore | Requires configuration | Configure schedule, independent destination, and a tested restore procedure. |
| Monitoring and quotas | Requires configuration | Define ownership and alerts for Supabase, email, and Vercel usage/logs. |
| Rollback procedure | Requires configuration | Document application rollback and database migration rollback/forward-fix policy. |
| Browser end-to-end tests | Requires manual verification | Automated tests cover units and the database; run the real invitation and recovery flows on a Vercel Preview deployment. |
| Public enquiry backend | Not applicable | The public site intentionally uses `mailto:` and sends no form data. |
| Mobile member features | Not applicable | The Expo app is still a starter and is outside this deployment scope. |
| Payments or public self-signup | Not applicable | Explicitly out of scope for Phase 3. |

## Hosting decision

The current Next.js configuration uses Cache Components, Partial Prefetching,
server actions, HttpOnly cookies, route handlers, and a proxy/middleware layer.
It cannot be exported as a static site with working member authentication.

## Selected deployment architecture

Vercel is the selected hosting platform for the Next.js web application
(`apps/web`). The repository is a pnpm monorepo and the app is deployed as a
standard Next.js application (not a static export).

The application uses Cache Components, Partial Prefetching, server actions,
HttpOnly cookies, route handlers, and proxy/middleware. These features are
compatible with Vercel's Next.js runtime, but Preview compatibility must still
be verified before production release.

### Vercel project configuration (manual)

- Root Directory: `apps/web`
- Framework Preset: Next.js
- Package Manager: pnpm
- Install Command: Vercel default preferred (verify; use `pnpm install --frozen-lockfile` only if explicitly needed)
- Build Command: Vercel default `next build` preferred (verify; do not add custom command unless required)
- Output Directory: Next.js default (`.next`)
- Node.js version: align with repo (`.nvmrc` / `package.json` engines, Node 24.x)
- Production branch: confirm configured branch in Vercel/GitHub (current repo default is `main`)

### Vercel runtime configuration notes

`apps/web/next.config.ts` keeps `cacheComponents` and
`experimental.partialPrefetching` enabled (the existing project configuration).
It also keeps `experimental.disableResumeDataCacheCompression` unchanged for
now because it was previously added during an earlier Cloudflare/OpenNext evaluation to avoid a workerd resume-data limit; Cloudflare is not the deployment target. Removing it is a behavior change and must be verified
separately before changing.

Do not enable additional caching/revalidation features as part of this hosting
migration.

### Local development versus deployed environments

- Local development uses `.env.local` and the local Next.js dev server.
- Vercel Preview/Production environment variables are configured in Vercel
  Project Settings (manual).
- A local production build may use a loopback `NEXT_PUBLIC_SITE_URL` when
  `NEXT_PHASE=phase-production-build`; deployed production runtimes must use a
  public HTTPS `NEXT_PUBLIC_SITE_URL`.
- Do not store production secrets in `.env` files, source control, or CI logs.

## Environment variables

Set these in the Vercel project environment (Preview/Production as appropriate), not in source control.

| Variable | Exposure | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Hosted Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Publishable/anon key used with RLS. |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Canonical HTTPS origin. Used for Auth redirects, metadata, sitemap, and origin checks. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Admin user lookup, invitation email delivery, and bootstrap. Never expose it to the browser. |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | Server only | Temporary | One-time bearer secret for the initial Super Admin bootstrap. Remove after success. |
| `EMAIL_DELIVERY_ENABLED` | Server only | No (default `false`) | Explicit opt-in for real email delivery and Auth invitation emails. Keep false until approved. |
| `RESEND_API_KEY` | Server only | Only when delivery is approved | Resend API key for application notifications. |
| `EMAIL_FROM_ADDRESS` | Server only | Only when delivery is approved | Verified sender address. |
| `EMAIL_REPLY_TO_ADDRESS` | Server only | Only when delivery is approved | Reply-to address. |
| `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` | Server only | Only when delivery is approved | Administrator alert recipients; empty disables alerts. |
| `EMAIL_PREVIEWS_ENABLED` | Server only | No in production | Enables admin email preview routes when `true`. |

`NEXT_PUBLIC_SITE_URL` is read at build time for metadata and at runtime for
Auth redirects and origin checks. Set it in both build and runtime
environments and keep it identical to the hosted Auth `site_url` and allowed
redirect URLs.

Generate the bootstrap secret with a cryptographically secure source, for
example:

```sh
openssl rand -hex 32
```

Do not print the secret into logs, CI output, or chat.

## Hosted Supabase setup

1. Continue using the existing hosted Supabase project. Do not create or select a replacement project.
2. Inspect the hosted migration history and compare it with the repository directory `supabase/migrations/`. Identify any missing migrations.
3. Review the missing migrations and obtain explicit approval before applying only those missing migrations in filename order. Never blindly apply every repository migration or reset the production database. Do not edit the production schema by hand.
4. Apply equivalent Auth settings in the hosted project:
   - email sign-up disabled,
   - anonymous sign-in disabled,
   - email confirmation enabled,
   - minimum password length 12,
   - the same rate limits you intend to operate,
   - `site_url` set to the production origin,
   - `additional_redirect_urls` containing only the exact production callback
     URL(s), for example `https://<production-host>/auth/callback`.
5. Configure production SMTP in the existing Supabase project under Auth SMTP settings. Review the invite, magic-link, and recovery templates. The checked-in templates under `supabase/templates/` are the
   expected content; the hosted project must use equivalent templates.
6. Confirm the hosted database does not contain test fixtures or a previously
   bootstrapped administrator from another environment.
7. Confirm RLS is enabled on `member_profiles`, `membership_invitations`,
   `membership_decisions`, `membership_audit_events`, and `platform_bootstrap`.
8. Confirm the `private` schema is not exposed through the API and that
   service-role-only functions are not executable by `anon` or `authenticated`.

The local `supabase/config.jsonc` is not a hosted configuration file. Do not
assume a local change updated the hosted project.

## Deployment sequence

1. Configure the Production environment variables in Vercel (and Preview as needed).
2. Deploy the reviewed commit via Vercel (Preview first, then Production from the configured production branch). Configure a custom domain later, after the initial deployment is verified.
3. Confirm the public site loads over HTTPS and sends the expected security
   headers.
4. Confirm `https://<origin>/robots.txt` and `https://<origin>/sitemap.xml`
   contain the production origin.
5. Create or verify the initial administrator's Auth account through a trusted
   Supabase administrative interface and verify the email out of band.
6. Perform the one-time bootstrap:

   ```sh
   curl --fail-with-body \
     -X POST "https://<origin>/api/admin/bootstrap" \
     -H "Authorization: Bearer <bootstrap-token>" \
     -H "Content-Type: application/json" \
     --data '{"userId":"<verified-user-id>","email":"<verified-email>"}'
   ```

   Never run this from browser JavaScript. The database singleton rejects a
   second bootstrap.
7. Sign in as the Super Admin and confirm `/admin/members` loads.
8. Remove `SUPER_ADMIN_BOOTSTRAP_TOKEN` from the Vercel environment
   and redeploy.
9. Complete the manual verification checklist below.

## Manual verification checklist

Run these against a non-production project first, then once against production
with a controlled test account.

### Public site

- [ ] Home, about, leadership, areas of focus, projects, events, news,
      membership, and contact pages load.
- [ ] Project, news, and event detail routes load for every published slug.
- [ ] `robots.txt` disallows `/admin/`, `/member/`, `/api/`, `/auth/`, and the
      authentication pages.
- [ ] `sitemap.xml` uses the production origin and excludes private routes.
- [ ] External links are safe (`rel="noreferrer"` where a new tab opens).
- [ ] `mailto:` links use the published club address.

### Authentication and invitations

- [ ] Public self-registration is unavailable.
- [ ] An administrator can send an invitation to a new email address.
- [ ] A reissued invitation invalidates the previous link.
- [ ] The five-minute reissue cooldown works; a failed delivery can be retried
      immediately.
- [ ] An invitation opened in a signed-in browser cannot swap to the wrong
      account unless the invited email matches.
- [ ] Acceptance requires a verified email and a 12-character password.
- [ ] The invited user lands in `pending`, not the member area.
- [ ] Password recovery works for an existing account and does not create a
      membership.

### Membership administration

- [ ] An administrator can approve and reject a pending membership.
- [ ] An administrator cannot approve their own account.
- [ ] A revoked member loses access and their approval metadata is cleared.
- [ ] Only the Super Admin can grant or revoke administrator roles.
- [ ] Only the current Super Admin can transfer the Super Admin role.
- [ ] A non-admin cannot call administrative RPCs directly.
- [ ] An anonymous visitor cannot read profiles, invitations, decisions, or
      audit events.

### Operations

- [ ] A database backup exists and a restore has been tested.
- [ ] Vercel/runtime logs do not contain tokens, cookies, service-role
      keys, or email addresses from auth callback failures.
- [ ] Monitoring alerts cover Supabase usage, email failures, and Vercel
      function/runtime errors.
- [ ] The rollback path is documented and has been exercised in a preview.

## Rollback and recovery

- **Application rollback:** redeploy the previous known-good build and confirm
  the public site and sign-in still work.
- **Database changes:** prefer forward fixes through a reviewed migration.
  Do not edit production tables by hand. If a migration must be reverted,
  prepare and test a separate reversal migration.
- **Super Admin unavailable:** use a separately reviewed operational procedure
  with trusted database administration. Do not disable the one-time bootstrap
  guard or re-enable the bootstrap token.
- **Email delivery failure:** the invitation remains available to reissue; the
  cooldown does not block a retry after a failed delivery.
- **Corrupt or stale session cookie:** the app treats it as signed out and
  redirects to `/login` instead of returning a server error.

## Commands run for this audit

The following commands were run locally and are expected to be repeated in CI
and on a preview deployment:

```sh
pnpm lint
pnpm typecheck
pnpm --filter web test
pnpm --filter web build
supabase test db
```

The database suite needs a running local Supabase stack. CI runs it as a
separate job with a fresh database.
