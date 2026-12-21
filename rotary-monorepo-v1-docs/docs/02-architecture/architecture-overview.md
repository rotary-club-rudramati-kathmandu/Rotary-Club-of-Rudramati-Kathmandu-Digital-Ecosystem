# Architecture Overview — V1

**Status:** Approved  
**Architecture direction:** Supabase-first; migrate only if a real operational, cost, capacity, or capability requirement justifies it.

## 1. System shape

A single monorepo contains two independently built client applications and shared TypeScript packages:

- Web: Next.js public website and protected admin dashboard.
- Mobile: React Native + Expo.
- Backend platform: Supabase.
- Shared code: framework-independent types, validation schemas, constants, and utilities.

Both applications use the same Supabase project and central PostgreSQL database.

## 2. Approved technology choices

| Layer | V1 choice |
|---|---|
| Monorepo | pnpm workspaces |
| Web | Next.js + TypeScript |
| Admin | Next.js, within `apps/web` |
| Mobile | React Native + Expo + TypeScript |
| Backend platform | Supabase |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Authorization | Application RBAC plus PostgreSQL Row Level Security |
| File storage | Supabase Storage initially |
| Server-side operations | Supabase Edge Functions where required |
| Validation | Zod for shared TypeScript validation where appropriate |
| API | Supabase-generated REST API; document any Edge Function endpoints |
| Source control | GitHub |
| CI | GitHub Actions |

## 3. Hosting direction

- Web hosting target: **Vercel** for `apps/web` (Next.js, monorepo root directory `apps/web`), using Vercel GitHub integration for Preview and Production deployments.
- Mobile development and builds: Expo tooling; EAS services are optional and subject to their current free-tier limits.
- Supabase hosts the backend services (existing project).

The web app is not a static export. It uses server routes/actions, cookie-based auth, and middleware/proxy. Deployment configuration must preserve Node 24/pnpm compatibility and keep Supabase secrets server-only. Cloudflare Pages/Workers was evaluated earlier but is not the selected application hosting target (see ADR-0002); application deployment adapters and scripts for Cloudflare are removed.

## 4. Data and security principles

- PostgreSQL is the central source of truth.
- All schema changes are committed as Supabase SQL migrations.
- Enable and test RLS on tables exposed to client access.
- Use least-privilege policies and explicit role/permission checks.
- Never expose service-role keys or other privileged secrets to browser or mobile clients.
- Use Edge Functions or other trusted server-side execution for privileged operations.
- Store file metadata and access rules in the database; use Supabase Storage initially.
- Keep generated database types synchronized with migrations.

## 5. Cost policy

The initial operating-cost target is **$0/month where practical**, using free tiers without assuming they provide production-grade uptime, backups, or unlimited capacity.

- Start with Supabase Free while usage and risk are appropriate.
- Monitor database size, storage, bandwidth, authentication usage, function usage, and provider limits.
- Do not enable paid upgrades or usage-based services without an explicit decision.
- Maintain independent backups and periodically verify restoration.
- Upgrade to a paid Supabase plan when reliability, backups, capacity, or operational needs justify it.
- Do not add separate storage or backend providers pre-emptively.

Free-tier terms and quotas can change. Recheck current terms before launch and before enabling paid or usage-based services.

## 6. Portability policy

Use PostgreSQL migrations and ordinary relational design. Keep schema and seed data in Git. Maintain independent backups. Avoid unnecessary dependencies on proprietary database behavior. Supabase remains the chosen platform; portability is a contingency, not a requirement to abstract every service from day one.

## 7. Explicit non-goals for V1 architecture

- Microservices.
- Kubernetes.
- A separate Django, Express, or NestJS backend.
- A separate admin repository.
- A separate cross-platform UI component package.
- Multi-club SaaS architecture without an approved requirement.
- Premature provider abstraction or migration infrastructure.
