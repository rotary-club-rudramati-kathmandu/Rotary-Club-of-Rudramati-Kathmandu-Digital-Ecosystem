# Contributing

## Before changing code

1. Read `README.md` and the relevant documents under `docs/`.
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

The exact formatter, linter, type-check, and test commands will be defined during Workstream 5. Do not invent or document commands as available until they are configured and verified.

## Documentation

Update relevant docs and decision records when behavior, architecture, data contracts, security, or operational procedures change.
