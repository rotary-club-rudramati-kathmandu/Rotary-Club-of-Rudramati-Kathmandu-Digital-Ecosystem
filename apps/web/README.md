# Rotary web app

The Next.js app serves the public club website and the invite-only member and
membership-administration area. Routes live in `app/`.

Follow the [root setup](../../README.md#start-here), then run `pnpm dev:web`
from the repo root and open [localhost:3000](http://localhost:3000).

## Environment

The public site builds without backend configuration. The member area and
invitation flow need the local or hosted Supabase values:

```sh
cp apps/web/.env.example apps/web/.env.local
```

Fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` from `supabase status` (local) or the hosted
project. Keep the service-role key server-only. Set `NEXT_PUBLIC_SITE_URL` to
the canonical site origin and keep it aligned with the Supabase Auth URL
configuration. `SUPER_ADMIN_BOOTSTRAP_TOKEN` is temporary and must be removed
after bootstrap.

## Checks

```sh
pnpm --filter web lint
pnpm --filter web typecheck  # generates Next.js route types first
pnpm --filter web test
pnpm --filter web build
```

The public site serves `robots.txt` and `sitemap.xml` when
`NEXT_PUBLIC_SITE_URL` is a valid absolute origin. Production deployments
require a public HTTPS origin; local builds and previews may use a loopback
origin.

## Cloudflare Workers preview

```sh
pnpm --filter web preview
```

The preview builds with the OpenNext adapter and runs in Wrangler. Put
`NEXTJS_ENV=development` in `apps/web/.dev.vars` (git-ignored) so a local
preview may use a loopback `NEXT_PUBLIC_SITE_URL`. Never set `NEXTJS_ENV` in a
deployed Worker; production requires a public HTTPS `NEXT_PUBLIC_SITE_URL` and
rejects loopback or non-HTTPS origins.

The OpenNext config uses the read-only static-assets incremental cache, which
is enough for the prerendered public site and per-request member routes. Add the
R2 incremental cache and a tag cache before enabling ISR or on-demand
revalidation. See the [deployment readiness runbook](../../docs/deployment-readiness.md).

## Hosting

This app is not a static export. It uses server actions, HttpOnly cookies, route handlers, and request-time redirects. The selected deployment architecture is Cloudflare Workers with the OpenNext adapter. The initial deployment will use a workers.dev address; a custom domain can be configured later.

Complete the OpenNext configuration and verify authentication, cookies, server actions, and protected routes in a preview deployment before production. Continue using the existing hosted Supabase project. Inspect its migration history and obtain explicit approval before applying only missing migrations. Configure production SMTP in the existing Supabase project under Auth SMTP settings.

See the [deployment readiness runbook](../../docs/deployment-readiness.md) and the [deployment plan](../../rotary-monorepo-v1-docs/docs/08-deployment-and-operations/README.md).
