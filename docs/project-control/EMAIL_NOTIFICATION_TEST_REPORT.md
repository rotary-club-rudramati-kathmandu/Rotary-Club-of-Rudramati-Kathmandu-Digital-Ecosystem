# Email Notification Test Report

Date: 2026-12-24
Environment: isolated worktree `/private/tmp/rotary-email-notifications`, Node v24.3.0, Next.js 16.5.1.

## Commands and results

| Check | Command | Result |
| --- | --- | --- |
| Full web tests | `pnpm --filter web test` | Passed: 147 tests, 147 passed, 0 failed |
| Typecheck | `pnpm --filter web typecheck` | Passed (exit 0) |
| Lint | `pnpm --filter web lint` | Passed (exit 0); warnings only |
| Production build | `pnpm --filter web build` | Passed (exit 0) |
| Diff whitespace/conflict check | `git diff --check` | Passed (exit 0) |
| Added-secret scan | diff grep for key/token patterns | No added secret values found |

Lint warnings are existing `<img>` optimization warnings in `content-forms.tsx`, `media-library.tsx`, and `media-picker.tsx`; no lint errors were reported after cleanup.

Build output included these new routes:

- `/admin/email-notifications` (dynamic)
- `/admin/email-notifications/templates/[template]` (partial prerender/dynamic)
- `/api/cron/email-notifications` (dynamic)
- `/api/webhooks/resend` (dynamic)

## Focused automated coverage

### Notification engine (`tests/notification-system.test.mjs`)

- Event catalog covers membership, invitation, admin, event, project, news, and announcement event types.
- Club audience includes only active valid non-suppressed members; pending, rejected, revoked, invalid, and suppressed addresses are excluded.
- Individual lifecycle message resolves only the affected member.
- Empty audience and invalid/unapproved affected recipients are excluded.
- Admin alert uses only configured server addresses; invalid and suppressed entries are excluded.
- Shared renderer escapes HTML, validates missing variables/templates, rejects `javascript:` URLs, and renders all supported templates with brand and text alternatives.
- Retry/backoff bounds, dead-letter threshold, disabled/configuration/permanent/temporal classification.
- Global delivery requires both environment and database switches; event overrides can disable a type.
- Webhook signature accepts valid HMAC and rejects tampered body, wrong secret, stale timestamp, and missing headers.
- Webhook parser extracts supported fields safely and rejects missing IDs.
- Service-role diagnostics detect wrong role, project mismatch, publishable key, missing values, and accept matching service-role JWT / `sb_secret_` shape without exposing keys.
- Migration static checks: additive tables, RLS, service-role-only grants, unique idempotency, `SKIP LOCKED`, content/membership triggers, archive/delete cancellation, status set, no embedded secrets.
- Unified admin page uses shared renderer, masked recipients, retry controls, super-admin gate, sandboxed previews, fixed test recipient, and no free-text recipient field.

### Invitation 401 and delivery (`tests/invitation-delivery-401.test.mjs`)

- `find_auth_user_id` 401 returns a safe account-check failure without RPC/JWT details or tokens.
- Invalid recipient fails before provider/Auth calls with no token leak.
- Provider failure plus `set_invitation_delivery_status` 401 reports that delivery failed and status could not be updated.
- Provider acceptance plus status-update 401 never reports success.
- Disabled delivery records failure and does not call Auth.
- Failure helper handles 401 without exposing raw RPC details.

### Content integration (`tests/content-notification-integration.test.mjs`)

- Draft project save: one insert, zero worker calls.
- Failed publication: zero worker calls.
- Successful publication: insert committed and worker woken once.
- Unauthorized publication: no mutation and no worker.
- Archiving a published event: update committed and worker woken for cancellation.
- Static action check: shared worker used after non-draft saves; no direct `sendApplicationEmail` in content actions.

### Existing tests

- Full existing suite passed after changes.
- `tests/auth-actions.test.mjs`: the database-error test now expects admin-client validation before the invitation RPC, which is the intentional security change that blocks invitation creation with invalid service-role configuration. Safe error/no-leak assertions remain.
- `tests/email-templates.test.mjs`: dedupe assertions were updated to the shared queue/database idempotency contract while retaining no-throw and deterministic-key checks; all previous preview/Auth-template security assertions remain.

## Local production server smoke test

- `next start` served `/` with HTTP 200.
- Unauthenticated `/admin/email-notifications` produced an RSC redirect to `/login` through the access check (dummy local env; metadata site URL was not set locally).
- Cron route returned 401 with no/wrong bearer and 503 with the correct dummy bearer when real notification storage/migration was unavailable.
- `GET /api/webhooks/resend` returned 405 (POST-only).

## Not executed / limits

- No hosted Supabase migration was executed; SQL was validated statically and by unit tests only. Docker/local Supabase execution was unavailable.
- No real Resend API send was executed and no real club member was emailed.
- No live Resend webhook was delivered; HMAC verification and parser were tested locally.
- No browser or authenticated Preview checks were executed in this test phase; see Preview verification document for separate results.
- No load/concurrency integration test against Postgres was executed; concurrency safety is enforced by SQL `FOR UPDATE SKIP LOCKED` and unique constraints and verified by static assertions.
