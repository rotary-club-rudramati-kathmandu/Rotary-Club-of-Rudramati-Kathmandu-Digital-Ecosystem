# Deployment and Operations

**Status:** Cloudflare Workers with OpenNext is the selected deployment architecture. The initial public address will use a `workers.dev` subdomain, with a custom domain planned later. Deployment configuration, production credentials, and preview verification remain pending.

See the [deployment readiness runbook](../../../docs/deployment-readiness.md)
for the current status matrix, environment variables, hosted Supabase setup,
migration order, verification checklist, and rollback guidance.

## Hosting architecture

The current web app is **not a static export**. It uses server actions,
HttpOnly cookies, route handlers, request-time redirects, Cache Components, and
Partial Prefetching. A static Cloudflare Pages export would not support the
member area.

Cloudflare Workers with the OpenNext adapter is the selected deployment
architecture. Configuration and deployment still need to be completed.

Before production release, deploy a preview and verify sign-in, sign-out,
invitation callback, password recovery, cookies, server actions, and protected
routes. Do not consider compatibility confirmed until these tests pass.

The initial deployment will use a `workers.dev` address. A custom domain can
be configured after the initial deployment is verified.

## Backend

- Supabase is the backend platform for the web and mobile apps.
- Continue using the existing hosted Supabase project; do not create a replacement project.
- The checked-in `supabase/config.jsonc` describes local services. It is not a
  hosted project configuration. Apply equivalent Auth, SMTP, template, and URL
  settings to the hosted project separately.
- Compare the hosted migration history with repository migrations. Obtain explicit approval and apply only missing migrations through the approved process; never reset the production database.

## Operational requirements

Before production launch, document and verify:

- local development and existing hosted Supabase environment separation,
- secret management and rotation,
- database backup schedule and an independent backup destination,
- restore testing and the recovery procedure,
- usage and quota monitoring,
- deployment and rollback procedure,
- incident ownership and account-access recovery.

Do not place production credentials in the repository or in client-side
environment variables.
