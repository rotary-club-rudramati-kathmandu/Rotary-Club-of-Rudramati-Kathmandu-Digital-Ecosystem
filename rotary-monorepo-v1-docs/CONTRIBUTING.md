# Contributing

## Before changing code

1. Follow the [workspace quick start](../README.md#start-here) and read the relevant documents under `docs/`.
2. Check whether the task changes an approved architecture decision.
3. Keep changes focused and avoid unrelated refactoring.
4. Never commit secrets, credentials, `.env` files, production data, or private member information.

## Branching

- `main` is the stable branch.
- Use short-lived branches such as `feat/member-directory`, `fix/login-redirect`, or `docs/architecture`.
- Use pull requests for changes once branch protection and CI are configured.
- Do not force-push shared branches.

## Code and package boundaries

- Keep web code in `apps/web` and mobile code in `apps/mobile`.
- Put only framework-independent shared logic in `packages/shared`.
- Keep generated database types in `packages/database`; regenerate rather than editing by hand.
- Commit all database schema changes as migrations under `supabase/migrations`.

## Quality

Run `pnpm check` from the root before opening a PR. GitHub Actions repeats lint and type checking, builds Next.js, and exports the Expo bundles. Follow the [local Supabase guide](../supabase/README.md) for migration and policy work.

## Documentation

Update relevant docs and decision records when behavior, architecture, data contracts, security, or operational procedures change.
