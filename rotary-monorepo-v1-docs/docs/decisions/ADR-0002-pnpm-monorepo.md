# ADR-0002: pnpm monorepo

- **Status:** Accepted
- **Date:** 2026-12-10
- **Decision owners:** Project owner / technical lead

## Context

The website, admin dashboard, mobile app, shared TypeScript logic, and Supabase configuration belong to one club ecosystem and need coordinated changes.

## Decision

Use one GitHub repository with pnpm workspaces. Keep the web and mobile applications separate under `apps/`, and place only framework-independent shared code under `packages/`.

## Consequences

- One place for source code, migrations, and documentation.
- Shared types and validation can be versioned with the applications.
- Web and mobile remain independently buildable.
- No Nx or Turborepo at the start; add build orchestration only if workspace complexity warrants it.
