# Monorepo Structure — V1

**Status:** Approved

```text
rotary-digital-ecosystem/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── (public)/
│   │   │   ├── (auth)/
│   │   │   └── admin/
│   │   ├── components/
│   │   ├── features/
│   │   ├── lib/
│   │   ├── public/
│   │   └── tests/
│   └── mobile/
│       ├── src/
│       │   ├── app/
│       │   ├── components/
│       │   ├── features/
│       │   └── lib/
│       ├── assets/
│       └── tests/
├── packages/
│   ├── shared/
│   │   └── src/
│   │       ├── schemas/
│   │       ├── types/
│   │       ├── constants/
│   │       └── utils/
│   └── database/
│       └── src/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   ├── seed.sql
│   └── config.jsonc
├── docs/
│   ├── 01-project-definition/
│   ├── 02-architecture/
│   ├── 03-product-and-ui-ux/
│   ├── 04-development-roadmap/
│   ├── 05-database-and-api/
│   ├── 06-security-and-permissions/
│   ├── 07-testing-and-quality/
│   ├── 08-deployment-and-operations/
│   └── decisions/
├── scripts/
├── .github/
│   └── workflows/
├── .editorconfig
├── .gitignore
├── .npmrc
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── README.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

## Ownership rules

- `apps/web`: all web UI, public routes, admin routes, web-specific components, and web-specific tests.
- `apps/mobile`: native UI, navigation, mobile features, assets, and mobile-specific tests.
- `packages/shared`: framework-independent TypeScript types, Zod schemas, constants, and pure utilities that can run in both environments.
- `packages/database`: generated Supabase database types and related generated artifacts. Do not hand-edit generated output.
- `supabase/migrations`: version-controlled SQL schema, indexes, constraints, policies, and database functions.
- `supabase/functions`: Edge Functions for trusted server-side operations.
- `docs`: approved project documentation and decision records.

## UI reuse rule

Reusable web components belong within `apps/web` and can be shared by the public website and admin dashboard. Native components belong within `apps/mobile`. Do not create `packages/ui` initially: web DOM components are not directly interchangeable with React Native components. Reconsider a separate UI package only if a concrete reuse requirement appears.

## Package boundaries

Keep dependencies explicit. Shared packages must not import from either application. Avoid circular dependencies. Do not move code into a shared package merely to make the folder structure look uniform.
