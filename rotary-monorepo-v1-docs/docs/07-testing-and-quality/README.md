# Testing and Quality

**Status:** Workspace checks configured; feature and database test standards pending.

Run `pnpm check` to lint and type-check the workspace. The [GitHub Actions workflow](../../../.github/workflows/checks.yml) also verifies a Next.js production build and exports Expo bundles for Android, iOS, and web.

Define and configure:
- Formatting conventions.
- Unit tests for shared logic.
- Web and mobile component/feature tests.
- Database migration and RLS policy tests.
- Integration tests for authentication and critical workflows.
- CI checks required before merging.

A task is not complete merely because it compiles. Acceptance criteria and relevant tests must pass.
