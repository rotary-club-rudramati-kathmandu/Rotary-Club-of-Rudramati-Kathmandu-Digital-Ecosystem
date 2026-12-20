# Project Documentation

This directory contains the authoritative project definition, architecture, product design, roadmap, data/security standards, quality requirements, and operational procedures.

## Documentation map

| Area | Location | Status |
|---|---|---|
| Project definition and scope | `01-project-definition/` | Draft; scope baseline to be confirmed |
| Architecture | `02-architecture/` | V1 approved |
| Product and UI/UX | `03-product-and-ui-ux/` | Draft; design reference recorded |
| Development roadmap | `04-development-roadmap/` | First milestone proposed; approval pending |
| Database and API | `05-database-and-api/` | Design pending |
| Security and permissions | `06-security-and-permissions/` | Design pending |
| Testing and quality | `07-testing-and-quality/` | Workspace checks configured; feature test standards pending |
| Deployment and operations | `08-deployment-and-operations/` | Initial direction documented |
| Architecture decisions | `decisions/` | Active decision records |

## Source-of-truth rules

1. Approved decisions are recorded in `decisions/` and reflected in the relevant architecture documents.
2. If a decision changes, update the decision record and affected documents in the same change.
3. Mark proposals as **Proposed** and confirmed decisions as **Approved**. Do not silently treat drafts as requirements.
4. Keep documentation concise, actionable, and aligned with the actual repository.
5. Do not document credentials, access tokens, private member data, or production secrets.

## Current approved decisions

- Single pnpm monorepo.
- Next.js for the public website and admin dashboard.
- React Native + Expo for mobile.
- Supabase-first backend and PostgreSQL database.
- Supabase Auth, PostgreSQL RLS, Supabase Storage, and Edge Functions.
- Vercel as the primary hosting/deployment platform for the Next.js web app (`apps/web`).
- Shared package for framework-independent types, schemas, constants, and utilities.
- Separate web and native UI components; no cross-platform UI package in the initial release.
