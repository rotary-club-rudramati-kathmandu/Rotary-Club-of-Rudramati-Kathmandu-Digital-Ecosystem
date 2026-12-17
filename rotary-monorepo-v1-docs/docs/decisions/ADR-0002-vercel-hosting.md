# ADR-0002: Vercel as primary web hosting platform

- **Status:** Accepted
- **Date:** 2026-12-16
- **Decision owners:** Project owner / technical lead

## Context

The web application (`apps/web`) is a Next.js 16 App Router application that uses server-rendered routes, route handlers, server actions, middleware/proxy, and HttpOnly cookie-based Supabase authentication. It is not a static export.

The project previously evaluated Cloudflare Pages/Workers (including an OpenNext-based adapter path) as a hosting option. The team needs a straightforward, low-friction deployment workflow for a Next.js application, including Preview deployments for pull requests and a simple production promotion path.

Supabase remains the backend platform (Auth, PostgreSQL, Storage, Edge Functions where appropriate). The monorepo, mobile app, shared packages, and Phase 3 membership/authentication implementation remain unchanged by this decision.

## Decision

Use **Vercel** as the primary hosting and deployment platform for the Next.js web application.

- Deploy `apps/web` from the existing GitHub monorepo.
- Use Vercel GitHub integration for Preview and Production deployments.
- Keep GitHub Actions for repository quality checks (lint/typecheck/tests/build validation), not for application deployment.
- Keep Supabase as the existing backend platform; do not change Supabase project settings, schema, migrations, or auth data as part of this decision.

## Alternatives considered

### Cloudflare Pages / Cloudflare Workers (OpenNext)

Pros considered:
- Cloudflare edge platform and Workers ecosystem.
- Existing exploratory configuration existed in-repo.

Why not selected as primary:
- The app's Next.js server features and auth flows are a natural fit for Vercel's managed Next.js runtime.
- The Cloudflare/OpenNext path added adapter-specific configuration and runtime constraints.
- Vercel provides a simpler Preview/Production workflow for this team's current Next.js deployment needs.

Cloudflare DNS may still be used independently if selected for domain/DNS management; that does not make Cloudflare the application hosting target.

## Consequences

### Positive

- Standard Next.js deployment path with minimal platform-specific code.
- Built-in Preview deployments for PR review.
- Clear separation: Vercel hosts the web app; Supabase provides backend services; GitHub Actions runs checks.

### Trade-offs / follow-up

- Vercel project setup, environment variables, and domain configuration are manual operational steps.
- Supabase Auth redirect URLs/Site URL must be configured for Vercel Preview/Production origins.
- Preview deployments need an explicit, safe Supabase redirect URL strategy because preview URLs can be dynamic.
- Existing Cloudflare-specific adapter/config files and scripts are removed from the repository to avoid conflicting deployment instructions.

## What remains unchanged

- Supabase-first backend architecture (ADR-0001).
- Existing Supabase project, migrations, RLS policies, and membership/auth flows.
- Monorepo structure (`apps/web`, `apps/mobile`, `packages/*`, `supabase`).
- No production deployment, DNS changes, or Supabase dashboard changes are performed by this ADR.

## Revisit when

Reconsider this decision only if documented cost, operational, compliance, runtime, or product requirements make Vercel unsuitable, or if the application's hosting requirements materially change.
