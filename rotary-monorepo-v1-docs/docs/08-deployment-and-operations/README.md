# Deployment and Operations

**Status:** Vercel is the selected hosting platform for the Next.js web app (`apps/web`). Vercel project setup, production credentials, Supabase Auth URL configuration for deployed origins, and preview/production verification remain pending.

See the [Vercel deployment runbook](../../../docs/deployment/vercel-deployment.md)
and [deployment readiness runbook](../../../docs/deployment-readiness.md)
for the current status matrix, environment variables, hosted Supabase setup,
migration order, verification checklist, and rollback guidance.

## Hosting architecture

The current web app is **not a static export**. It uses server actions,
HttpOnly cookies, route handlers, request-time redirects, Cache Components, and
Partial Prefetching.

Vercel is the selected deployment platform. The monorepo app should be
configured in Vercel with Root Directory `apps/web`, Next.js preset, pnpm, and
Node 24.x compatibility. Vercel GitHub integration handles Preview and
Production deployments; GitHub Actions remains for quality checks.

Before production release, deploy a Vercel Preview and verify sign-in,
sign-out, invitation callback, password recovery, cookies, server actions, and
protected routes. Do not consider compatibility confirmed until these tests
pass.

Initial production validation may use the default Vercel domain. A custom
domain can be configured later (manual DNS/Vercel/Supabase Auth URL updates).

## Backend

- Supabase is the backend platform for the web and mobile apps.
- Continue using the existing hosted Supabase project; do not create a replacement project.
- The checked-in `supabase/config.jsonc` describes local services. It is not a
  hosted project configuration. Apply equivalent Auth, SMTP, template, and URL
  settings to the hosted project separately.
- Compare the hosted migration history with repository migrations. Obtain explicit approval and apply only missing migrations through the approved process; never reset the production database.

## Operational requirements

Before production launch, document and verify:

- local development, Vercel Preview, and Vercel Production environment separation,
- Vercel environment variable/secret management and rotation,
- Supabase Auth redirect URLs/Site URL configuration for deployed origins,
- database backup schedule and an independent backup destination,
- restore testing and the recovery procedure,
- usage and quota monitoring (Supabase/Vercel),
- deployment and rollback procedure (Vercel rollback + Git revert),
- incident ownership and account-access recovery.

Do not place production credentials in the repository or in client-side
environment variables.
