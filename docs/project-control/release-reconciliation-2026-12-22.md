# Release 1 Web-Only Reconciliation — 2026-12-22

## Purpose and scope

This record reconciles the current GitHub release baseline with the OpenCode forensic report and Freebuff regression/readiness branches. It is a release-control record, not a claim that a production release is ready.

Release scope remains **web-only**. The public landing page is not to be redesigned. Mobile, Member Portal, Child Club Portal, and portal-specific database work remain preserved but deferred from Release 1. No hosted database changes, real email delivery, or deployment are authorized by this document.

## Verified baseline

- Repository: `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`
- Main commit used as the reconciliation baseline: `b1096423edb1133b686c812cc37551228a2ca0bec2645cb9aa4be38799fc19cb`.
- Open PRs verified on 2026-12-22: #7, #8, and #11.
- PR #7 head: `062eea6c9cf1bd20af3a5b50d5e2d2907505e7f097352f42c4facfea2e1b8f61`; it contains portal schema/RLS, Member and Child Club Portal routes, and Expo mobile implementation.
- PR #8 head: `d3f72329bf6ea5d23cf1e5c40e0769e27647a67e62636bfed8b581f4f4afd5c0`; it is an older Child Club Portal implementation and is not mergeable into the current release baseline without rebase and a fresh security review.
- PR #11 head: `6622569bd39b27b1ebe38f17116aebb130dc00a9e13d4242e9e7f26027426797`; its base lineage includes PR #7 portal work, despite its UI/UX-focused description.
- The branches `test/pr7-release-regression` and `docs/freebuff-release-readiness` each compare as 7 commits ahead and 6 behind main at the time of review. Both inherit the PR #7 implementation; neither is a clean test-only or docs-only branch.

## OpenCode local-overlay disposition

The OpenCode report inspected 18 differing local files against the main baseline and found no publishable source delta. It identified regressions or drift in auth origin handling, membership invitation handling, secure media URL/path handling, media rendering, test-runner flags, invitation template copy, and membership SQL coverage. The local checkout is a preserved forensic artifact. Do not publish from it, reset it, clean it, stash it, or discard its uncommitted work as part of this release reconciliation.

The main versions of the affected files remain authoritative. In particular:
- Preserve PR #3 site-origin and invitation callback hardening.
- Preserve PR #12 safe media path validation, media route URL handling, and secure media rendering.
- Preserve the main test command's `--experimental-test-module-mocks` flag.
- Preserve the main membership database test coverage; do not replace the 40-assertion baseline with the older 15-assertion copy.

## Regression branch disposition

The branch `test/pr7-release-regression` contains five web test files and three SQL test files, but they are not independently verified in this reconciliation:
- `auth-session-actions.test.mjs` is byte-identical to the file already on main and adds no delta.
- `content-actions.test.mjs` and `membership-actions.test.mjs` require a compatibility review against the current main action implementations before considering extraction.
- `portal-access.test.mjs` and `portal-authorization.integration.test.mjs` exercise portal-specific behavior and are not part of the current web-only scope.
- `portal_clubs.test.sql`, `portal_content_rls.test.sql`, and `portal_directory_storage.test.sql` depend on the portal schema/policies and must not be added to main without the deferred portal migration and a separately approved portal release.

No tests were run by this reconciliation. Historical pass reports from feature branches are not current proof for main.

## Freebuff documentation disposition

The branch `docs/freebuff-release-readiness` is not docs-only relative to main. Its documents are retained as source evidence, but the branch must not be merged wholesale.

The Freebuff notes identify the following portal security questions for a future portal review:
- Club-admin update policy may permit modification of protected club fields.
- Club-media Storage authorization must be reconciled with metadata-table policies.
- Club membership SECURITY DEFINER operations need explicit role/status and audit constraints.
- Club member directory access must avoid direct exposure of parent member profile rows.
- Revocation/status changes need an explicit session invalidation model.
- Direct REST/RPC bypass paths require negative authorization tests.

These are reported findings requiring verification against the exact portal migration and current database policies; they are not assertions that the portal is deployed or that the current main release contains these portal features.

## Deployment and integration notes

- Cloudflare is retired for this project. Any Cloudflare Workers Builds/check integration is obsolete and must not be treated as a Vercel release gate.
- Vercel is the sole hosting/deployment platform.
- Do not apply hosted Supabase migrations based only on branch documentation. Reconcile the actual hosted migration history and obtain explicit production approval first.
- Keep production email delivery disabled until domain authentication, provider configuration, and end-to-end verification are approved.
- Do not claim live preview/production smoke verification unless the relevant URLs have been tested successfully in the current release cycle.

## Current release decision

**No PR #7, #8, or #11 is approved for merge into the web-only Release 1 baseline.** Do not merge either Freebuff branch or the regression branch wholesale. Do not publish the stale local overlay.

Next controlled work:
1. Keep portal/mobile PRs preserved outside the web-only release.
2. Verify the current main web application through fresh CI and a safe preview smoke test.
3. Reconcile hosted Supabase migration history read-only before any production database plan.
4. If extracting any test, first prove it tests behavior already present on main, then run it on an isolated branch from current main.
5. Treat portal security findings as blockers for a future portal release, not as permission to merge the portal code now.

## Evidence limits

This record is based on GitHub branch/PR metadata, file comparisons, and previously supplied OpenCode/Freebuff reports. No local tests, builds, browser tests, hosted Supabase inspection, email delivery, production mutation, or deployment were performed for this record.
