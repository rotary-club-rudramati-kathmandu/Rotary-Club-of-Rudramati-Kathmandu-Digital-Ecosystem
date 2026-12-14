# Deployment Readiness Runbook

**Status:** Code-level readiness is good; production launch is blocked on
operator decisions and credentials. This document records what is complete,
what must be configured, what must be verified manually, and what remains out
of scope.

Related documents:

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
| Hosting target | Configuration and verification pending | Cloudflare Workers with OpenNext is the selected deployment architecture. Initial deployment will use a workers.dev address; custom domain configuration comes later. Preview compatibility and the complete authentication flow must still be verified. |
| Hosted Supabase project | Requires configuration | Apply migrations, Auth settings, redirect URLs, SMTP, and templates to the hosted project. |
| Production email (SMTP) | Requires configuration | Supabase's default email service is not a production mail service. |
| Production secrets | Requires configuration | Set public Supabase values and server-only service-role key; use a secret manager. |
| Initial Super Admin bootstrap | Requires manual verification | Requires a verified Auth account and the one-time bootstrap secret. Remove the secret after success. |
| Backup and restore | Requires configuration | Configure schedule, independent destination, and a tested restore procedure. |
| Monitoring and quotas | Requires configuration | Define ownership and alerts for Supabase, email, and Cloudflare Workers usage. |
| Rollback procedure | Requires configuration | Document application rollback and database migration rollback/forward-fix policy. |
| Browser end-to-end tests | Requires manual verification | Automated tests cover units and the database; run the real invitation and recovery flows on the Cloudflare Workers preview deployment. |
| Public enquiry backend | Not applicable | The public site intentionally uses `mailto:` and sends no form data. |
| Mobile member features | Not applicable | The Expo app is still a starter and is outside this deployment scope. |
| Payments or public self-signup | Not applicable | Explicitly out of scope for Phase 3. |

## Hosting decision

The current Next.js configuration uses Cache Components, Partial Prefetching,
server actions, HttpOnly cookies, route handlers, and a proxy/middleware layer.
It cannot be exported as a static site with working member authentication.

## Selected deployment architecture

Cloudflare Workers with the OpenNext adapter is the selected hosting
architecture. The initial public address will use a Cloudflare `workers.dev`
subdomain; a custom domain can be configured later.

The application is not a static export. It uses Cache Components, Partial
Prefetching, server actions, HttpOnly cookies, route handlers, and a
proxy/middleware layer. OpenNext configuration and deployment remain to be
completed and verified.

Before production release, deploy a preview and verify sign-in, sign-out,
invitation callback, password recovery, `/auth/complete-session`, cookies,
server actions, and protected routes. Do not treat compatibility as confirmed
until these tests pass.

Do not switch to a static-only deployment; that would require redesigning the
member area.

### Cloudflare Workers runtime configuration

`apps/web/open-next.config.ts` uses the read-only Workers Static Assets
incremental cache. Cache Components needs an incremental cache on workerd; with
none configured, every route forces a runtime render that does not complete.
The static-assets cache serves the routes prerendered at build time.

That cache cannot persist ISR output, `"use cache"` entries, or tag-based
revalidation. The public routes are prerendered and the member and
administration routes render per request through `connection()`, so the
read-only cache is sufficient for the initial release. Before enabling ISR or
depending on `revalidatePath`/`revalidateTag` invalidation in production,
configure the R2 incremental cache and a tag cache (D1 or Durable Objects) as
described in the OpenNext Cloudflare caching documentation. Treat that as a
required follow-up, not an optional optimization.

`apps/web/next.config.ts` sets `experimental.disableResumeDataCacheCompression`.
Next.js otherwise inflates the resume data cache with a `maxOutputLength` of
five times the postponed-state size (500 MB by default). workerd rejects any
value above 128 MiB, so partially prerendered pages fall back to a runtime
render that does not settle. Keep this flag while the app targets Cloudflare
Workers.

### Local preview versus production

A Wrangler local preview reads `apps/web/.dev.vars`, which sets
`NEXTJS_ENV=development` and is git-ignored. The app uses that value to allow a
loopback `NEXT_PUBLIC_SITE_URL` during local preview. Do not set `NEXTJS_ENV`
in a deployed Worker: without it, a production runtime requires
`NEXT_PUBLIC_SITE_URL` to be a public HTTPS origin and rejects loopback or
non-HTTPS values.

## Environment variables

Set these in the Cloudflare Workers environment, not in source control.

| Variable | Exposure | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Hosted Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Publishable/anon key used with RLS. |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Canonical HTTPS origin. Used for Auth redirects, metadata, sitemap, and origin checks. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Admin user lookup, invitation email delivery, and bootstrap. Never expose it to the browser. |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | Server only | Temporary | One-time bearer secret for the initial Super Admin bootstrap. Remove after success. |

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

1. Configure the production environment variables in Cloudflare Workers.
2. Deploy the web app from the reviewed commit using the OpenNext Cloudflare adapter and the initial workers.dev address. Configure a custom domain later, after the initial deployment is verified.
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
8. Remove `SUPER_ADMIN_BOOTSTRAP_TOKEN` from the Cloudflare Workers environment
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
- [ ] Cloudflare Workers logs do not contain tokens, cookies, service-role
      keys, or email addresses from auth callback failures.
- [ ] Monitoring alerts cover Supabase usage, email failures, and Cloudflare
      Workers errors.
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
