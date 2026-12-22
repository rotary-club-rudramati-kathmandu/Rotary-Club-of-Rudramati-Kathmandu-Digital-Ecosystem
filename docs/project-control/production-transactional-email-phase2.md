# Production Transactional Email — Phase 2 Targeted Remediation

**Project:** Rotary Club of Rudramati Kathmandu Digital Ecosystem
**Repository:** `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`
**Production domain:** `https://rcrudramatikathmandu.org.np`
**Supabase project:** `bgmekngdcyvgpryofxdx` (`rotary-digital-ecosystem`, `ACTIVE_HEALTHY`, `ap-southeast-1`)
**Date:** 20 December 2026
**Previous audit:** `docs/project-control/production-transactional-email-readiness.md` (preserved, not modified)

**Scope of this phase:** application-level email delivery fixes, regression tests, and preparation of authentication, redirect, security, and template changes for production review. **No production, hosted Supabase, DNS, Resend, or Vercel change was made. No email was sent. No commit or push was made.**

---

## 1. Executive summary

The delivery defect identified in the previous audit (D1) is fixed in application code. `sendApplicationEmail` now returns explicit, distinguishable delivery outcomes and never reports success when delivery is enabled but configuration is missing, invalid, or rejected by the provider. Callers map these outcomes correctly. Ten new focused regression tests cover every outcome and log-safety rules.

The previous audit report is unchanged. The existing working tree, branches, worktrees, and PR state were preserved. No reset, clean, stash, discard, or overwrite was used.

**Hosted configuration was read again (read-only) and is unchanged:**

- `site_url = https://rcrudramatikathmandu.org.np`
- `uri_allow_list = ""` (empty)
- `disable_signup = false`
- `password_min_length = 6`
- `password_required_characters = null`
- `mailer_autoconfirm = false`
- `refresh_token_rotation_enabled = true`
- SMTP host `smtp.resend.com`, port `465`, user `resend`, sender `no-reply@rcrudramatikathmandu.org.np`, sender name `Rotary Club of Rudramati Kathmandu`. A non-empty SMTP password is stored. The value is not repeated anywhere in this report.
- Hosted invite, magic-link, and recovery templates and subjects are still Supabase defaults (`custom_contents` flags all `false`).

**Application code status:** ready for controlled testing of the changed sender logic. **Production controlled email testing is not yet available** until the owner approves and applies the hosted Auth, template, redirect, DMARC, and Vercel/Resend verification items listed in section 8.

**Exact check results:**

- `pnpm --filter web test`: **77 tests, 77 pass, 0 fail**
- `pnpm --filter web lint`: **exit 0**, 0 errors, 3 pre-existing `<img>` warnings (`content-forms.tsx`, `media-library.tsx`, `media-picker.tsx`)
- `pnpm --filter web typecheck`: **exit 0**
- `git diff --check`: **exit 2**, only pre-existing trailing whitespace in `packages/database/src/database.types.ts` (lines 5, 38, 52, 66, 80, 134, 148, 162, 176, 343). The files changed in this phase have no trailing whitespace.
- Live check: `https://rcrudramatikathmandu.org.np/brand/rotary-club-logo.jpg` returned **HTTP 200**, `image/jpeg`.

---

## 2. Workstream 1 — Email delivery reliability

### 2.1 Defect fixed

Previous behavior in `apps/web/lib/email/send.ts`:

- If `RESEND_API_KEY` or `EMAIL_FROM_ADDRESS` was missing, `getConfiguredProvider()` returned `null`.
- The sender returned `{ ok: true, skipped: true }` even when `EMAIL_DELIVERY_ENABLED=true`.
- Callers treated `ok: true` as a successful notification. A misconfigured production sender silently suppressed emails.

### 2.2 New outcomes

`apps/web/lib/email/application-sender.ts` defines one explicit outcome type. `send.ts` is the server composition root. The pure module has no `server-only`, no Next.js path aliases, and no environment reads, so the exact decision logic is unit-tested directly.

| Outcome | `ok` | Meaning | When returned |
| --- | --- | --- | --- |
| `sent` | `true` | Provider accepted the message | Provider call succeeded; includes `providerMessageId` and status code |
| `disabled` | `true` | Delivery intentionally disabled | `EMAIL_DELIVERY_ENABLED` is not exactly `"true"`; `skipped: true` and an explicit reason |
| `configuration_missing` | `false` | Delivery enabled but required provider configuration missing | `RESEND_API_KEY` or `EMAIL_FROM_ADDRESS` is empty; no provider call |
| `invalid_configuration` | `false` | Invalid sender, recipient, reply-to, or site origin | Invalid `to`, invalid sender/reply-to format, or non-public/non-HTTPS site URL |
| `provider_failure` | `false` | Resend rejection, network error, or timeout | Provider returns `ok: false`; status and error code passed through |

Key behavior changes:

- `disabled` is checked before provider configuration, so a deliberately disabled environment never reports a configuration error.
- `configuration_missing` and `invalid_configuration` never call the provider and always return `ok: false`.
- `provider_failure` always returns `ok: false` with safe metadata.
- A successful provider response returns `ok: true` with `outcome: "sent"`.

### 2.3 Sender, recipient, and site validation

- Recipient (`to`): bare email address required; whitespace, angle brackets, and CR/LF are rejected.
- Sender (`EMAIL_FROM_ADDRESS`): accepts a bare address or `Display Name <address>`; CR/LF and malformed addresses are rejected.
- Reply-to (`EMAIL_REPLY_TO_ADDRESS`): validated with the same rules when present.
- Site origin: must parse and be a public HTTPS origin (existing guard preserved).
- Secrets are never included in returned errors.

### 2.4 Caller handling

- `apps/web/lib/email/workflow-notifications.ts`: `notify()` maps any `ok: false` result to `{ ok: false, error, outcome }`. Membership and invitation actions therefore show the existing safe warning note when an enabled notification fails. A `disabled` result maps to `ok: true, skipped: true` because delivery was intentionally off.
- Membership decisions still persist before notification and never roll back on failure.
- Admin alert recipients remain empty unless `EMAIL_DELIVERY_ENABLED=true`.
- `apps/web/lib/email/providers/resend.ts`: added `inspectResendConfiguration()` returning `configured`, `missing`, or `invalid`. `createResendProvider()` is retained and wraps the same inspection. Network timeout and error handling are unchanged.

### 2.5 Logging safety

`apps/web/lib/email/delivery-log.ts` logs only `templateId`, `event`, `provider`, `statusCode`, `errorCode`, and `"present"` markers for message id and dedupe key. It never logs recipient addresses, subjects, bodies, API keys, tokens, passwords, or environment values. New outcome failures log `errorCode` values `delivery_disabled`, `configuration_missing`, `invalid_configuration`, or the provider error code.

---

## 3. Workstream 2 — Authentication redirect correctness

### 3.1 Application-generated redirect URLs

| Flow | Code path | `redirectTo` value |
| --- | --- | --- |
| New invitation | `createInvitationAction` → `getInvitationRedirectUrl(token)` | `https://rcrudramatikathmandu.org.np/auth/callback?invitation=<base64url token>` |
| Reissued invitation (confirmed account) | `reissueInvitationAction` → `signInWithOtp`, `shouldCreateUser: false` | `https://rcrudramatikathmandu.org.np/auth/callback?invitation=<new token>` |
| Password recovery | `requestPasswordResetAction` | `https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery` |

`getSiteOrigin()` demands a public HTTPS origin in deployed production runtime. It rejects missing, malformed, HTTP, and loopback values.

### 3.2 Actual Supabase redirect validation behavior

Authoritative source: Supabase Auth (GoTrue) `internal/utilities/request.go`, `IsRedirectURLValid`. The helper first accepts any `redirectTo` whose scheme, host, and port match `site_url`, regardless of path or query. Only other origins are checked against `uri_allow_list` glob patterns. Matching excludes the URL fragment (`#...`). Separators for globbing are `.` and `/`; `*` matches non-separator characters and `**` matches any characters. Literal `?` in a pattern is a wildcard, not a query delimiter.

Supabase docs (`https://supabase.com/docs/guides/auth/redirect-urls`): if `redirectTo` is missing or not allowed, Supabase falls back to the site URL/root. The docs recommend exact redirect paths for production. They also recommend `{{ .ConfirmationURL }}`-style links and note `{{ .RedirectTo }}` where needed; this app uses `{{ .ConfirmationURL }}` and relies on Supabase's built-in verify endpoint to preserve `redirect_to`.

Consequences for this project:

- The current empty allowlist **does work** because both callbacks are on the production Site URL origin, which GoTrue accepts without consulting the allowlist.
- An empty allowlist is broad in intent: it relies only on the Site URL origin rule. It does not document the callback path and would stop accepting the callbacks if the Site URL were changed to a different origin without updating the allowlist.
- Exact entries without a query pattern do not match URLs that carry `?invitation=...` or `?flow=recovery` when the allowlist is consulted (glob is over the whole URL, excluding fragment).

### 3.3 Minimum safe production redirect allowlist (proposed, not applied)

Keep `site_url = https://rcrudramatikathmandu.org.np`. Set `uri_allow_list` to these two entries only:

```text
https://rcrudramatikathmandu.org.np/auth/callback
https://rcrudramatikathmandu.org.np/auth/callback*
```

Why these two:

- The first matches the bare callback path.
- The second matches the callback with query strings. The separator characters are only `.` and `/`; the invitation token is base64url (`A-Z`, `a-z`, `0-9`, `-`, `_`) and `?flow=recovery` contains no `.` or `/`, so the `*` suffix covers both `?invitation=<token>` and `?flow=recovery`.
- No wildcard for localhost, Vercel Preview, or other hosts is added to the hosted project. The hosted allowlist is shared across all environments and would widen production redirect destinations.
- Local development keeps its own localhost entries in `supabase/config.jsonc`; those are not part of hosted production configuration.

**Rollback:** set `uri_allow_list` back to empty. The two callbacks continue to work through the Site URL origin rule.

**Future external redirect:** if an external callback host is ever required, add an exact scheme/host/port entry plus its path. Do not use broad `**` or domain-suffix wildcards.

### 3.4 Flow checks against application code

| Requirement | Finding | Evidence |
| --- | --- | --- |
| Invitation callback | `redirectTo` includes `/auth/callback?invitation=<token>`. Supabase verify appends session tokens in the fragment. `callback-client.tsx` reads query and hash before cleaning the URL, then POSTs both to `/auth/complete-session`. Invitation token is validated against the signed-in account and saved in an HttpOnly cookie scoped to `/accept-invitation`. | `invitation-token.ts`, `callback-client.tsx`, `complete-session/route.ts`, tests |
| Password recovery callback | `redirectTo` includes `/auth/callback?flow=recovery`. Callback keeps `flow=recovery`, posts tokens, routes to `/reset-password`, which requires a valid session and enforces 12+ character passwords. | `actions/auth.ts`, `auth-callback.ts`, tests |
| Query parameter preservation | Application builds URLs with `URL.searchParams`, so the query is encoded correctly. Callback reads `flow` and `invitation` before history cleanup. Supabase preserves the `redirect_to` query and appends tokens as a fragment. **Real-email verification is still needed** because of open Supabase issue #2722 (see 3.5). | code; controlled test case needed |
| Invalid redirect origin | Application origin guard rejects non-public/non-HTTPS site URLs. `/auth/complete-session` rejects untrusted `Origin` headers with HTTP 403. Supabase falls back to Site URL for disallowed `redirectTo`; the production Site URL is the correct public origin. | `site-origin.ts`, `invitation-token.ts`, `request-origin.ts`, `complete-session/route.ts` |
| Expired or invalid tokens | Callback reads `error_code` / `error` from hash or query and shows a specific message for `otp_expired`, `access_denied`, `invalid_request`; otherwise a generic safe message. Corrupt or expired access/refresh tokens fail in `/auth/complete-session` with HTTP 401 and a safe message. | `auth-callback.ts`, `complete-session/route.ts`, existing tests |
| Session completion errors | Timeout at 20 seconds shows a connection message. Non-OK responses show the server's safe message. Implicit tokens are verified on a transient client before the browser session is replaced. | `callback-client.tsx`, `complete-session/route.ts` |
| Fallback behavior | If a link lacks tokens and has no readable session, `/auth/complete-session` returns 401 asking the user to reopen the email link. If Supabase rejects the requested redirect, it falls back to the Site URL root; the root page does not consume auth fragments, so the raw email link must be checked in controlled tests. | `complete-session/route.ts`; controlled test case |

### 3.5 Open external risk: Supabase issue #2722

The previous audit noted open, unconfirmed Supabase issue #2722: `{{ .ConfirmationURL }}` may drop the redirect path/query and fall back to the Site URL root. The app uses supabase-js methods that pass the redirect parameter separately (`inviteUserByEmail`, `signInWithOtp`, `resetPasswordForEmail`), so the suspected REST-body misuse does not apply. Yet the behavior cannot be ruled out for the hosted Auth version without observing a real email. This remains a controlled-test gate: inspect the raw `redirect_to=` parameter in the received email before clicking. Expect `/auth/callback?invitation=...` or `/auth/callback?flow=recovery`.

### 3.6 Exact production URL configuration (proposed)

```text
Site URL:
https://rcrudramatikathmandu.org.np

Redirect URLs (one per line in the dashboard):
https://rcrudramatikathmandu.org.np/auth/callback
https://rcrudramatikathmandu.org.np/auth/callback*
```

No hosted URL configuration was changed in this phase.

---

## 4. Workstream 3 — Authentication security

### 4.1 Hosted values observed (read-only)

| Setting | Hosted value | Local config | Assessment |
| --- | --- | --- | --- |
| `disable_signup` | `false` | `enable_signup = false` | **Mismatch.** Public signup is open on hosted. |
| `password_min_length` | `6` | `minimum_password_length = 12` | **Mismatch.** Hosted accepts 6-character passwords. |
| `password_required_characters` | `null` | `""` | Consistent: no extra character-class rule. |
| `password_hibp_enabled` | `false` | not set | Optional hardening; not required. |
| `mailer_autoconfirm` | `false` | `enable_confirmations = true` | Correct: email confirmation required. |
| `refresh_token_rotation_enabled` | `true` | `true` | Correct. |
| `mailer_secure_email_change_enabled` | `true` | `double_confirm_changes = true` | Correct. |
| `external_anonymous_users_enabled` | `false` | `enable_anonymous_sign_ins = false` | Correct. |

### 4.2 Is `disable_signup=true` compatible with administrator-created invitations?

**Yes.** Supabase Auth (GoTrue) treats `disable_signup` as blocking self-service signup only. The Auth project README states: "When signup is disabled the only way to create new users is through invites." `inviteUserByEmail` is an admin API action and does not read the signup setting. `signInWithOtp` with `shouldCreateUser: false` signs in an existing confirmed user and never creates an account. `resetPasswordForEmail` works for existing users. `signInWithPassword` works for existing users.

Application flows checked:

| Flow | Path | Compatible with `disable_signup=true`? |
| --- | --- | --- |
| Invitation creation | `createInvitationAction` → `prepareInvitationDelivery` → `inviteUserByEmail` (admin, service role) | Yes, admin invite creates the unconfirmed user |
| Invitation reissue (confirmed account) | `signInWithOtp({ emailRedirectTo, shouldCreateUser: false })` | Yes, existing user sign-in only |
| Invitation acceptance | Invitation session → `updateUser(password)` → `accept_membership_invitation` RPC | Yes |
| Existing member login | `signInWithPassword` | Yes, existing users still sign in |
| Password recovery | `resetPasswordForEmail` → recovery session → `updateUser(password)` | Yes, existing user only |

Unconfirmed-account reissues remain blocked for manual review (`prepareInvitationDelivery` returns `flow: null`). No account is deleted on failure.

### 4.3 Password validation

- Shared schemas: `acceptInvitationSchema` and `resetPasswordSchema` require 12–128 characters and matching confirmation (`packages/shared/src/schemas/membership.ts`).
- Forms: invitation and password-recovery forms set `minLength={12}`.
- `loginSchema` requires only a non-empty password so existing users can still sign in. It does not block legacy shorter passwords.
- Hosted `password_min_length=6` is weaker than the application form/schema rule. Raising it to 12 aligns the Auth service with the application and protects any future non-form password path.
- Raising `password_min_length` does not invalidate existing passwords. Existing accounts keep signing in. New password sets/updates must meet 12 characters. Confirm during controlled testing that a pre-existing shorter-password account can still sign in; do not force a mass password reset.
- `password_required_characters` should remain `null` to match local configuration. Separate character-class rules are not used by the app.

### 4.4 Exact hosted Auth configuration changes (proposed, not applied)

| Field | Current | Proposed | Reason |
| --- | --- | --- | --- |
| `disable_signup` | `false` | `true` | Invite-only product; blocks public self-service account creation |
| `password_min_length` | `6` | `12` | Matches shared schemas, forms, and local config |
| `uri_allow_list` | `""` | `https://rcrudramatikathmandu.org.np/auth/callback,https://rcrudramatikathmandu.org.np/auth/callback*` | Explicit production callback allowlist (section 3.3) |

Keep unchanged: `site_url`, SMTP host/port/user/password/sender, `mailer_autoconfirm=false`, `refresh_token_rotation_enabled=true`, `password_required_characters=null`, `external_email_enabled=true`.

Rollback:

| Field | Rollback value | Effect |
| --- | --- | --- |
| `disable_signup` | `false` | Re-opens public signup |
| `password_min_length` | `6` | Restores previous minimum |
| `uri_allow_list` | empty | Callbacks still work through the Site URL origin rule |

Do not include SMTP credentials in any change request. Do not change SMTP settings in this rollout.

---

## 5. Workstream 4 — Branded email templates

Reviewed files:

- `supabase/templates/invite.html`
- `supabase/templates/magic_link.html`
- `supabase/templates/recovery.html`

These files are prepared in the repository. **Hosted templates were not changed** and remain Supabase defaults.

### 5.1 Review results

| Check | Result |
| --- | --- |
| Supabase variables | All three use only `{{ .ConfirmationURL }}` and `{{ .SiteURL }}`. Both are supported template variables for invite, magic link, and recovery. `ConfirmationURL` is preserved in the primary button and the copyable link. `SiteURL` is used for the logo and website link. No unsupported or risky variables are used. |
| Assets | Logo is `{{ .SiteURL }}/brand/rotary-club-logo.jpg`, the real club logo. Production URL returned HTTP 200 with `image/jpeg` on 20 December 2026. No external fonts, scripts, or stylesheets. |
| Links | Primary CTA and fallback link use `{{ .ConfirmationURL }}`. Footer uses `mailto:rotary.rudramati@gmail.com` (verified published contact) and `{{ .SiteURL }}`. No localhost or placeholder links. |
| Branding | Navy header `#082447`, gold accent `#f7a81b`, royal blue `#17458f`, white card, official club name and location, consistent with `apps/web/lib/email/brand.ts` tokens. |
| Mobile responsiveness | Fluid outer table `width="100%"`, centered card `max-width:640px`, 12px outer gutters, inline styles, `meta viewport`, image dimensions set, `word-break:break-word` on long links. No CSS classes or media queries required. |
| Email-client safety | Presentational tables with `role="presentation"`, inline styles, no `<script>`, no `<link>`, no class-based styling, light color scheme meta tags. |
| Secrets and privacy | No credentials, tokens other than Supabase's own template variable, env var names, or sensitive account data. Invitation/recovery content does not reveal membership data beyond the message context. |
| Subjects | Match `supabase/config.jsonc` and the previous audit proposal: invite `Invitation to the Rotary Club of Rudramati Kathmandu member area`; magic link `Your Rotary Club member area link`; recovery `Reset your Rotary Club of Rudramati Kathmandu password`. |
| Current hosted state | Hosted subjects and templates are still Supabase defaults (`custom_contents` flags all `false`). The branded files must be applied after approval. |

### 5.2 Notes

- Email-safe typography (Arial/Helvetica body, Georgia headings) is retained. The previous audit suggested optionally adding `'Open Sans'` to the font stack; it was not added because no webfont is embedded and system font fallbacks are more reliable in email clients.
- Before applying, the owner should review the three files once more and paste the complete HTML into Supabase Dashboard → Authentication → Email Templates, together with the subjects above.
- After applying, send one controlled invite and one controlled recovery to an approved test address and verify the logo renders and the raw link contains the expected callback path.

### 5.3 Hosted template application (requires approval, not applied)

| Template | Subject | Content source |
| --- | --- | --- |
| Invite | `Invitation to the Rotary Club of Rudramati Kathmandu member area` | `supabase/templates/invite.html` |
| Magic link | `Your Rotary Club member area link` | `supabase/templates/magic_link.html` |
| Recovery | `Reset your Rotary Club of Rudramati Kathmandu password` | `supabase/templates/recovery.html` |

Rollback: restore the previous default templates and subjects recorded in the read-only config: invite subject `You've been invited`, magic-link subject `Your sign-in link`, recovery subject `Reset your password`, with the default Supabase body HTML. Do not alter SMTP settings during rollback.

---

## 6. Workstream 5 — Test and regression validation

### 6.1 Commands run

| Command | Result | Evidence |
| --- | --- | --- |
| `pnpm --filter web test` | **77 tests, 77 pass, 0 fail**, exit 0 | Full `node --test tests/*.test.mjs` run |
| `pnpm --filter web lint` | Exit 0; 0 errors; 3 warnings | Pre-existing `<img>` warnings in `content-forms.tsx`, `media-library.tsx`, `media-picker.tsx` |
| `pnpm --filter web typecheck` | Exit 0 | `next typegen && tsc --noEmit` |
| `git diff --check` | Exit 2 | Only pre-existing trailing whitespace in `packages/database/src/database.types.ts` (10 lines listed in section 1). None of the files changed in this phase have trailing whitespace. |

### 6.2 New regression tests

File: `apps/web/tests/email-send-outcomes.test.mjs` (10 tests):

1. Disabled delivery returns explicit `disabled` outcome, makes no provider call.
2. Successful delivery returns `sent` outcome with provider message id.
3. Enabled delivery with missing provider configuration returns `configuration_missing` and does not report success.
4. Provider rejection returns `provider_failure` with status and error code.
5. Provider network/timeout failure returns `provider_failure`.
6. Invalid recipient returns `invalid_configuration` before provider lookup.
7. Invalid sender/reply-to configuration returns `invalid_configuration`.
8. Invalid or non-public site origin returns `invalid_configuration`.
9. Delivery events never include recipient, subject, body, API key, password, or token fields.
10. Sender and recipient validation accepts only safe address forms, including rejection of header-injection characters.

Updated tests in `apps/web/tests/email-templates.test.mjs`:

- Provider composition now asserts `inspectResendConfiguration` in the orchestrator and adapter.
- Disabled/missing/invalid/provider-failure outcomes are asserted in source.
- Delivery-log redaction of message id and dedupe key is asserted.
- Existing template, preview, notification, and membership-order assertions remain in place.

### 6.3 Relevant existing tests (all passing)

- `email-templates.test.mjs` — template shell, variables, secrets, config references, provider separation, preview safety.
- `invitation-email-flow.test.mjs` — opt-in flag, invite/magic-link flows, callback routing, expired/invalid link messages, recovery routing.
- `invitation-lifecycle.test.mjs` — invitation preparation decisions, cookie attributes, link errors.
- `site-origin.test.mjs` — public HTTPS and loopback rules.
- `request-origin.test.mjs` — complete-session origin checks.
- `invitation-reissue.test.mjs` — reissue cooldown behavior.
- Other existing admin/content/calendar tests — unaffected and passing.

### 6.4 Not run / not verified

- No real email was sent. SMTP authentication, Resend domain status, and real delivery were not verified.
- No production build was run (dev server uses `.next`).
- Local Supabase at `127.0.0.1:54321` was not available, so no local Auth/DB integration test ran.
- Hosted controlled email tests (invite, reissue, recovery, membership notifications) are not executed in this phase.
- Vercel environment variables remain uninspected (`403 invalidToken` from the connected Vercel tool).
- Resend domain/key metadata remain uninspected (`401 restricted_api_key` on both connected accounts).

---

## 7. Files changed in this phase

Application code:

- `apps/web/lib/email/application-sender.ts` (new) — pure delivery outcome logic, validation, explicit outcomes.
- `apps/web/lib/email/send.ts` — thin server composition root using the new outcome logic and `inspectResendConfiguration`.
- `apps/web/lib/email/providers/resend.ts` — configuration inspection distinguishing missing vs invalid sender/reply-to; existing timeout/error behavior retained.
- `apps/web/lib/email/workflow-notifications.ts` — caller maps explicit outcomes; failure vs intentional disabled handled correctly.

Tests:

- `apps/web/tests/email-send-outcomes.test.mjs` (new) — 10 regression tests.
- `apps/web/tests/email-templates.test.mjs` — updated source assertions for new outcome model and log redaction.

Report:

- `docs/project-control/production-transactional-email-phase2.md` (new) — this report.

Unchanged by this phase (preserved as found):

- `docs/project-control/production-transactional-email-readiness.md` (existing audit report, untouched).
- All existing modified/untracked repository work, including earlier calendar work and template files.
- No changes to public website, hosted Supabase, hosted templates, DNS, Resend, Vercel, or database.

No commit, push, merge, reset, clean, stash, discard, or deployment was performed.

---

## 8. Remaining blockers and production changes requiring approval

### 8.1 Blockers before controlled production email testing

1. Hosted Auth security mismatch: `disable_signup=false` (public signup open) and `password_min_length=6`.
2. Hosted Auth templates and subjects are Supabase defaults, not the branded templates.
3. Hosted `uri_allow_list` is empty; proposed explicit production callback entries are not applied.
4. DMARC record `_dmarc.rcrudramatikathmandu.org.np` is missing.
5. Vercel Production environment variables could not be inspected (`403 invalidToken`). The owner must verify names, scopes, and `NEXT_PUBLIC_SITE_URL` consistency without printing values.
6. Resend dashboard domain verification and SMTP credential activity could not be read (send-only key returns `401 restricted_api_key`). The owner must confirm the domain is Verified and the Supabase SMTP password matches the active Resend SMTP credential. Do not paste the credential into chat, reports, or source.
7. Real SMTP authentication and real delivery are unverified.
8. Supabase issue #2722 cannot be ruled out without inspecting a real email's raw `redirect_to=` parameter.
9. `EMAIL_DELIVERY_ENABLED` must stay false/unset in Production and Preview until controlled tests pass and a separate approval enables it.
10. Local Supabase was unavailable; local integration tests for Auth/DB flows were not run.

### 8.2 Production changes requiring explicit approval (not applied)

| Change | Exact change | Rollback |
| --- | --- | --- |
| Supabase Auth security | `disable_signup=true`; `password_min_length=12` | `disable_signup=false`; `password_min_length=6` |
| Supabase redirect allowlist | `uri_allow_list=https://rcrudramatikathmandu.org.np/auth/callback,https://rcrudramatikathmandu.org.np/auth/callback*` | Restore empty allowlist |
| Supabase templates | Apply `supabase/templates/invite.html`, `magic_link.html`, `recovery.html` and the three subjects in section 5.3 | Restore previous default templates and subjects |
| DNS | Add TXT `_dmarc.rcrudramatikathmandu.org.np` = `v=DMARC1; p=none; rua=mailto:rotary.rudramati@gmail.com; adkim=r; aspf=r; fo=1` | Remove the TXT record |
| Vercel environment | Verify all Production variables; keep `EMAIL_DELIVERY_ENABLED` false; set `true` only after controlled tests pass | Restore previous values; set `EMAIL_DELIVERY_ENABLED=false` to stop real sends immediately |
| Resend | Owner verifies domain status and SMTP credential match; no key rotation or DNS change in this phase | No change to roll back unless the owner rotates credentials |

Keep unchanged: SMTP host/port/user/password/sender, `site_url`, `mailer_autoconfirm=false`, refresh token rotation, password character requirements.

### 8.3 Controlled test sequence after approval

1. Apply Auth security and redirect changes; re-read hosted config to confirm SMTP and `site_url` unchanged.
2. Apply branded templates and subjects; confirm hosted custom template flags are true.
3. Owner verifies Vercel Production variables and Resend domain/SMTP credential.
4. Add DMARC monitoring record.
5. Run approved controlled tests with `EMAIL_DELIVERY_ENABLED` still false where possible:
   - Password recovery request for an approved test account; inspect raw email `redirect_to=https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery`; open link; confirm `/reset-password`; set a 12+ character password; confirm new login works and old password fails.
   - Invitation creation for an approved test address; inspect raw email `redirect_to=.../auth/callback?invitation=<token>`; open link; confirm `/accept-invitation`; accept with 12+ password; confirm pending state.
   - Reissue for the confirmed test account; confirm magic-link template and new invitation token; old token rejected.
   - Expired/invalid link: confirm specific safe error messages and no session.
   - Invalid redirect origin: confirm `/auth/complete-session` returns 403.
   - Session completion failure: corrupt token returns 401 and safe message.
   - Confirm a pre-existing account with a shorter password can still sign in.
6. Only after all pass: approve `EMAIL_DELIVERY_ENABLED=true` in Production (not Preview), redeploy, and send one approved membership decision notification plus one admin failure alert test; verify Resend delivery logs and idempotency keys.

---

## 9. Readiness statement

- **Application layer:** ready for controlled testing. The delivery defect is fixed, outcomes are explicit, callers handle them, logging is secret-safe, and all 77 tests, lint, and typecheck pass.
- **Production controlled email testing:** not ready to start until the owner approves and applies the hosted Auth security, redirect, template, and DMARC changes and verifies Vercel and Resend status. No production change was made in this phase.
- **Production email enablement (`EMAIL_DELIVERY_ENABLED=true`):** not ready. Requires successful controlled tests, real-email verification of the raw callback link (issue #2722), and separate approval.
- **Production verdict for this phase:** `PARTIALLY CONFIGURED — REMEDIATION REQUIRED` remains accurate for the deployed system until the approved hosted changes are applied and controlled tests pass.

Stop point reached: no production changes, commit, push, or deployment were performed.
