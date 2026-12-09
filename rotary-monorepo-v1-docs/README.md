# Rotary Club of Rudramati Kathmandu Digital Ecosystem

Central repository for the club's public website, member mobile application, administration dashboard, and shared Supabase backend.

## Project status

- Architecture: **Approved — V1**
- Monorepo structure: **Approved — V1**
- Implementation: **Not started**
- Current phase: **Documentation and environment preparation**

## Applications

- `apps/web`: Next.js public website and protected administration dashboard.
- `apps/mobile`: React Native application built with Expo.
- `packages/shared`: Cross-platform TypeScript types, validation schemas, constants, and framework-independent utilities.
- `packages/database`: Generated Supabase database types.
- `supabase`: Supabase configuration, SQL migrations, seed data, and Edge Functions.

## Core architecture

- TypeScript across web, mobile, and shared packages.
- pnpm workspaces in a single monorepo.
- Supabase-first backend: PostgreSQL, Auth, Row Level Security, Storage, and Edge Functions.
- Supabase Storage is the initial file-storage provider.
- Next.js serves the public website and admin dashboard.
- React Native + Expo serves Android and iOS.
- GitHub is the source of truth for code, migrations, and project documentation.

See [`docs/README.md`](docs/README.md) for the documentation index and approved decisions.

## Important

This repository is not yet the place for application implementation. Do not scaffold applications or install project dependencies until Workstream 4 is completed and the environment plan is approved.

Never commit secrets, production data, private member information, or `.env` files.
