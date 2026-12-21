# Release 1 QA Report (Freebuff QA)

Date: 21 December 2026
Role: QA and release validation
Worktree: `/private/tmp/rotary-qa-release1`
Branch: `qa/release-1-validation` @ `a845986`
Deliverable under test: Qoder test branch `test/pr7-release-regression` @ `a845986` on top of PR7 candidate `062eea6`
Local environment only: no hosted Supabase, preview or production system was tested.

## 1. Preservation

- Freebuff release docs were checkpointed on their existing branch `docs/freebuff-release-readiness` at commit `73e2503`. No doc was discarded.
- Qoder's commit `a845986` and test worktree `/private/tmp/rotary-qoder-test-worktree` were not modified.
- Original dirty checkout `/Users/prajolpandey/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem` was not modified.
- The QA worktree contains only the new QA report. No application code, migration or test was changed.

## 2. Test integrity check

Compared `062eea6..a845986` for `apps/web/tests` and `supabase/tests`:

- 8 new test files added (5 web unit/integration, 3 pgTAP).
- No existing test file modified or deleted.
- No `.skip` or `.todo` in any test file.
- `apps/web/package.json` only adds the `test:portal-authorization:integration` script.

## 3. Baseline results (reproduced in QA worktree @ `a845986`)

| Check | Command | Result |
|---|---|---|
| pgTAP database tests | `supabase test db` | **FAIL** - 8 files, 281 tests, 7 failed |
| Web unit tests | `pnpm --filter web test` | PASS - 138 tests |
| Portal REST/RPC integration | `pnpm --filter web test:portal-authorization:integration` | **FAIL** - 8 tests, 3 failed |
| Reissue cooldown integration | `pnpm --filter web test:reissue-cooldown:integration` | PASS on rerun (1 test) |
| Web typecheck | `pnpm --filter web typecheck` | PASS |
| Web lint | `pnpm --filter web lint` | PASS - 0 errors, 9 warnings |
| Production build | `pnpm --filter web build` | PASS |
| Workspace lint + typecheck | `pnpm check` | PASS (after dependency repair, see section 6) |

The reissue integration test failed twice with a local DB connection timeout (`failed to connect to host=127.0.0.1 user=postgres`). A third run passed. This is a local stack timing issue, not an assertion failure.

## 4. Baseline failures

All failures below are the reported seven pgTAP and three REST/RPC failures. They reproduce exactly.

### pgTAP (`supabase test db`)

`supabase/tests/database/portal_clubs.test.sql` - 4 of 71 failed:

1. Test 30: "a club admin cannot forge the protected club creator field" - caught: no exception, wanted 42501.
2. Test 31: "a club admin cannot change the protected parent club relationship" - caught: no exception, wanted 42501.
3. Test 48: "a club admin cannot grant the club admin role through create_club_membership" - caught: no exception, wanted 42501.
4. Test 49: "a club admin cannot promote a member to club admin through a direct update" - caught: no exception, wanted 42501.

`supabase/tests/database/portal_directory_storage.test.sql` - 3 of 32 failed:

5. Test 22: "a child club admin can upload to their own club media path" - died: 42501 new row violates row-level security policy for table "objects".
6. Test 26: "a club admin update is persisted for their own club storage object" - have: NULL, want: club-admin.
7. Test 29: "a child club admin can delete a storage object under their own club prefix" - have: 1, want: 0.

Passing pgTAP files: `content_rls`, `phase3_invitation_lifecycle`, `phase3_invitation_reissue`, `phase3_membership`, `phase3_super_admin_authorization`, `portal_content_rls`.

### REST/RPC integration (`pnpm --filter web test:portal-authorization:integration`)

8 tests: 5 passed, 3 failed.

1. "child club admin direct REST update cannot change protected club fields" - REST returned 200 and changed protected fields (`parent_club_id`, `status`); expected 403. Evidence: response row `status: active`, HTTP 200 !== 403.
2. "child club admin direct REST membership update cannot promote a member to club admin" - membership was updated to `role: admin` over REST. Evidence: response row `role: "admin"`.
3. "child club admin direct RPC cannot grant the club admin role" - RPC returned a membership id and accepted the club admin grant.

These failures match the open security findings: broad club-admin update (SEC-001), storage policy gap (SEC-002), and membership RPC role escalation (SEC-005).

## 5. Final results and OpenCode coordination

No OpenCode security-fix commit, branch or migration was present in any local branch or worktree during this QA window. Therefore the final results are the same as the baseline:

- pgTAP: 7 failures remain.
- Portal REST/RPC integration: 3 failures remain.
- All other web checks pass.

When OpenCode publishes fixes, re-run in this QA worktree:

```bash
supabase test db
pnpm --filter web test
pnpm --filter web test:portal-authorization:integration
pnpm --filter web test:reissue-cooldown:integration
pnpm --filter web typecheck
pnpm --filter web lint
pnpm --filter web build
pnpm check
```

Do not close the failures until all seven pgTAP assertions and all three integration tests pass against the fixed migration/application code.

## 6. Environment note

The first web lint/workspace check failed with `MODULE_NOT_FOUND` because files were missing in the shared pnpm store (`eslint` package files). A clean install with an isolated store repaired the QA worktree dependencies:

```bash
pnpm install --frozen-lockfile --force --store-dir /private/tmp/qa-pnpm-store
```

After that, `pnpm check`, web lint, web typecheck, web unit tests and production build all passed. This was a local dependency-store issue, not a code failure. Other worktrees may still show the same store corruption.

## 7. Not verified

- Hosted Supabase migrations, RLS and storage policies.
- Vercel preview or production deployment.
- Browser end-to-end tests and real email delivery.
- Mobile app (deferred for Release 1).

## 8. Release recommendation

**NO-GO** for the Release 1 web candidate at `a845986`.

Reasons:

- Three high-severity club-admin authorization failures are accepted over REST/RPC.
- Four pgTAP assertions confirm club admin can set protected club fields and grant admin roles.
- Three storage pgTAP assertions fail, so club media storage policies do not work as required.

Re-test after OpenCode lands the security fixes. Release only when every test above passes, with no test deleted or weakened, and after the hosted/preview checks in the release blocker register are complete.

Evidence logs: `/private/tmp/qa-baseline/` (`pgtap.log`, `portal-int.log`, `web-unit-fresh.log`, `typecheck.log`, `lint.log`, `build-fresh.log`, `reissue-int-debug.log`, `check-fresh.log`).
