# Production Transactional Email — Independent Review and Completion Plan

**Project:** Rotary Club of Rudramati Kathmandu Digital Ecosystem
**Repository:** `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`
**Production domain:** `https://rcrudramatikathmandu.org.np`
**Supabase project:** `rotary-digital-ecosystem` (`bgmekngdcyvgpryofxdx`, `ap-southeast-1`, `ACTIVE_HEALTHY`)
**Review date:** 20 December 2026
**Review mode:** Independent read-only audit and planning. No production change, hosted Supabase change, DNS change, Vercel change, Resend change, email send, migration, deploy, commit, push, merge, close, reset, stash, clean, or discard was performed. The only file written by this review is this report.

**Verdict:** **APPROVE AFTER REMEDIATION** (see section 10)

---

## 1. Worktree and branch identity

| Item | Observed value |
| --- | --- |
| Current directory | `<repo-root>` |
| Current branch | `feat/phase-2-public-website` |
| HEAD commit | `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075` (`695c341 chore(deploy): migrate web hosting to Vercel`) |
| Local `main` | `be98293732e81f02f3c6ef8fab14480cb0a022136492285284a7ae6b977059db` (`be98293 chore: initialize monorepo and Next.js web app`) |
| Relationship to `main` | `main` is an ancestor of HEAD. HEAD is 14 commits ahead of `main` and 0 behind. |
| Other local branches | `chore/developer-handoff`, `feat/phase-1-public-website`, `feat/phase-3-auth-membership`, `fix/pr3-stage1-m01-h01`, `pr3-integration-prep-remediation`, `worktree-kind-lark-cf9b`, `worktree-safe-rose-81a9`, `worktree-wise-elk-9dbf` |
| Remote | `origin` → `https://github.com/rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem.git` |
| Worktree state | 44 tracked files modified, 1 tracked file deleted, 74 untracked entries |
| Linked worktrees | 12 entries from `git worktree list`, including `.codebuddy/worktrees/*`, `isolated-pr3`, `isolated-pr3-pristine`, `d5c4822`, and `/private/tmp/*` worktrees |

### 1.1 Presence of the Phase 2 changes

The Phase 2 changes are present in this worktree:

| File | State relative to HEAD | Last modified |
| --- | --- | --- |
| `apps/web/lib/email/application-sender.ts` | Untracked (whole `apps/web/lib/email/` directory is untracked) | 2026-12-20 23:05:03 |
| `apps/web/lib/email/send.ts` | Untracked | 2026-12-20 23:05:06 |
| `apps/web/lib/email/providers/resend.ts` | Untracked | 2026-12-20 23:05:07 |
| `apps/web/lib/email/workflow-notifications.ts` | Untracked | 2026-12-20 23:05:08 |
| `apps/web/tests/email-send-outcomes.test.mjs` | Untracked | 2026-12-20 23:08:06 |
| `apps/web/tests/email-templates.test.mjs` | Untracked | 2026-12-20 23:08:54 |
| `docs/project-control/production-transactional-email-phase2.md` | Untracked (whole `docs/project-control/` directory is untracked) | 2026-12-20 23:15:27 |
| `docs/project-control/production-transactional-email-readiness.md` | Untracked | 2026-12-20 22:34:11 |
| `supabase/templates/invite.html` | Tracked, modified | earlier work, not changed in Phase 2 |
| `supabase/templates/magic_link.html` | Tracked, modified | earlier work, not changed in Phase 2 |
| `supabase/templates/recovery.html` | Untracked | earlier work, not changed in Phase 2 |

Facts that matter for integration:

- `git ls-files` returns 0 tracked files for `apps/web/lib/email`, `apps/web/tests/email-send-outcomes.test.mjs`, `apps/web/tests/email-templates.test.mjs`, and `docs/project-control/production-transactional-email-phase2.md`. The whole application email module and reports are uncommitted work carried in the dirty working tree, not in HEAD.
- The email module files other than the four Phase 2 files were modified on 18 December and predate Phase 2.
- No file in the Phase 2 set has a timestamp after 2026-12-20 23:15:27. The review started at about 23:58 local time. No newer modification by another agent was observed.
- Other linked worktrees (`kind-lark-cf9b`, `safe-rose-81a9`, `wise-elk-9dbf`, `isolated-pr3`, `isolated-pr3-pristine`, `d5c4822`) contain no files under `apps/web/lib/email`. `kind-lark-cf9b` and `isolated-pr3-pristine` show an untracked `docs/project-control/` directory; the Phase 2 email code is not present there. No sign of another agent modifying the Phase 2 files was found.
- Existing changes belonging to other work (mobile app, admin/content, calendar, database, shared packages, docs) were not touched by this review.

---

## 2. Complete changed-file inventory

This is the exact working-tree inventory from `git status --porcelain=v1`. It is preserved as found.

### 2.1 Tracked modifications (44 `M`)

```text
M README.md
M apps/mobile/app.json
M apps/mobile/package.json
M apps/mobile/src/app/_layout.tsx
M apps/mobile/src/app/index.tsx
M apps/mobile/src/constants/theme.ts
M apps/mobile/tsconfig.json
M apps/web/.env.example
M apps/web/app/accept-invitation/page.tsx
M apps/web/app/actions/auth.ts
M apps/web/app/actions/membership.ts
M apps/web/app/admin/members/page.tsx
M apps/web/app/events/[slug]/page.tsx
M apps/web/app/events/page.tsx
M apps/web/app/globals.css
M apps/web/app/login/page.tsx
M apps/web/app/member/page.tsx
M apps/web/app/membership-unavailable/page.tsx
M apps/web/app/news/[slug]/page.tsx
M apps/web/app/news/page.tsx
M apps/web/app/pending-approval/page.tsx
M apps/web/app/projects/[slug]/page.tsx
M apps/web/app/projects/page.tsx
M apps/web/app/reset-password/page.tsx
M apps/web/app/sitemap.ts
M apps/web/components/admin/membership-actions.tsx
M apps/web/components/ui/icons.tsx
M apps/web/content/phase-two-content.ts
M apps/web/eslint.config.mjs
M apps/web/lib/invitation-email.ts
M apps/web/lib/invitations.ts
M apps/web/package.json
M apps/web/tests/invitation-email-flow.test.mjs
M docs/phase-3-auth-membership.md
M package.json
M packages/database/src/database.types.ts
M packages/shared/src/design/tokens.ts
M packages/shared/src/index.ts
M pnpm-lock.yaml
M supabase/README.md
M supabase/config.jsonc
M supabase/templates/invite.html
M supabase/templates/magic_link.html
M supabase/tests/database/phase3_membership.test.sql
```

### 2.2 Tracked deletions (1 `D`)

```text
D apps/mobile/src/app/explore.tsx
```

### 2.3 Untracked entries (74 `??`)

`git status` reports directory entries as single paths. Nested files are inside those directories.

```text
?? .agents/
?? .codebuddy/
?? .qoder/
?? apps/mobile/.env.example
?? apps/mobile/src/app/(tabs)/
?? apps/mobile/src/app/announcements.tsx
?? apps/mobile/src/app/club.tsx
?? apps/mobile/src/app/directory.tsx
?? apps/mobile/src/app/event/
?? apps/mobile/src/app/leadership.tsx
?? apps/mobile/src/app/login.tsx
?? apps/mobile/src/app/news/
?? apps/mobile/src/app/profile.tsx
?? apps/mobile/src/app/project/
?? apps/mobile/src/app/status.tsx
?? apps/mobile/src/components/ui.tsx
?? apps/mobile/src/content/
?? apps/mobile/src/hooks/use-async.ts
?? apps/mobile/src/lib/
?? apps/mobile/src/providers/
?? apps/web/app/actions/content.ts
?? apps/web/app/admin/announcements/
?? apps/web/app/admin/email-previews/
?? apps/web/app/admin/events/
?? apps/web/app/admin/layout.tsx
?? apps/web/app/admin/media/
?? apps/web/app/admin/news/
?? apps/web/app/admin/page.tsx
?? apps/web/app/admin/projects/
?? apps/web/app/announcements/
?? apps/web/app/api/admin/media/
?? apps/web/components/admin/admin-alert.tsx
?? apps/web/components/admin/admin-empty-state.tsx
?? apps/web/components/admin/admin-header.tsx
?? apps/web/components/admin/admin-page-header.tsx
?? apps/web/components/admin/admin-section.tsx
?? apps/web/components/admin/admin-sidebar.tsx
?? apps/web/components/admin/admin-stat-card.tsx
?? apps/web/components/admin/admin-status-badge.tsx
?? apps/web/components/admin/club-calendar.tsx
?? apps/web/components/admin/content-forms.tsx
?? apps/web/components/admin/media-library.tsx
?? apps/web/components/admin/media-picker.tsx
?? apps/web/content/admin-navigation.ts
?? apps/web/lib/admin-access.ts
?? apps/web/lib/admin-dashboard-format.ts
?? apps/web/lib/admin-dashboard.ts
?? apps/web/lib/club-calendar.ts
?? apps/web/lib/content-metadata.ts
?? apps/web/lib/content.ts
?? apps/web/lib/email/
?? apps/web/tests/admin-dashboard.test.mjs
?? apps/web/tests/club-calendar.test.mjs
?? apps/web/tests/content-metadata.test.mjs
?? apps/web/tests/email-send-outcomes.test.mjs
?? apps/web/tests/email-templates.test.mjs
?? d5c4822/
?? docs/a6-evidence/
?? docs/design-reference/
?? docs/email-system-and-smtp-setup.md
?? docs/overnight-final-report.md
?? docs/overnight-implementation-log.md
?? docs/project-control/
?? docs/proposals/
?? isolated-pr3-pristine/
?? isolated-pr3/
?? package-lock.json
?? packages/shared/src/schemas/content.ts
?? packages/shared/src/types/content.ts
?? supabase/migrations/20261219000000_release1_content.sql
?? supabase/migrations/20261219001000_fix_content_read_policy.sql
?? supabase/seed-local-demo.sh
?? supabase/templates/recovery.html
?? ui-wireframe/
```

### 2.4 Phase 2 files under review (all inside the untracked entries above)

- `apps/web/lib/email/application-sender.ts` (new)
- `apps/web/lib/email/send.ts` (modified, untracked directory)
- `apps/web/lib/email/providers/resend.ts` (modified)
- `apps/web/lib/email/workflow-notifications.ts` (modified)
- `apps/web/tests/email-send-outcomes.test.mjs` (new)
- `apps/web/tests/email-templates.test.mjs` (modified)
- `docs/project-control/production-transactional-email-phase2.md` (new)

Related files read for this review, not changed by Phase 2: `apps/web/lib/email/provider.ts`, `delivery-log.ts`, `brand.ts`, `render.ts`, `apps/web/lib/invitation-email.ts`, `apps/web/lib/invitations.ts`, `apps/web/app/actions/auth.ts`, `apps/web/app/actions/membership.ts`, `apps/web/lib/invitation-token.ts`, `apps/web/lib/auth-callback.ts`, `apps/web/app/auth/callback/callback-client.tsx`, `apps/web/app/auth/complete-session/route.ts`, `apps/web/lib/site-origin.ts`, `apps/web/lib/request-origin.ts`, `packages/shared/src/schemas/membership.ts`, `supabase/config.jsonc`, `supabase/templates/*.html`.

---

## 3. Implementation review

### 3.1 Architecture

- `application-sender.ts` is pure logic. It has no `server-only`, no Next.js path aliases, and no environment reads. It takes dependencies (opt-in flag, provider configuration, site origin, public-origin check, log sink).
- `send.ts` is the server composition root. It imports `server-only`, reads `EMAIL_DELIVERY_ENABLED`, calls `inspectResendConfiguration()` on each send, supplies the public-origin guard, and wires `logEmailDelivery`.
- `providers/resend.ts` is the only module with the Resend endpoint and API key. It reads `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, and `EMAIL_REPLY_TO_ADDRESS` at send time.
- `workflow-notifications.ts` builds and sends application notifications. It catches errors so a notification failure never escapes into an action that already changed the database.
- Supabase Auth emails (invite, magic link, recovery) use a separate path: `invitation-email.ts` calls `inviteUserByEmail` / `signInWithOtp`, and `invitations.ts` gates it with `EMAIL_DELIVERY_ENABLED`. They do not use `sendApplicationEmail`. No double-send path was found.

### 3.2 Sender and configuration checks

| Check | Result | Evidence |
| --- | --- | --- |
| Sender address validation | Pass for header safety. Accepts bare address or quoted/unquoted display name plus address; rejects empty, malformed, CR/LF. | `application-sender.ts` `isValidSenderAddress` |
| Reply-to validation from environment | Pass. `EMAIL_REPLY_TO_ADDRESS` is validated when set and returns `invalid_configuration` when invalid. | `providers/resend.ts` `inspectResendConfiguration` |
| Reply-to validation from message input | **Gap (Low).** `message.replyTo` is not validated and goes directly to `reply_to` in the Resend request body. No current caller sets `replyTo`. | `providers/resend.ts:52` |
| Recipient validation | Pass for basic header safety. Requires a bare address; rejects whitespace, angle brackets, CR/LF. Regex is intentionally simple and accepts some technically malformed addresses (for example consecutive dots or a trailing dot) and non-whitespace control characters. | `application-sender.ts:84-93` |
| Site-origin validation | Pass. Must parse; must be a public HTTPS origin; loopback, non-HTTPS, and malformed origins return `invalid_configuration`. | `application-sender.ts` origin block; `site-origin.ts` |
| Resend API configuration | Pass. Reads key, sender, optional reply-to. Missing vs invalid are separate states. | `providers/resend.ts:99-129` |
| Missing vs invalid configuration | Pass. Missing required key/sender → `status: "missing"`; malformed sender/reply-to → `status: "invalid"`. | `providers/resend.ts` |
| Provider error handling | Pass. Non-OK response returns `ok: false` with safe message, HTTP status, and provider error `name` when present. Network/timeout returns safe message with `network` or `timeout`. Response body is not returned to callers or logs. | `providers/resend.ts:19-85` |
| Secret redaction in errors | Pass. Returned errors contain no API key, password, or provider response body. Configuration errors name only the environment variable. | `application-sender.ts`, `providers/resend.ts` |
| Ordering note | Recipient validation runs before the disabled check. With delivery disabled and an invalid recipient, the result is `invalid_configuration`, not `disabled`. No provider call occurs. This is acceptable because input validation is independent of delivery opt-in, but it is worth knowing for tests and callers. | `application-sender.ts:117-140` |

### 3.3 Application workflow callers

All callers of `sendApplicationEmail` and its notification helpers were inspected.

| Caller | Runtime behavior | Finding |
| --- | --- | --- |
| `createInvitationAction` / `reissueInvitationAction` → `deliverInvitation` | Invitation email is a Supabase Auth path, not `sendApplicationEmail`. `deliverInvitation` first checks `EMAIL_DELIVERY_ENABLED`. When disabled, it returns an error message telling the admin delivery is not enabled and the invitation is saved. When enabled, it sends via Auth and records delivery status. Failure returns an error and alerts configured admins through `sendApplicationEmail`. | Disabled state is surfaced to the admin as an explicit error. Recovery is safe: invitation row stays, no Auth account is deleted. |
| `decideMembershipAction` | Calls `decide_membership` RPC first. Then loads profile and calls `notifyMembershipDecision`. Failure adds a safe note to the success message. Decision is never rolled back. | **Gap (Medium).** When delivery is disabled (`ok: true`, `skipped: true`), the action shows only "Membership approved/declined." with no note that no email was sent. `skipped` and `outcome` are computed but never used. With production currently unset/false, all decisions silently skip notification. |
| `revokeMemberAction` | Same pattern as `decideMembershipAction`, persists revocation first, adds note only when `notification.ok` is false. | Same **Medium** gap for revoked members when delivery is disabled. |
| `acceptInvitationAction` | Persists acceptance with `accept_membership_invitation` RPC, then awaits `notifyInvitationAccepted` and ignores the returned result, then redirects to `/pending-approval`. | **Gap (Low).** Enabled-mode notification failure is only in delivery logs. No admin alert or user-visible warning exists for this event. Acceptance itself is safe and not rolled back. |
| `alertAdminsInvitationFailure` | Awaits `notifyInvitationDeliveryFailure` for each configured admin. Recipients are empty unless `EMAIL_DELIVERY_ENABLED=true`. Individual failures are not surfaced in the admin action message because the original error is already being returned. | Acceptable. Disabled mode produces no admin emails. |

### 3.4 Logging and security

| Check | Result | Evidence |
| --- | --- | --- |
| API keys in logs | Not found. Provider logs only provider name, status code, error code, presence markers. Key is used only in the Authorization header. | `delivery-log.ts`, `providers/resend.ts` |
| Invitation tokens in logs | Not found. `dedupeKey` and `messageId` are replaced with `"present"`. Callback client logs checkpoint, status, and error name/code only. | `delivery-log.ts`, `callback-client.tsx` |
| Password-reset links in logs | Not found. Links are only in rendered email HTML/text passed to provider; not logged. | `templates`, `delivery-log.ts` |
| Personal information | Recipients, subjects, and bodies are not logged. The dedupe fallback includes the recipient email in the key string (for example `membership-decision:approved:<email>`) and is sent to Resend as `Idempotency-Key`; app logs redact it, but the provider receives it in a header. Low privacy note; the provider already receives the recipient address in the request body. | `workflow-notifications.ts`, `providers/resend.ts` |
| Unsafe error messages | Not found. User-facing errors are generic and safe. Recovery request logs only `error.code`. Provider errors omit response body. | `actions/auth.ts`, `providers/resend.ts` |
| Accidental secret disclosure | Not found in source, logs, or Phase 2 report. Read-only hosted Auth config inspection returned the stored SMTP password; its value is not written in this report or the Phase 2 report. | hosted read-only inspection |
| Hosted password handling | The stored SMTP password is not verified by a real SMTP login. No real email was sent. | unverified |

---

## 4. Sender outcome correctness

| Outcome | `ok` | Trigger in current code | Provider called? | Caller handling | Verdict |
| --- | --- | --- | --- | --- | --- |
| `sent` | `true` | Provider returns `ok: true`. Includes `providerMessageId` (or `null` if response shape lacks id) and status code. | Yes | Notification returns `ok: true`, `outcome: "sent"`. | Correct |
| `disabled` | `true` | `EMAIL_DELIVERY_ENABLED !== "true"`, after recipient validation and before provider configuration. Includes `skipped: true` and fixed reason. | No | Notification returns `ok: true`, `skipped: true`, `outcome: "disabled"`. Membership actions ignore `skipped` (Medium gap); invitation path handles disabled separately. | Correct at sender level; caller surfacing incomplete |
| `configuration_missing` | `false` | Delivery enabled and `RESEND_API_KEY` or `EMAIL_FROM_ADDRESS` is empty. | No | Notification returns `ok: false`. Membership actions add warning note. | Correct |
| `provider_failure` | `false` | Provider HTTP error, network error, or timeout. Includes safe error, optional status code and error code. | Yes | Notification returns `ok: false`. Membership actions add warning note. | Correct |
| `invalid_configuration` | `false` | Invalid recipient, invalid sender or reply-to configuration, or missing/malformed/non-public site origin. | No | Notification returns `ok: false`. Membership actions add warning note. | Correct |

Key correctness conclusions:

- The previous defect D1 is fixed: enabled delivery with missing configuration returns `ok: false` and `configuration_missing`, not skipped success.
- Enabled delivery never reports success when configuration is invalid or the provider rejects or cannot be reached.
- Disabled delivery is explicit and distinct from failure at the sender result level (`ok: true`, `outcome: "disabled"`, `skipped: true`, reason).
- The only caller-level loss is that membership decision/revocation actions do not inform the admin when delivery is intentionally disabled (section 3.3).
- `workflow-notifications.ts` preserves the outcome for failures and disabled states in its return type, so remediation is small and local.

---

## 5. Security and privacy findings

| ID | Severity | Finding | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| S1 | Medium | Disabled delivery is reported to the admin as a plain success for membership decisions and revocations; `skipped`/`outcome` are not surfaced. In current production with `EMAIL_DELIVERY_ENABLED` unset, admins are not told that no member email was sent. | `workflow-notifications.ts:119-123`; `membership.ts:323-330`, `374-381` | If `notification.skipped`, add a clear note such as "Email delivery is disabled; no notification was sent." Keep the database decision intact. Add a test. |
| S2 | Low | Invitation-accepted notification failure is ignored by the action; only the delivery log records it. No admin alert exists for this event. | `auth.ts:191-195`; `workflow-notifications.ts:27-45` | Log already exists; consider an admin alert or protected admin record for enabled-mode failures. Do not roll back acceptance. |
| S3 | Low | `EmailMessage.replyTo` is not validated before it is sent as `reply_to`. No current caller sets it, so current risk is small. | `providers/resend.ts:52` | Validate `message.replyTo` with `isValidSenderAddress` in the sender or reject it in the adapter. Add a test. |
| S4 | Low | Email address regex is intentionally loose and accepts some malformed addresses and non-whitespace control characters. It rejects CR/LF and angle brackets, so SMTP header injection through the JSON API is not evident. | `application-sender.ts:84-112` | Tighten validation or document the accepted forms; add negative tests for control characters, consecutive dots, and trailing dots. |
| S5 | Low | Several integration tests assert source text with regex instead of behavior. They cannot catch broken composition wiring, wrong provider response mapping, or wrong caller mapping. | `email-templates.test.mjs:76-150` | Keep source guard tests, but add behavioral tests with injected dependencies or mocked `fetch`: Resend adapter success/error/timeout/redaction, workflow notification mapping for disabled vs failure, and composition wiring. |
| S6 | Info | `dedupeKey` fallback includes the recipient email and is sent to Resend as `Idempotency-Key`. App logs redact it. | `workflow-notifications.ts`, `providers/resend.ts` | Acceptable because Resend already receives the recipient. Optionally hash the fallback if minimizing provider-visible identifiers is desired. |
| S7 | Info | Read-only hosted inspection exposed the stored SMTP password to the review session. It was not written to any file or message. | `SUPABASE_GET_AUTH_CONFIG` read-only call | Keep secret out of reports, chat, source, and commits. Owner should rotate it if the session log is considered exposed. |

---

## 6. Test results

Commands were run in the current worktree on 20 December 2026.

| Command | Exact result | Exit code | Notes |
| --- | --- | --- | --- |
| `pnpm --filter web test` | 77 tests, 77 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo | 0 | Node 24; `MODULE_TYPELESS_PACKAGE_JSON` warnings are pre-existing. |
| `pnpm --filter web lint` | 0 errors, 3 warnings | 0 | Warnings are pre-existing `<img>` suggestions in `content-forms.tsx`, `media-library.tsx`, `media-picker.tsx`. |
| `pnpm --filter web typecheck` | `next typegen && tsc --noEmit` completed | 0 | No type errors. |
| `git diff --check` | Trailing whitespace in `packages/database/src/database.types.ts` lines 5, 38, 52, 66, 80, 134, 148, 162, 176, 343 | 2 | Pre-existing, unrelated, untouched. Because the new Phase 2 files are untracked, `git diff --check` does not inspect them; a separate check found no trailing whitespace in the new/changed email files, tests, templates, and Phase 2 report. |

### 6.1 What the tests prove

- `email-send-outcomes.test.mjs` (10 tests) imports the real `application-sender.ts` and exercises all five outcomes, provider success, provider rejection, network failure, invalid recipient, invalid sender configuration, invalid site origin, log field privacy, and address validation. These tests prove the sender decision logic, not the real Resend adapter or the server composition root.
- `email-templates.test.mjs` checks template structure, variables, absence of secrets/scripts/classes, local config template paths, provider separation, default-disabled flag, log redaction, notification dedupe keys, membership persistence ordering, and preview sandboxing. Several of these are source-text assertions rather than runtime tests.
- `invitation-email-flow.test.mjs`, `invitation-lifecycle.test.mjs`, `site-origin.test.mjs`, `request-origin.test.mjs`, and `invitation-reissue.test.mjs` cover auth-email flow selection, opt-in flag, callback routing and error messages, invitation cookie attributes, site origin, origin checks, and reissue cooldown. All pass.
- No real email was sent. No local Supabase/Auth/DB integration test ran. Vercel/Resend hosted configuration was not verified. No production build was run.

---

## 7. Supabase Auth and Resend configuration assessment

Read-only hosted Supabase Auth configuration was re-read on 20 December 2026 (about 18:13 UTC). No setting was changed.

### 7.1 Two independent delivery paths

| Path | Transport | Messages | Configuration owner | Monitoring | Assessment |
| --- | --- | --- | --- | --- | --- |
| 1. Supabase Auth email | Custom SMTP (`smtp.resend.com`, port 465, user `resend`, sender `no-reply@rcrudramatikathmandu.org.np`, sender name `Rotary Club of Rudramati Kathmandu`) | Invitation, invite reissue magic link, password recovery | Hosted Supabase Auth config plus repo templates/subjects | Supabase Auth logs and Resend SMTP logs, not inspected | Code separation proven. Delivery not tested. |
| 2. Direct application email | Resend API (`https://api.resend.com/emails`) | Invitation accepted, membership approved/declined/revoked, admin invitation-delivery-failure alert | Vercel production env (`EMAIL_DELIVERY_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, optional reply-to/admin addresses) plus hosted Resend domain | App structured `[email-delivery]` logs plus Resend API logs, not inspected | Code separation proven. Disabled by default. Env not verified. |

No code path sends the same message through both transports.

### 7.2 Hosted Supabase Auth values observed (read-only)

| Setting | Observed value | Assessment |
| --- | --- | --- |
| `site_url` | `https://rcrudramatikathmandu.org.np` | Correct |
| `uri_allow_list` | `""` (empty) | Works for current flows through the Site URL origin rule; explicit callback entries are not applied |
| `disable_signup` | `false` | Mismatch with invite-only product and local config `enable_signup=false` |
| `password_min_length` | `6` | Mismatch with app schemas/forms and local config (12) |
| `password_required_characters` | `null` | Matches local config |
| `password_hibp_enabled` | `false` | Optional hardening; not required |
| `mailer_autoconfirm` | `false` | Correct (email confirmation required) |
| `mailer_allow_unverified_email_sign_ins` | `false` | Correct |
| `refresh_token_rotation_enabled` | `true` | Correct |
| `mailer_secure_email_change_enabled` | `true` | Correct |
| `external_email_enabled` | `true` | Required for email/password auth |
| `external_anonymous_users_enabled` | `false` | Correct |
| SMTP host / port / user / sender / sender name | `smtp.resend.com` / `465` / `resend` / `no-reply@rcrudramatikathmandu.org.np` / `Rotary Club of Rudramati Kathmandu` | Correct |
| SMTP password | Non-empty value stored | Present; authentication unverified; value not repeated |
| Invite, magic-link, recovery template custom flags | All `false` | Hosted templates are still Supabase defaults |
| Invite, magic-link, recovery subject custom flags | All `false` | Hosted subjects are still defaults (`You've been invited`, `Your sign-in link`, `Reset your password`) |

### 7.3 DNS records independently checked

| Record | Observed | Status |
| --- | --- | --- |
| DKIM TXT `resend._domainkey.rcrudramatikathmandu.org.np` | Public key record present | Verified present |
| SPF return path CNAME `send.rcrudramatikathmandu.org.np` | `send.forge.rmta.net` | Verified present |
| SPF TXT `send.rcrudramatikathmandu.org.np` | `v=spf1 include:_spf.forge.rmta.net ~all` | Verified present |
| MX `send.rcrudramatikathmandu.org.np` | `10 feedback.forge.rmta.net` | Verified present |
| DMARC TXT `_dmarc.rcrudramatikathmandu.org.np` | No record returned | **Missing** |

Note: DKIM and SPF records belong to the Resend return-path subdomain (`send`), which is the expected Resend setup. Resend domain verification status itself could not be read.

### 7.4 Vercel and Resend tool access

- Vercel: `VERCEL_GET_PROJECTS` returned HTTP 403 with `invalidToken: true`. Production environment variables remain unverified.
- Resend: `RESEND_LIST_DOMAINS` returned HTTP 401 `restricted_api_key` ("This API key is restricted to only send emails") on both connected accounts (`resend_haine-ainoi`, `resend_wisen-navaho`). Domain verification status remains unverified.
- Live asset check: `https://rcrudramatikathmandu.org.np/brand/rotary-club-logo.jpg` returned HTTP 200, `image/jpeg`.

---

## 8. Production readiness checklist

Legend: **Verified** = observed directly during this review; **Unverified** = cannot be observed or not tested; **Missing** = confirmed absent; **Owner action** = needs the project owner; **Production approval** = needs explicit approval before any change.

| Item | Status | Evidence and required action |
| --- | --- | --- |
| Application delivery defect D1 | **Verified fixed** in code | `application-sender.ts`; 10 passing outcome tests. Not deployed. |
| Application code quality (tests/lint/typecheck) | **Verified** | 77 pass, lint exit 0, typecheck exit 0. |
| Hosted `site_url` | **Verified correct** | `https://rcrudramatikathmandu.org.np` in read-only Auth config. |
| Hosted signup policy | **Verified mismatch** | `disable_signup=false`. Needs **Production approval** to set `true`. |
| Hosted password minimum length | **Verified mismatch** | `password_min_length=6`; app requires 12. Needs **Production approval** to set `12`. |
| Auth redirect allowlist | **Verified empty** | Empty allowlist works through the Site URL origin rule for current callbacks. Explicit entries (`/auth/callback`, `/auth/callback*`) need **Production approval**. |
| Auth email templates and subjects | **Verified default** | All custom content/subject flags `false`. Branded repo files exist. Needs **Production approval** and **Owner action** to paste and save. |
| Custom SMTP fields | **Verified configured** | Host, port, user, sender, sender name correct; password stored. |
| Custom SMTP authentication | **Unverified** | No real SMTP login or email sent. Needs **Owner action** and controlled test after approval. |
| Resend domain verification | **Unverified** | Connected keys are send-only; `RESEND_LIST_DOMAINS` returns 401. Needs **Owner action** in Resend dashboard. |
| DKIM | **Verified present** | DNS TXT record observed. Does not by itself prove Resend verification status. |
| SPF | **Verified present** | Resend return-path CNAME, TXT, and MX observed on `send` subdomain. |
| DMARC | **Missing** | No TXT at `_dmarc`. Needs **Owner action** / **Production approval** to add monitoring record. |
| Vercel Production environment variables | **Unverified** | Vercel tool returns 403 `invalidToken`. Needs **Owner action** to verify variable names, scopes, and `NEXT_PUBLIC_SITE_URL`; do not print values. |
| Vercel Preview/local email flag safety | **Verified in code** | `EMAIL_DELIVERY_ENABLED` must be exactly `"true"`; no `NODE_ENV` shortcut; admin recipients empty when disabled. Production env value itself unverified. |
| Production callback/invitation links | **Verified in code and tests** | `getInvitationRedirectUrl` and recovery URL built from public HTTPS origin with encoded query. Raw hosted email link **Unverified** until controlled test (Supabase issue #2722). |
| Recovery email behavior | **Unverified end to end** | Code paths checked and tests pass; hosted delivery and raw link not tested. |
| Actual delivery and bounce handling | **Unverified / Missing monitoring** | No real email sent. Resend domain/log access not available. Bounce/complaint handling process not verified. Needs **Owner action**. |
| Direct application email enablement | **Verified default off in code** | Production env value unverified. Keep false/unset until controlled tests pass and separate **Production approval** is given. |
| Local Auth/DB integration tests | **Unverified** | Local Supabase at `127.0.0.1:54321` unavailable during review; no local integration test run. |
| Production build | **Unverified** | Not run during this review because the dev server uses `.next`. |
| Hosted Auth security changes applied | **Not applied** | No mutation was authorized. |
| Hosted templates applied | **Not applied** | No mutation was authorized. |
| DNS/DMARC applied | **Not applied** | No mutation was authorized. |
| Vercel/Resend changes applied | **Not applied** | No mutation was authorized. |

---

## 9. Required remediation with severity and evidence

### 9.1 Application code (before integration approval)

| ID | Severity | Required remediation | Evidence | Acceptance check |
| --- | --- | --- | --- | --- |
| R1 | **Medium** | Surface the `skipped`/`disabled` notification outcome in `decideMembershipAction` and `revokeMemberAction` with a safe note in the action message. Keep the database change intact. | `workflow-notifications.ts:119-123`; `app/actions/membership.ts:323-330`, `374-381` | Unit test or source/behavior test proves disabled delivery adds a note; enabled failure still adds existing warning note; sent adds no warning. |
| R2 | Low | Decide and implement handling for a failed `notifyInvitationAccepted` after acceptance: at minimum keep the safe log and add an admin alert path, or explicitly document why log-only is accepted. | `app/actions/auth.ts:191-195` | Acceptance still redirects and persists; failure is observable to an administrator or documented as accepted risk. |
| R3 | Low | Validate `message.replyTo` with `isValidSenderAddress` before the provider call, or reject unexpected `replyTo` values in the adapter. | `providers/resend.ts:52` | Test proves invalid `message.replyTo` returns `invalid_configuration` and makes no provider call. |
| R4 | Low | Tighten or document address validation; add negative tests for control characters, consecutive dots, trailing dots, and multiple `@` signs. | `application-sender.ts:84-112` | Tests cover invalid forms and header-breaking characters. |
| R5 | Low | Add behavioral tests for the Resend adapter (mocked `fetch`: success id, HTTP error, timeout, network failure, no secret in result/log) and for `workflow-notifications` outcome mapping (disabled vs failure vs sent). Keep existing source guards. | `providers/resend.ts`; `workflow-notifications.ts`; `email-templates.test.mjs:76-150` | New tests exercise runtime branches, not only source text. `pnpm --filter web test`, lint, and typecheck pass. |

### 9.2 Production and operations (approval-gated; not applied)

| ID | Severity | Required change | Evidence | Approval needed |
| --- | --- | --- | --- | --- |
| P1 | **High** | Set hosted `disable_signup=true`. | Hosted config `disable_signup=false`; invite-only product; local config `enable_signup=false`. | Production approval |
| P2 | **Medium** | Set hosted `password_min_length=12`. | Hosted `6`; app schemas/forms 12; local config 12. | Production approval |
| P3 | **Low** | Add explicit redirect allowlist entries `https://rcrudramatikathmandu.org.np/auth/callback` and `https://rcrudramatikathmandu.org.np/auth/callback*` after review (or record a decision to keep it empty). | Current allowlist empty; Site URL origin rule already accepts these URLs. | Production approval |
| P4 | **Medium** | Apply branded invite, magic-link, and recovery templates and the three subjects in hosted Supabase Auth. | Hosted custom content/subject flags all `false`; repo templates reviewed. | Production approval + owner action |
| P5 | **Medium** | Add DMARC TXT `_dmarc.rcrudramatikathmandu.org.np`: `v=DMARC1; p=none; rua=mailto:rotary.rudramati@gmail.com; adkim=r; aspf=r; fo=1`. | No DMARC record found. | Production approval + DNS owner action |
| P6 | **Medium** | Owner verifies Vercel Production variable names/scopes and Resend domain status/SMTP credential match. | Vercel 403 `invalidToken`; Resend 401 `restricted_api_key`. | Owner action |
| P7 | **Medium** | Run controlled tests and inspect the raw `redirect_to=` parameter in received Auth emails before clicking. Resolve Supabase issue #2722 finding. | Raw hosted email link not observed. | Production approval |
| P8 | **Medium** | Only after controlled tests pass, set `EMAIL_DELIVERY_ENABLED=true` in Production (never Preview), redeploy, and test one approved membership notification and one admin alert. | Production env value unverified; code default is disabled. | Separate Production approval |
| P9 | **High** | Do not commit/push until the owner approves the staged integration plan; resolve that all email module files are currently untracked. | `git status`; `git ls-files` returns 0 for Phase 2 files. | Owner approval |

---

## 10. Staged, approval-gated implementation plan

No step below was executed by this review.

### Stage 0 — Code remediation and review (no production change)

1. Owner reviews this report and the Phase 2 report.
2. Apply R1–R5 in the working tree, preserving all existing changes.
3. Run `pnpm --filter web test`, `pnpm --filter web lint`, `pnpm --filter web typecheck`, and a whitespace check on all changed/new files. Confirm 77+ tests pass and lint/typecheck exit 0.
4. Review the diff for only the intended files. Do not commit yet.

**Gate:** R1–R5 complete and checks pass.

### Stage 1 — Hosted Supabase Auth security (production approval required)

1. Set `disable_signup=true`.
2. Set `password_min_length=12`.
3. Re-read hosted Auth config. Confirm `site_url`, SMTP host/port/user/password-present/sender/sender name, `mailer_autoconfirm=false`, `refresh_token_rotation_enabled=true`, and `external_anonymous_users_enabled=false` are unchanged.
4. Confirm no SMTP credential is printed in any change request or report.

**Rollback:** `disable_signup=false`; `password_min_length=6`.

**Gate:** Hosted values read back as intended; SMTP and site URL unchanged.

### Stage 2 — Redirects and templates (production approval required)

1. Add the two production callback allowlist entries after review. Keep no localhost/preview entries in the hosted project.
2. Paste `supabase/templates/invite.html`, `magic_link.html`, and `recovery.html` into hosted Supabase Auth templates.
3. Save the three approved subjects.
4. Re-read hosted Auth config and confirm the three custom content flags and three custom subject flags are `true`.

**Rollback:** Restore empty allowlist; restore previous default templates and subjects. Do not alter SMTP.

**Gate:** Custom template/subject flags true; allowlist read back; app code unchanged.

### Stage 3 — DNS, Vercel, Resend owner checks (owner action; DNS production approval)

1. Add DMARC TXT record for monitoring only (`p=none`).
2. Owner verifies Vercel Production environment variable names and scopes without printing values. Confirm `EMAIL_DELIVERY_ENABLED` is false/unset, `NEXT_PUBLIC_SITE_URL` matches the production origin, and Resend/sender variables are set in Production only as intended.
3. Owner verifies Resend domain status and that the Supabase SMTP credential matches the active Resend SMTP credential. Do not paste credentials.
4. Confirm DKIM and SPF remain present; confirm DMARC appears via DNS lookup.

**Gate:** Owner signs off on Vercel and Resend status; DMARC present.

### Stage 4 — Controlled tests in production (production approval required; keep `EMAIL_DELIVERY_ENABLED` false/unset)

1. Password recovery for one approved test account: inspect raw email `redirect_to=https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery`; open link; confirm `/reset-password`; set a 12+ character password; confirm new login works and old password fails.
2. Invitation for one approved test address: inspect raw email `redirect_to=https://rcrudramatikathmandu.org.np/auth/callback?invitation=<token>`; open link; confirm `/accept-invitation`; accept with 12+ character password; confirm `/pending-approval`.
3. Reissue for a confirmed test account: confirm magic-link template, new token works, old token is rejected.
4. Expired/invalid link: confirm specific safe error message and no session.
5. Invalid request origin: confirm `/auth/complete-session` returns 403.
6. Corrupt or rejected session token: confirm 401 and safe message.
7. Confirm a pre-existing account with a shorter password can still sign in after `password_min_length=12`.
8. Confirm invitation creation while delivery is disabled shows the disabled delivery message and saves the invitation for later reissue.

**Rollback:** Stop; no production data deletion; restore previous hosted settings if a regression is found.

**Gate:** Every item passes, including raw-link verification of issue #2722.

### Stage 5 — Enable direct application email (separate Production approval)

1. Set `EMAIL_DELIVERY_ENABLED=true` in Vercel Production only, never Preview.
2. Deploy.
3. Send one approved membership decision notification and one admin invitation-failure alert to approved test recipients.
4. Verify app `[email-delivery]` logs: events `attempt` then `accepted`, no recipients/tokens/keys, and Resend logs show matching message id and idempotency key.
5. Test one provider failure case (for example controlled invalid recipient) and confirm safe warning behavior and no rollback.

**Rollback:** Set `EMAIL_DELIVERY_ENABLED=false` in Production immediately; redeploy if needed. This stops real sends without changing hosted Auth.

**Gate:** Approved test messages received and logs verified; no secret or PII leak.

### Stage 6 — Repository integration (owner approval required)

1. Stage only the approved files. Include the previously untracked `apps/web/lib/email/` module, email tests, templates, and reports as agreed.
2. Do not mix unrelated pending work (mobile, admin/content, calendar, database whitespace) into the email change set.
3. Commit and push only with explicit approval. Do not merge or close PR #3 without separate approval.

**Gate:** Owner approves commit/push scope and PR handling.

---

## 11. Final verdict

**APPROVE AFTER REMEDIATION**

Basis:

- **Accepted:** The core delivery defect is fixed. The five outcome states are correctly implemented in pure sender logic and compose safely in the server root. Enabled delivery does not report success on missing/invalid configuration or provider failure. Disabled delivery is explicit and distinct from failure. Secret-safe logging and origin checks are sound. All 77 tests, lint, and typecheck pass.
- **Required before integration approval:** Apply the Medium and Low application remediations R1–R5, especially surfacing disabled delivery to administrators for membership decisions/revocations and adding behavioral tests for the adapter and caller mapping.
- **Not approved for production email enablement:** Hosted settings (`disable_signup`, `password_min_length`), templates/subjects, redirect allowlist, DMARC, Vercel/Resend verification, raw-link verification, and controlled tests remain pending approval and evidence. `EMAIL_DELIVERY_ENABLED` must remain false/unset until Stage 5 approval.

No production mutation, commit, or push was made. This report is the only file created by this review.
