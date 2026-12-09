# ADR-0001: Supabase-first architecture

- **Status:** Accepted
- **Date:** 2026-12-10
- **Decision owners:** Project owner / technical lead

## Context

The ecosystem needs one backend and database shared by the public website, admin dashboard, and mobile app. Development speed, low maintenance burden, manageable costs, and a practical future migration path are priorities.

## Decision

Use Supabase as the initial backend platform, including PostgreSQL, Auth, Row Level Security, Storage, and Edge Functions where appropriate.

Develop directly against Supabase services. Do not introduce a separate backend framework or external storage provider at the start.

## Cost approach

Target $0/month initially where practical, subject to free-tier limits and production risk. Maintain independent backups, monitor usage, and explicitly approve any paid upgrade. Free plans are not assumed to provide guaranteed uptime or managed backup protection.

## Consequences

Positive:
- Faster initial development with fewer services to operate.
- Integrated PostgreSQL, authentication, storage, and server-side functions.
- Shared backend for web and mobile.
- PostgreSQL data can be exported and migrated if required.

Trade-offs:
- Some application behavior will use Supabase-specific APIs and services.
- Authentication and storage migration would require planned work.
- Free-tier limits may require an upgrade as usage or reliability requirements increase.

## Revisit when

Reconsider the decision only if documented cost, capacity, reliability, compliance, or product requirements make Supabase unsuitable.
