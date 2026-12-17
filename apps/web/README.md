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

## Local production preview

```sh
pnpm --filter web build
pnpm --filter web start
```

For local development, use `pnpm dev:web` from the repo root (or `pnpm --filter web dev`). Use a local `.env.local` based on `.env.example`.

## Hosting

This app is not a static export. It uses server actions, HttpOnly cookies, route handlers, request-time redirects, and middleware/proxy. The selected hosting platform is **Vercel**.

Deploy the `apps/web` app from the existing monorepo with Vercel Root Directory set to `apps/web`, Next.js preset, pnpm, and Node 24.x compatibility. Vercel handles Preview and Production deployments through GitHub integration.

Before production release, verify authentication, cookies, server actions, protected routes, invitation/recovery callbacks, and `/auth/complete-session` on a Vercel Preview deployment. Continue using the existing hosted Supabase project. Inspect its migration history and obtain explicit approval before applying only missing migrations. Configure production SMTP in the existing Supabase project under Auth SMTP settings.

See the [Vercel deployment runbook](../../docs/deployment/vercel-deployment.md), [deployment readiness runbook](../../docs/deployment-readiness.md), and [deployment plan](../../rotary-monorepo-v1-docs/docs/08-deployment-and-operations/README.md).
