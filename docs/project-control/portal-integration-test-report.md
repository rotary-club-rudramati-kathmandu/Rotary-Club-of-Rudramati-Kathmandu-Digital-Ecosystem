# Portal Integration Test Report

Date: 21 December 2026
Branch: `feat/portal-platform`

## Executed

- `pnpm --filter web typecheck`: passed.
- `pnpm --filter web test`: 91 passed.
- `pnpm --filter web build` (webpack): passed.
- `supabase test db`: 112 passed.
- `npm run typecheck` (mobile): passed.
- `npm run lint` (mobile): passed.

## Not executed

- Browser end-to-end tests.
- Full Expo native bundling/export.
