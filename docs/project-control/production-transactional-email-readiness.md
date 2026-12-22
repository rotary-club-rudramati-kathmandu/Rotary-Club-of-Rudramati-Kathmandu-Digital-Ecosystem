# Production Transactional Email Readiness Audit

**Project:** Rotary Club of Rudramati Kathmandu Digital Ecosystem
**Repository:** `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`
**Production domain:** `https://rcrudramatikathmandu.org.np`
**Supabase project:** `rotary-digital-ecosystem` (`bgmekngdcyvgpryofxdx`, region `ap-southeast-1`, status `ACTIVE_HEALTHY`)
**Email provider:** Resend (`smtp.resend.com` for Supabase Auth; `https://api.resend.com/emails` for application notifications)
**Audit date:** 20 December 2026
**Audit mode:** Read-only inspection of production, local checks, and report creation. No production settings, templates, DNS, Vercel variables, code, or database objects were changed by this audit.

---

## 1. Executive summary

The transactional email system has two independent delivery paths and both are present in the code:

1. **Supabase Auth SMTP (Resend SMTP)** sends invitation, invitation-reissue magic link, and password-recovery emails. Hosted SMTP fields are saved with the correct host, port, username, sender address, and sender name. A non-empty SMTP password is stored.
2. **Direct Resend API** sends application workflow notifications (invitation accepted, membership decision, revocation, and admin invitation-delivery-failure alerts). This path is server-only and requires `EMAIL_DELIVERY_ENABLED=true` plus Resend and sender environment variables.

The hosted Site URL is `https://rcrudramatikathmandu.org.np` (verified again by reading hosted Auth config). The redirect allowlist is empty; this is correct for the two production flows because Supabase accepts any path on the Site URL origin, including the query parameters used by invitation and recovery links. An exact allowlist entry without query parameters would not match those links.

The system is **not yet ready for production email enablement**. Several items need approval or remediation:

- Hosted `disable_signup` is `false`; the product is invite-only and local config sets `enable_signup=false`.
- Hosted `password_min_length` is `6`; the application, forms, tests, and local config enforce `12`.
- Hosted Auth templates are the default Supabase templates, not the branded templates in `supabase/templates/`.
- DMARC is missing.
- Vercel environment variables could not be inspected (`403 invalidToken`).
- Resend domain verification could not be independently read because the connected key is send-only (`401 restricted_api_key`). DNS records for DKIM and SPF are present. Domain verification is therefore **not independently confirmed**.
- The saved Supabase SMTP password has not been tested with a real SMTP authentication. No email was sent.
- One medium-severity observability defect exists in `apps/web/lib/email/send.ts`: when `EMAIL_DELIVERY_ENABLED=true` but provider credentials are missing, the sender reports success with `skipped: true` instead of failure.
- A reported Supabase issue (#2722, open, unconfirmed cause) says `{{ .ConfirmationURL }}` can drop the redirect path/query and fall back to the Site URL root. If it affects this hosted version, invitation and recovery links would open the home page. This must be checked in the controlled tests using the raw email link.

**Local verification:** `pnpm --filter web test` passed 66 tests (0 failures), ESLint passed with 0 errors and 3 pre-existing `<img>` warnings, TypeScript typecheck passed, production logo and site URLs returned HTTP 200. `git diff --check` failed only on pre-existing trailing whitespace in `packages/database/src/database.types.ts`.

**Final verdict:** **PARTIALLY CONFIGURED — REMEDIATION REQUIRED** (see section 14).

---

## 2. Verified architecture

### 2.1 Repository state observed

- Branch: `feat/phase-2-public-website`, HEAD `695c341`.
- Existing work is preserved: 45 tracked files are modified and many files/directories are untracked. Several extra linked worktrees exist under `/private/tmp/...` and `.codebuddy/worktrees/...`.
- The audit created only this report file. It did not commit, push, reset, clean, stash, or modify existing work.
- Two audit-prompt path names did not exist as written:
  - `apps/web/lib/invitation-release.ts` does not exist. The actual helper is `apps/web/lib/invitation-reissue.ts` (`deliverInvitationAfterReissue`).
  - `apps/web/lib/public-site.ts` exists and is used for optional metadata site URL parsing.

### 2.2 Email flow diagram

```
ADMIN CREATES / REISSUES INVITATION
  apps/web/app/actions/membership.ts
    -> creates/reissues invitation row (token hash only in DB)
    -> prepareInvitationDelivery() [invitation-email.ts]
         unknown email ............ Supabase Auth admin.inviteUserByEmail
         confirmed account ........ Supabase Auth signInWithOtp (shouldCreateUser:false)
         unconfirmed account ...... blocked for manual review
    -> deliverInvitation() [invitations.ts]
         requires EMAIL_DELIVERY_ENABLED=true
         sends via Supabase Auth SMTP (Resend SMTP)   <-- PATH 1
    -> redirectTo = https://rcrudramatikathmandu.org.np/auth/callback?invitation=<token>
    -> on failure: set_invitation_delivery_status(false) + admin alert via Resend API  <-- PATH 2

INVITED USER OPENS EMAIL LINK
  Supabase /auth/v1/verify?token=...&type=invite|magiclink&redirect_to=<callback?invitation=...>
    -> redirects to /auth/callback?invitation=<token>#access_token=...&refresh_token=...&type=...
    -> callback-client.tsx reads invitation, flow, code, fragment; POST /auth/complete-session
    -> route verifies user, email confirmation, invitation token hash against DB, sets HttpOnly
       session cookie and HttpOnly rotary_invitation cookie (path /accept-invitation)
    -> router.replace("/accept-invitation")
    -> acceptInvitationAction: validate fields + password >= 12, updateUser(password),
       accept_membership_invitation RPC, then notifyInvitationAccepted via Resend API  <-- PATH 2
    -> redirect /pending-approval

USER REQUESTS PASSWORD RECOVERY
  /forgot-password -> requestPasswordResetAction
    -> supabase.auth.resetPasswordForEmail with redirectTo
       https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery
    -> Supabase Auth SMTP sends recovery email                 <-- PATH 1
    -> user opens link -> /auth/callback?flow=recovery#...type=recovery
    -> complete-session -> router.replace("/reset-password")
    -> resetPasswordAction: validate password >= 12, updateUser(password), redirect /login?passwordUpdated=1

MEMBERSHIP DECISIONS / REVOCATION
  decideMembershipAction / revokeMemberAction
    -> decide_membership RPC persists first
    -> notifyMembershipDecision via Resend API (after commit)  <-- PATH 2
    -> failure is surfaced in action message, never rolls back the decision

ADMIN INVITATION FAILURE ALERT
  createInvitationAction / reissueInvitationAction
    -> getAdminNotificationRecipients() (empty unless EMAIL_DELIVERY_ENABLED=true)
    -> notifyInvitationDeliveryFailure via Resend API          <-- PATH 2
```

### 2.3 Entry points and routing

| Event | Sender | App entry point | Link / destination |
| --- | --- | --- | --- |
| New invitation | Supabase Auth invite email via SMTP | `createInvitationAction` → `deliverInvitation` | `/auth/callback?invitation=<token>` → `/accept-invitation` |
| Reissue to confirmed user | Supabase Auth magic link via SMTP (`signInWithOtp`, `shouldCreateUser:false`) | `reissueInvitationAction` | `/auth/callback?invitation=<token>` → `/accept-invitation` |
| Password recovery | Supabase Auth recovery email via SMTP | `requestPasswordResetAction` | `/auth/callback?flow=recovery` → `/reset-password` |
| Invitation accepted | Resend API | `acceptInvitationAction` → `notifyInvitationAccepted` | link to `/pending-approval` |
| Membership approved | Resend API | `decideMembershipAction` → `notifyMembershipDecision("approved")` | link to `/login` |
| Membership rejected | Resend API | `decideMembershipAction` → `notifyMembershipDecision("rejected")` | link to `/contact` |
| Membership revoked | Resend API | `revokeMemberAction` → `notifyMembershipDecision("revoked")` | link to `/contact` |
| Admin invitation failure alert | Resend API | `createInvitationAction` / `reissueInvitationAction` → `alertAdminsInvitationFailure` | link to `/admin/members` |

No Supabase Auth message is sent through the application Resend API. No application notification is sent through Supabase SMTP. There is no double-send path.

### 2.4 Environment variables read by code (verified by search)

Server/runtime code reads: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO_ADDRESS`, `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`, `EMAIL_DELIVERY_ENABLED`, `EMAIL_PREVIEWS_ENABLED`, `SUPER_ADMIN_BOOTSTRAP_TOKEN`, and `NODE_ENV` (framework and cookie/crypto behavior). No other email-related variable is read.

Local `apps/web/.env.local` has only local Supabase values and does not contain email credentials. This local file is not production configuration.

---

## 3. Actual production configuration status

Verified by reading hosted Supabase Auth config on 20 December 2026 (secrets excluded from this report).

| Area | Setting | Observed value | Status |
| --- | --- | --- | --- |
| Supabase Auth URL | `site_url` | `https://rcrudramatikathmandu.org.np` | Correct |
| Supabase Auth URL | `uri_allow_list` | empty | Correct for current flows (see section 6) |
| Supabase Auth SMTP | `smtp_host` | `smtp.resend.com` | Correct |
| Supabase Auth SMTP | `smtp_port` | `465` | Correct |
| Supabase Auth SMTP | `smtp_user` | `resend` | Correct |
| Supabase Auth SMTP | `smtp_pass` | present, non-empty | Saved; not verified by SMTP login |
| Supabase Auth SMTP | `smtp_admin_email` | `no-reply@rcrudramatikathmandu.org.np` | Correct sender address |
| Supabase Auth SMTP | `smtp_sender_name` | `Rotary Club of Rudramati Kathmandu` | Correct |
| Supabase Auth security | `disable_signup` | `false` | **Mismatch** (intended invite-only) |
| Supabase Auth security | `password_min_length` | `6` | **Mismatch** (app requires 12) |
| Supabase Auth security | `password_required_characters` | `null` | Matches local config |
| Supabase Auth security | `password_hibp_enabled` | `false` | Not required; optional hardening |
| Supabase Auth security | `mailer_autoconfirm` | `false` | Correct (email confirmation required) |
| Supabase Auth security | `mailer_allow_unverified_email_sign_ins` | `false` | Correct |
| Supabase Auth security | `refresh_token_rotation_enabled` | `true` | Correct |
| Supabase Auth security | `mailer_secure_email_change_enabled` | `true` | Acceptable |
| Supabase Auth security | `external_email_enabled` | `true` | Required for email/password auth |
| Supabase Auth security | `external_anonymous_users_enabled` | `false` | Correct |
| Supabase Auth security | `rate_limit_email_sent` | `30` | Present; confirm units and capacity are sufficient for club volume |
| Supabase Auth templates | Invite | Default: "You've been invited" with `{{ .ConfirmationURL }}` | Valid but **not branded** |
| Supabase Auth templates | Magic link | Default: "Your sign-in link" with `{{ .ConfirmationURL }}` | Valid but **not branded** |
| Supabase Auth templates | Recovery | Default: "Reset your password" with `{{ .ConfirmationURL }}` | Valid but **not branded** |
| Supabase Auth templates | Subjects | Default subjects; `mailer_subjects_custom_contents` all `false` | Custom subjects not applied |
| Supabase Auth templates | Confirmation / email change / notifications | Default templates present; notification flags disabled | Not used by app; no localhost, no broken variables |
| Resend | Domain verification status | Not readable; connected key is send-only (`401 restricted_api_key`) | **Unverified** |
| Resend | API key scope | Sending-only key rejected domain and key listing calls | Observed limitation |
| Domain DNS | DKIM TXT `resend._domainkey` | Present (RSA public key) | Present |
| Domain DNS | SPF return path `send` | CNAME `send.forge.rmta.net`; TXT `v=spf1 include:_spf.forge.rmta.net ~all` | Present |
| Domain DNS | MX `send` | `feedback.forge.rmta.net` (10) | Present (Resend return path) |
| Domain DNS | DMARC `_dmarc` | No TXT record | **Missing** |
| Vercel | Production environment variables | Could not inspect (`403`, `invalidToken`) | **Unverified** |

---

## 4. Security mismatch analysis

### 4.1 `disable_signup = false`

Evidence of intended behavior:

- `docs/phase-3-auth-membership.md`: "Phase 3 adds invite-only member access…".
- `docs/deployment-readiness.md`: "Invite-only authentication — Complete"; "Payments or public self-signup — Explicitly out of scope".
- `supabase/config.jsonc` sets `"enable_signup": false` and `"enable_anonymous_sign_ins": false`.
- The application has no public signup form or signup action. Membership starts only from an admin-created invitation.

What `disable_signup=true` affects (verified against Supabase documentation and current Auth behavior described by Supabase docs and independent analyses):

| Flow | Works with signup disabled? | Why |
| --- | --- | --- |
| `inviteUserByEmail` | Yes | Admin action with secret key; documented as the way to create new users when signup is disabled. |
| Invitation acceptance (`/accept-invitation`, password update, RPC) | Yes | User was already created by the invitation. |
| Invitation reissue via `signInWithOtp({ shouldCreateUser: false })` | Yes for confirmed existing users. | The app only uses this flow after confirming the user exists and is confirmed. Unknown emails use the invite flow. |
| Existing user sign-in (password) | Yes | Unaffected. |
| Password recovery (`resetPasswordForEmail`) | Yes | Existing users only; unaffected. |
| Public `/auth/v1/signup` and `signInWithOtp` with `create_user=true` | **Blocked** | This is the intended restriction. |

**Conclusion:** setting `disable_signup=true` is compatible with every flow the application uses. It blocks direct public account creation, which is currently possible through the hosted Auth API with a 6-character password and bypasses the invite-only product rule. This is a real security mismatch, not just a cosmetic setting.

### 4.2 `password_min_length = 6`

Evidence of intended minimum 12:

- `packages/shared/src/schemas/membership.ts`: `acceptInvitationSchema` and `resetPasswordSchema` both use `z.string().min(12).max(128)`.
- `apps/web/components/auth/invitation-form.tsx`: both password inputs have `minLength={12}` and text "Use at least 12 characters."
- `apps/web/components/auth/password-recovery-form.tsx`: both password inputs have `minLength={12}`.
- `supabase/config.jsonc`: `"minimum_password_length": 12`.
- `docs/deployment-readiness.md`: expected hosted minimum password length 12.

In the app UI, the server actions reject passwords shorter than 12 before reaching Supabase Auth. The hosted setting of 6 matters for any path that bypasses the app forms (for example, direct Auth API calls, dashboard actions, or future clients). It weakens the security invariant. It should be raised to 12.

Existing passwords are not invalidated when the minimum changes. Only new password choices and updates are checked. The app already enforces 12, so legitimate users see no new friction.

### 4.3 Password complexity and breached-password protection

- `password_required_characters` is `null` in hosted config and unset in local config. Keep it unchanged; the app asks only for 12+ characters. Adding complexity rules would change user-facing requirements and must be a separate product decision.
- `password_hibp_enabled` is `false`. Enabling it would reject known-breached passwords during signup and password updates and add a dependency on the Have I Been Pwned service. It is optional hardening, not required for email readiness. Do not enable it without approval and a user-impact review.

### 4.4 Exact proposed hosted Auth configuration

| Setting | Current | Proposed | Evidence | User impact | Invitation/recovery compatibility | Rollback |
| --- | --- | --- | --- | --- | --- | --- |
| `disable_signup` | `false` | `true` | Local config `enable_signup:false`; docs say invite-only; no signup UI | Public self-registration via Auth API stops. Invited users still create accounts through invitation. | Compatible with `inviteUserByEmail`, confirmed-user `signInWithOtp` (`shouldCreateUser:false`), sign-in, and recovery. | Set back to `false` using the same Auth config update call. |
| `password_min_length` | `6` | `12` | App schemas and forms enforce 12; local config 12; docs 12 | New/updated passwords must be at least 12 characters, matching the UI. Existing passwords remain valid. | Compatible with both flows; the forms already require 12. | Set back to `6` if a regression appears (not recommended). |
| `password_required_characters` | `null` | `null` (no change) | Local config has no character-class rule | None | Compatible | N/A |
| `password_hibp_enabled` | `false` | `false` (recommend separate decision) | Local config does not enable it | If enabled later: breached passwords rejected | Compatible but adds external check | N/A now |
| `site_url` | `https://rcrudramatikathmandu.org.np` | unchanged | Verified in hosted config | None | Correct base for email links and fallback | Do not revert to localhost |
| `uri_allow_list` | empty | unchanged (empty) | Site URL origin rule covers exact app callbacks with query parameters (section 6) | None | Invitation and recovery callbacks allowed | If changed later, remove added entries |

These changes were **not applied**. They require explicit approval.

---

## 5. Template review and complete proposed templates

### 5.1 Review of repository templates

Files inspected in full: `supabase/templates/invite.html`, `supabase/templates/magic_link.html`, `supabase/templates/recovery.html`.

| Check | Result |
| --- | --- |
| Valid HTML structure (doctype, head, meta, body, tables) | Pass |
| Responsive (fluid width 100%, max-width 640px, inline CSS) | Pass |
| Table-based layout, no scripts, no external stylesheet, no site CSS classes | Pass |
| Accessibility: `role="presentation"`, image `alt`, readable text, button text equivalents | Pass |
| Contrast: navy/white, body `#4A5568` on white, gold accents | Pass |
| Branding: navy `#082447`, Rotary blue `#17458F`, gold `#F7A81B`, paper `#F7F6F2` | Pass |
| Club name, location, verified contact `rotary.rudramati@gmail.com` | Pass |
| Production logo URL via `{{ .SiteURL }}/brand/rotary-club-logo.jpg` | Pass; production asset verified HTTP 200 `image/jpeg` |
| No `localhost` or `127.0.0.1` references | Pass |
| Supabase variables used: only `{{ .ConfirmationURL }}` and `{{ .SiteURL }}` | Pass; both are documented, supported variables |
| `{{ .ConfirmationURL }}` preserved for all action links | Pass |
| No secrets, tokens, passwords, API key names, or bearer values in content | Pass |
| Reason for message explained to recipient | Pass (invite: admin invited this address; magic link: admin sent link; recovery: request received) |
| Fallback link text and button labels | Pass |
| Font family | **Mismatch with app design system:** templates use Arial/Helvetica body and Georgia headings; app uses Open Sans. Proposed fix below adds `'Open Sans'` first in the sans stack with Arial fallback. Headings keep the established Georgia serif accent because `globals.css` keeps Georgia for serif headings and email clients cannot reliably load web fonts. |

No other content changes are needed. Hosted templates currently use Supabase defaults, so applying the branded repo templates is a real production change requiring approval.

### 5.2 Subjects

Keep these subjects as specified (no change proposed):

| Template | Subject |
| --- | --- |
| Invite | `Invitation to the Rotary Club of Rudramati Kathmandu member area` |
| Magic link | `Your Rotary Club member area link` |
| Recovery | `Reset your Rotary Club of Rudramati Kathmandu password` |

Hosted config currently reports all `mailer_subjects_custom_contents` flags as `false`, so custom subjects are not applied. When applying templates, save both content and subject (or set the corresponding custom subject flags).

### 5.3 Complete proposed template contents

The only difference from the existing repository files is the font stack change described above. Everything else matches the tested local templates. Email clients that do not support web fonts will fall back to Arial/Helvetica/Georgia.

#### Proposed `supabase/templates/invite.html`

````html
<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>Invitation to the Rotary Club of Rudramati Kathmandu member area</title>
  </head>
  <body style="margin:0;padding:0;background:#f7f6f2;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">A club administrator has invited you to set up your member account.&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;margin:0;padding:0;width:100%;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;border-collapse:separate;">
            <tr><td style="padding:0 0 14px 4px;"><p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5c6675;">Official communication from Rotary Club of Rudramati Kathmandu</p></td></tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e2e5ea;border-radius:10px;overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="background:#082447;padding:24px 28px;border-bottom:4px solid #f7a81b;">
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="vertical-align:middle;padding-right:16px;">
                            <img src="{{ .SiteURL }}/brand/rotary-club-logo.jpg" width="56" height="56" alt="Rotary Club of Rudramati Kathmandu logo" style="display:block;width:56px;height:56px;border-radius:50%;background:#ffffff;border:2px solid #f7a81b;" />
                          </td>
                          <td style="vertical-align:middle;">
                            <p style="margin:0 0 4px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f7a81b;">Rotary Club</p>
                            <p style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:24px;line-height:1.25;font-weight:700;color:#ffffff;">Rudramati Kathmandu</p>
                            <p style="margin:6px 0 0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;color:#d7e3f3;">Kathmandu, Nepal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px 28px 12px;">
                      <p style="margin:0 0 14px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#17458f;">Membership invitation</p>
                      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.25;font-weight:700;color:#082447;">You are invited to join the member area</h1>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">A club administrator has invited this email address to join the Rotary Club of Rudramati Kathmandu digital member area.</p>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">Use the secure button below to confirm your email address and complete your account setup.</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;">
                        <tr>
                          <td style="background:#eef3fa;border:1px solid #e2e5ea;border-radius:8px;padding:18px 20px;">
                            <p style="margin:0 0 10px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#17458f;">What happens next</p>
                            <ul style="margin:0;padding-left:20px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5568;">
                              <li style="margin:0 0 8px;">Confirm your invited email address and create your password.</li>
                              <li style="margin:0 0 8px;">Your membership will remain pending until a club administrator approves access.</li>
                              <li style="margin:0;">For your security, this invitation is intended only for the invited recipient.</li>
                            </ul>
                          </td>
                        </tr>
                      </table>
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;">
                        <tr>
                          <td align="center" style="border-radius:4px;background:#17458f;border:2px solid #17458f;">
                            <a href="{{ .ConfirmationURL }}" target="_blank" style="display:inline-block;padding:14px 24px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;">Accept invitation</a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#5c6675;">If the button does not work, copy and paste this secure link into your browser:</p>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#17458f;word-break:break-word;"><a href="{{ .ConfirmationURL }}" style="color:#17458f;text-decoration:underline;">{{ .ConfirmationURL }}</a></p>
                      <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#5c6675;">This invitation expires after seven days. If you did not expect it, no action is required.</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 28px 28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="border-top:1px solid #e2e5ea;padding-top:20px;">
                            <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;"><strong style="color:#082447;">Rotary Club of Rudramati Kathmandu</strong><br />Kathmandu, Nepal</p>
                            <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;">Contact: <a href="mailto:rotary.rudramati@gmail.com" style="color:#17458f;text-decoration:underline;">rotary.rudramati@gmail.com</a> &nbsp;|&nbsp; <a href="{{ .SiteURL }}" style="color:#17458f;text-decoration:underline;">Visit website</a></p>
                            <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#5c6675;">This is an automated invitation message. If you did not expect it, no action is required and no account will become active without administrator approval.</p>
                            <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#5c6675;">© Rotary Club of Rudramati Kathmandu. All rights reserved.</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr><td style="padding:14px 6px 0;"><p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:11px;line-height:1.7;color:#6f7a89;text-align:center;">If an action button does not work, copy and paste the link into your browser.</p></td></tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
````

#### Proposed `supabase/templates/magic_link.html`

````html
<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>Your Rotary Club member area link</title>
  </head>
  <body style="margin:0;padding:0;background:#f7f6f2;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">Use this secure link to continue to the member area.&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;margin:0;padding:0;width:100%;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;border-collapse:separate;">
            <tr><td style="padding:0 0 14px 4px;"><p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5c6675;">Official communication from Rotary Club of Rudramati Kathmandu</p></td></tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e2e5ea;border-radius:10px;overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="background:#082447;padding:24px 28px;border-bottom:4px solid #f7a81b;">
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="vertical-align:middle;padding-right:16px;">
                            <img src="{{ .SiteURL }}/brand/rotary-club-logo.jpg" width="56" height="56" alt="Rotary Club of Rudramati Kathmandu logo" style="display:block;width:56px;height:56px;border-radius:50%;background:#ffffff;border:2px solid #f7a81b;" />
                          </td>
                          <td style="vertical-align:middle;">
                            <p style="margin:0 0 4px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f7a81b;">Rotary Club</p>
                            <p style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:24px;line-height:1.25;font-weight:700;color:#ffffff;">Rudramati Kathmandu</p>
                            <p style="margin:6px 0 0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;color:#d7e3f3;">Kathmandu, Nepal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px 28px 12px;">
                      <p style="margin:0 0 14px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#17458f;">Secure member link</p>
                      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.25;font-weight:700;color:#082447;">Your secure member area link</h1>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">A club administrator sent this secure link for your Rotary Club of Rudramati Kathmandu member account.</p>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">Use the button below to continue. This link may be used to confirm access and complete an invitation or account step.</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;">
                        <tr>
                          <td style="background:#fff8eb;border:1px solid #f2deb8;border-radius:8px;padding:18px 20px;">
                            <p style="margin:0 0 10px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#17458f;">Security information</p>
                            <ul style="margin:0;padding-left:20px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5568;">
                              <li style="margin:0 0 8px;">This link is time-limited and intended for the invited recipient.</li>
                              <li style="margin:0 0 8px;">If the link has expired, ask a club administrator to send a new one.</li>
                              <li style="margin:0;">If you did not expect this message, you can ignore it.</li>
                            </ul>
                          </td>
                        </tr>
                      </table>
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;">
                        <tr>
                          <td align="center" style="border-radius:4px;background:#17458f;border:2px solid #17458f;">
                            <a href="{{ .ConfirmationURL }}" target="_blank" style="display:inline-block;padding:14px 24px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;">Open secure link</a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#5c6675;">If the button does not work, copy and paste this secure link into your browser:</p>
                      <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#17458f;word-break:break-word;"><a href="{{ .ConfirmationURL }}" style="color:#17458f;text-decoration:underline;">{{ .ConfirmationURL }}</a></p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 28px 28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="border-top:1px solid #e2e5ea;padding-top:20px;">
                            <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;"><strong style="color:#082447;">Rotary Club of Rudramati Kathmandu</strong><br />Kathmandu, Nepal</p>
                            <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;">Contact: <a href="mailto:rotary.rudramati@gmail.com" style="color:#17458f;text-decoration:underline;">rotary.rudramati@gmail.com</a> &nbsp;|&nbsp; <a href="{{ .SiteURL }}" style="color:#17458f;text-decoration:underline;">Visit website</a></p>
                            <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#5c6675;">This is an automated message. Club administrators will never ask for your password by email.</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
````

#### Proposed `supabase/templates/recovery.html`

````html
<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>Reset your Rotary Club of Rudramati Kathmandu password</title>
  </head>
  <body style="margin:0;padding:0;background:#f7f6f2;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">Use this secure link to reset your password.&nbsp;&#847;&zwnj;&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;margin:0;padding:0;width:100%;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;border-collapse:separate;">
            <tr><td style="padding:0 0 14px 4px;"><p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5c6675;">Official communication from Rotary Club of Rudramati Kathmandu</p></td></tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e2e5ea;border-radius:10px;overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="background:#082447;padding:24px 28px;border-bottom:4px solid #f7a81b;">
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="vertical-align:middle;padding-right:16px;"><img src="{{ .SiteURL }}/brand/rotary-club-logo.jpg" width="56" height="56" alt="Rotary Club of Rudramati Kathmandu logo" style="display:block;width:56px;height:56px;border-radius:50%;background:#ffffff;border:2px solid #f7a81b;" /></td>
                          <td style="vertical-align:middle;">
                            <p style="margin:0 0 4px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f7a81b;">Rotary Club</p>
                            <p style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:24px;line-height:1.25;font-weight:700;color:#ffffff;">Rudramati Kathmandu</p>
                            <p style="margin:6px 0 0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;color:#d7e3f3;">Kathmandu, Nepal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px 28px 12px;">
                      <p style="margin:0 0 14px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#17458f;">Account security</p>
                      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.25;font-weight:700;color:#082447;">Reset your password</h1>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">We received a request to reset the password for your Rotary Club of Rudramati Kathmandu member account.</p>
                      <p style="margin:0 0 16px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a5568;">If you made this request, use the secure button below to choose a new password.</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;"><tr><td style="background:#fff8eb;border:1px solid #f2deb8;border-radius:8px;padding:18px 20px;">
                        <p style="margin:0 0 10px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#17458f;">Security information</p>
                        <ul style="margin:0;padding-left:20px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#4a5568;">
                          <li style="margin:0 0 8px;">This link is time-limited and intended for the account owner.</li>
                          <li style="margin:0 0 8px;">If you did not request a password reset, you can ignore this email.</li>
                          <li style="margin:0;">Your password will not change unless you complete the reset process.</li>
                        </ul>
                      </td></tr></table>
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;"><tr><td align="center" style="border-radius:4px;background:#17458f;border:2px solid #17458f;"><a href="{{ .ConfirmationURL }}" target="_blank" style="display:inline-block;padding:14px 24px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;">Reset password</a></td></tr></table>
                      <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#5c6675;">If the button does not work, copy and paste this secure link into your browser:</p>
                      <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#17458f;word-break:break-word;"><a href="{{ .ConfirmationURL }}" style="color:#17458f;text-decoration:underline;">{{ .ConfirmationURL }}</a></p>
                    </td>
                  </tr>
                  <tr><td style="padding:0 28px 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid #e2e5ea;padding-top:20px;">
                    <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;"><strong style="color:#082447;">Rotary Club of Rudramati Kathmandu</strong><br />Kathmandu, Nepal</p>
                    <p style="margin:0 0 8px;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#5c6675;">Contact: <a href="mailto:rotary.rudramati@gmail.com" style="color:#17458f;text-decoration:underline;">rotary.rudramati@gmail.com</a> &nbsp;|&nbsp; <a href="{{ .SiteURL }}" style="color:#17458f;text-decoration:underline;">Visit website</a></p>
                    <p style="margin:0;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#5c6675;">This is an automated security message. Club administrators will never ask you to share your password by email.</p>
                  </td></tr></table></td></tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
````

### 5.4 Applying templates later (approval required)

- Use the Supabase Dashboard (Authentication → Emails → Templates) or the Management API. The connected integration tool used for this audit does not expose template update fields, so this is a manual owner step or a separate approved API workflow.
- Paste the full HTML, set the subjects above, and save one template at a time.
- Do not change `{{ .ConfirmationURL }}`.
- Capture the existing default template text before saving as rollback evidence.
- After saving, re-read hosted Auth config to confirm `mailer_templates_custom_contents` and `mailer_subjects_custom_contents` flags for Invite, Magic Link, and Recovery are `true`.

---

## 6. Callback and redirect analysis

### 6.1 Redirect construction in code

- `getSiteOrigin()` (`apps/web/lib/invitation-token.ts`) requires `NEXT_PUBLIC_SITE_URL` in production runtime and enforces a public HTTPS origin.
- Invitation redirect: `new URL("/auth/callback", origin)` with `searchParams.set("invitation", token)`.
- Recovery redirect: `new URL("/auth/callback?flow=recovery", origin)`.
- No app redirect is built from request query parameters. The origin comes only from environment configuration.
- The initial invitation token is random 32 bytes encoded as base64url (43 characters); only its SHA-256 hash is stored in the database.

Resulting production redirect URLs passed to Supabase:

- Invitation: `https://rcrudramatikathmandu.org.np/auth/callback?invitation=<43-char-token>`
- Recovery: `https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery`

### 6.2 Supabase redirect matching rules (verified)

From Supabase documentation and Auth behavior:

1. If `redirectTo` matches the Site URL scheme, host, and port, it is valid for any path, including query strings. Only the fragment is ignored in matching.
2. Otherwise, it must match an entry in Redirect URLs. Matching is glob-based; the query string is part of the string being matched. An exact allowlist entry such as `https://rcrudramatikathmandu.org.np/auth/callback` does **not** match `.../auth/callback?invitation=...` or `.../auth/callback?flow=recovery`.
3. Wildcards are discouraged in production. `?` is a glob wildcard, so an allowlist pattern containing a literal-looking query string is unsafe and misleading.

**Conclusion:** with Site URL set to `https://rcrudramatikathmandu.org.np`, leaving `uri_allow_list` empty is correct and secure for both production flows. Adding `https://rcrudramatikathmandu.org.np/**` or a query-string pattern would be broader than necessary and is not recommended. No localhost or preview entries should be added to the production project.

### 6.3 Invitation flow (end to end)

1. Admin calls `createInvitationAction` (or `reissueInvitationAction`).
2. Invitation row created/reissued with token hash.
3. `prepareInvitationDelivery` selects `invite` (unknown email) or `magiclink` (confirmed account) or blocks (unconfirmed account).
4. Supabase sends email through configured SMTP. Link is built from `{{ .ConfirmationURL }}` and points to Supabase `/auth/v1/verify` with `redirect_to=<callback?invitation=...>`.
5. Verify redirects to `/auth/callback?invitation=<token>#access_token=...&refresh_token=...&type=invite|magiclink`.
6. `callback-client.tsx`: reads query and hash before cleanup; replaces browser history to remove tokens; POSTs `{ invitationToken, accessToken, refreshToken }` to `/auth/complete-session`.
7. `complete-session` route: checks trusted origin, JSON content type, strict schema; uses a transient non-cookie client to verify tokens and `getUser`; requires `email_confirmed_at`; validates invitation hash against DB; only then saves the session in the cookie-backed server client and sets the HttpOnly `rotary_invitation` cookie (path `/accept-invitation`, SameSite strict, 1 hour).
8. Client navigates to `/accept-invitation`. Page requires a valid session and valid invitation cookie.
9. `acceptInvitationAction` validates name and 12+ character passwords, requires confirmed email, validates invitation, updates password, calls `accept_membership_invitation` RPC, sends notification after persistence, clears cookie, redirects `/pending-approval`.

Preserved rules: pending state until admin approval; token bound to invited email via database validation; no account deletion on failure; invitation status transitions remain in database RPCs.

### 6.4 Password recovery flow (end to end)

1. `/forgot-password` → `requestPasswordResetAction` validates email and calls `resetPasswordForEmail` with `redirectTo=https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery`. Response is generic and does not reveal account existence.
2. Supabase sends recovery email via SMTP using `{{ .ConfirmationURL }}`.
3. Verify redirects to `/auth/callback?flow=recovery#access_token=...&refresh_token=...&type=recovery`.
4. Callback reads `flow=recovery` and the hash, cleans URL to `/auth/callback?flow=recovery`, posts tokens to `/auth/complete-session` (no invitation token).
5. Session is verified and saved; client navigates to `/reset-password`.
6. `/reset-password` requires a valid user; `resetPasswordAction` validates 12+ character password and confirmation, updates password, and redirects `/login?passwordUpdated=1`.

### 6.5 Failure modes and exact test cases (no emails sent in this audit)

| # | Case | Input / trigger | Expected behavior |
| --- | --- | --- | --- |
| 1 | Invitation callback happy path | Valid invite/magiclink link with `?invitation=<valid token>` and `#access_token&refresh_token&type=invite|magiclink` | Callback posts to complete-session; session and invitation cookies set; routed to `/accept-invitation`; form shown for invited email; acceptance leaves user pending. |
| 2 | Recovery callback happy path | Valid recovery link `?flow=recovery` with `#...type=recovery` | Callback posts tokens; routed to `/reset-password`; password update succeeds; old password fails; new password signs in. |
| 3 | Expired token | Supabase redirect with `#error=access_denied&error_code=otp_expired` or `?error=...` | Callback shows "This link has expired…"; no complete-session request; no session change. |
| 4 | Invalid invitation token | Callback with `?invitation=<bad token>` and valid session tokens | complete-session returns 400 "This invitation is invalid, expired, revoked, or already used."; no invitation cookie; user not routed to acceptance form. |
| 5 | Missing query parameters | Open `/auth/callback` without params and no session | complete-session returns 401 "Open the link from your email again…" and message is shown; no session created. Also test an opened link that lands on `/` with a token fragment to detect redirect-to-root fallback (issue #2722 risk). |
| 6 | Already authenticated user | Signed-in browser opens another user's invitation link | Transient token verification and invitation validation run before session replacement; invitation token must match the invited account; failure leaves no new cookie. |
| 7 | Incorrect redirect origin | Request complete-session with untrusted `Origin`; or configure wrong Site URL in a controlled test environment | complete-session returns 403 "Invalid request origin." For Supabase, a non-matching redirect falls back to Site URL, which must be production. |
| 8 | Session completion failure | Corrupt/expired access or refresh token, or Auth unavailable | complete-session returns 401 with safe message; callback displays it; implicit path does not replace browser session before checks pass. |
| 9 | Reissue magic link | Confirmed existing account receives reissued invitation | Email arrives with magic link template; link preserves `?invitation=<new token>`; old invitation token no longer valid; flow works as in case 1. |

Note on case 5 and issue #2722: the issue is open and unconfirmed. A commenter suggests the reporter may have sent `email_redirect_to` in a REST body field that `/auth/v1/otp` ignores, causing fallback to Site URL. The reporter also saw it with a returning-user magic link. The application uses supabase-js (`inviteUserByEmail`, `signInWithOtp`, `resetPasswordForEmail`), whose SDK sends the redirect separately, so exposure is not proven. It cannot be ruled out without observing a real sent email. Detection: open the raw email source (not the rendered button) and confirm the `redirect_to=` query parameter contains `/auth/callback?invitation=...` or `/auth/callback?flow=recovery` before clicking. If the raw link redirects to the bare Site URL root, stop and do not enable delivery.

### 6.6 Critical dependency: production Site URL in Vercel

`getSiteOrigin()` throws if `NEXT_PUBLIC_SITE_URL` is missing, and rejects non-HTTPS or loopback origins in production runtime. If the Vercel Production value is missing or wrong:

- Invitation creation fails before sending.
- Recovery request fails.
- Application notification URLs are invalid, so `sendApplicationEmail` refuses to send.

This must be verified in Vercel before any controlled test (section 8).

---

## 7. DNS and Resend status

### 7.1 Observed DNS records (live queries, 20 December 2026)

| Purpose | Name | Type | Observed |
| --- | --- | --- | --- |
| DKIM | `resend._domainkey.rcrudramatikathmandu.org.np` | TXT | Present: RSA public key (starts `p=MIGfMA0GCSI...`) |
| SPF / custom return path | `send.rcrudramatikathmandu.org.np` | CNAME → `send.forge.rmta.net` | Present |
| SPF value | `send.rcrudramatikathmandu.org.np` | TXT | `v=spf1 include:_spf.forge.rmta.net ~all` |
| Return-path MX | `send.rcrudramatikathmandu.org.np` | MX | `10 feedback.forge.rmta.net` (via CNAME) |
| DMARC | `_dmarc.rcrudramatikathmandu.org.np` | TXT | **Missing** |
| Nameservers | `rcrudramatikathmandu.org.np` | NS | `ns1.vercel-dns.com`, `ns2.vercel-dns.com` |
| Root | `rcrudramatikathmandu.org.np` | A | Vercel addresses returned; site HTTP 200 |

### 7.2 Resend account inspection limits

- Both connected Resend accounts returned `401 restricted_api_key` ("This API key is restricted to only send emails") for domain listing and API key listing.
- Therefore Resend dashboard domain status ("Verified"), individual SPF/DKIM verification states, and API key metadata could not be read.
- Do not treat the DNS records alone as proof that Resend shows the domain as verified. DNS presence is supporting evidence only.
- The application Resend credential is suitable only if it has sending access and belongs to this Resend account/domain; this cannot be verified with its send-only scope. The owner must check the Resend dashboard.
- Whether the saved Supabase SMTP password is the intended active Resend SMTP credential cannot be verified without an SMTP login or a delivery. The value is non-empty in hosted config. Confirm it in the Supabase SMTP form (masked) against the Resend API key entry (do not copy it into chat, reports, or source).

### 7.3 DMARC monitoring proposal (not applied)

Record name: `_dmarc.rcrudramatikathmandu.org.np`

Proposed value (single TXT record):

```
v=DMARC1; p=none; rua=mailto:rotary.rudramati@gmail.com; adkim=r; aspf=r; fo=1
```

Reporting destination: `rotary.rudramati@gmail.com` is the club's verified published contact address in the repository (`docs/email-system-and-smtp-setup.md`, phase-2 content). No address was invented. If the club later creates a dedicated mailbox on its own domain, switch `rua` to that address after confirming it can receive reports.

Tag meanings and expected behavior:

| Tag | Meaning | Why chosen |
| --- | --- | --- |
| `v=DMARC1` | DMARC version | Required first tag. |
| `p=none` | Monitoring policy; no quarantine or reject | Safe starting point. Does not block or quarantine mail. |
| `rua=mailto:...` | Aggregate report destination | Sends daily XML summaries of messages claiming the domain to the club inbox. Reports contain metadata, not full message bodies. |
| `adkim=r` | Relaxed DKIM alignment | Resend signs with the org domain; relaxed alignment is tolerant and standard. |
| `aspf=r` | Relaxed SPF alignment | Return path is `send.rcrudramatikathmandu.org.np`, a subdomain; relaxed alignment passes. |
| `fo=1` | Generate failure report if either SPF or DKIM fails | Useful monitoring signal while in `p=none`. |

Progression after monitoring:

1. Publish `p=none` and collect reports for at least 1–2 weeks (do not add `pct` unless needed).
2. Confirm messages sent through Supabase Auth SMTP and the direct Resend API pass DMARC alignment (DKIM from Resend, SPF on `send` subdomain). Confirm no unexpected legitimate sources exist.
3. Only after legitimate infrastructure is verified and reporting looks clean, consider `p=quarantine` with a small `pct`, then `p=reject`. Do not recommend quarantine or reject now.
4. Do not modify DNS in this task. Adding this TXT record requires separate approval.

---

## 8. Vercel production environment audit

### 8.1 Access result

`VERCEL_GET_PROJECTS` returned `403 forbidden`, `invalidToken:true` on retry. The Vercel integration is not usable for this account in this session. No values were read or changed.

### 8.2 Expected variables and manual verification

Run only name-level checks. Do not print values into chat, reports, logs, or commits.

| Variable | Exposure | Required in Production | Expected consistency | Redeploy after change |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Hosted project URL for `bgmekngdcyvgpryofxdx` | Yes for existing deployments |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Hosted anon/publishable key for the same project | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Hosted secret/service-role key; must never be `NEXT_PUBLIC_` | Yes |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Exactly `https://rcrudramatikathmandu.org.np` (no trailing slash needed; origin compared) | Yes; read at build time for metadata and at runtime for redirects/origin checks |
| `RESEND_API_KEY` | Server only | Yes for workflow notifications | Sending-capable Resend key for the club account; never `NEXT_PUBLIC_` | Yes |
| `EMAIL_FROM_ADDRESS` | Server only | Yes for workflow notifications | `Rotary Club of Rudramati Kathmandu <no-reply@rcrudramatikathmandu.org.np>` or the bare address; must match verified sender | Yes |
| `EMAIL_REPLY_TO_ADDRESS` | Server only | Recommended | Monitored club mailbox, e.g. `rotary.rudramati@gmail.com` (verified contact); do not invent another address | Yes |
| `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` | Server only | Recommended | Comma-separated administrator addresses; empty means no admin alert emails | Yes |
| `EMAIL_DELIVERY_ENABLED` | Server only | Yes, only after controlled tests pass | Must be absent/false in Preview/Development. Set `true` in Production only when approved. It gates invitation emails and direct Resend notifications. Note: password-recovery requests call Supabase Auth directly and are not gated by this flag. | Yes |
| `EMAIL_PREVIEWS_ENABLED` | Server only | Optional | Keep unset/false unless admin previews are wanted; route still requires admin session | Yes |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | Server only | Should be removed after bootstrap | If still present, remove after confirming bootstrap is complete | Yes |

Manual steps for the project owner:

1. Open Vercel Dashboard → the web project → Settings → Environment Variables. Confirm each variable name exists with target **Production** (and expected Preview scope where relevant). The CLI `vercel env ls production` lists names and targets without values; do not run `vercel env pull` into the repository and do not paste values anywhere.
2. Confirm `NEXT_PUBLIC_SITE_URL` is exactly the production HTTPS origin.
3. Confirm no secret variable uses a `NEXT_PUBLIC_` prefix.
4. Confirm `EMAIL_DELIVERY_ENABLED` is not `true` in Preview.
5. Any change requires a new Production deployment to take effect (Next.js env and build-time values). Do not redeploy without separate approval.
6. Report only present/missing, target, and consistency back to the team.

No Vercel variable was changed.

---

## 9. Application implementation review

### 9.1 Confirmed correct

| Area | Finding | Evidence |
| --- | --- | --- |
| Server-only credentials | Resend adapter and sender import `server-only`; credentials read only from server env; no `NEXT_PUBLIC_` email secrets | `apps/web/lib/email/providers/resend.ts`, `send.ts` |
| Provider isolation | Provider contract has no vendor URL/env; Resend endpoint isolated in one adapter; sender is composition root | `provider.ts`, `providers/resend.ts`, `send.ts`; test passes |
| Feature flag | Direct sender requires `EMAIL_DELIVERY_ENABLED === "true"`; admin recipients are empty unless enabled; invitation Supabase path also requires the flag | `send.ts`, `workflow-notifications.ts`, `invitation-email.ts` |
| Recipient validation | `sendApplicationEmail` validates recipient with a simple email pattern before provider call | `send.ts` |
| Sender configuration | Resend adapter requires both `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS`; returns no provider if either is empty | `resend.ts` |
| Public HTTPS guard | Direct sender refuses to send unless `NEXT_PUBLIC_SITE_URL` is a valid public HTTPS origin; prevents localhost asset/CTA links | `send.ts`, `site-origin.ts` |
| Error handling | Provider never throws; network and timeout errors returned as result; 10s `AbortSignal.timeout`; timeout error code | `resend.ts` |
| Logging and redaction | Structured logs contain template id, event, provider, status/error code, and only "present" markers for message id and dedupe key; recipients, bodies, tokens, and keys are never logged | `delivery-log.ts` |
| Membership safety | Decisions are persisted before notification; notification helpers catch all errors and return results; admin UI shows a safe note if notification fails; never roll back decisions | `app/actions/membership.ts`, `workflow-notifications.ts`; test passes |
| Invitation flow safety | Delivery failure only updates invitation delivery status; no Auth account deletion; failure alert sent to configured admins | `invitations.ts`, `invitation-email.ts`, `membership.ts` |
| Duplicate notifications | Deterministic idempotency keys: `invitation-accepted:<context>`, `membership-decision:<decision>:<context>`, `invitation-failure:<invitationId>`; passed as `Idempotency-Key` header; no auto-retry on failure | `workflow-notifications.ts`, `resend.ts` |
| Content privacy | Application templates contain no invitation tokens, passwords, or sensitive membership data; admin alert contains recipient email, invitation id, generic error summary, admin URL | `templates/index.ts` |
| Preview safety | Preview routes require admin in production, use sandboxed iframes, fictional data, and never call the sender | preview pages; test passes |
| No duplicate sender paths | Supabase Auth owns identity emails; Resend API owns workflow/admin emails | code inspection of all call sites |

### 9.2 Defects and hardening findings

**D1 — Medium: sender reports success when delivery is enabled but provider credentials are missing.**

Location: `apps/web/lib/email/send.ts`.

Current behavior:

- `getConfiguredProvider()` returns `null` when `RESEND_API_KEY` or `EMAIL_FROM_ADDRESS` is missing.
- The code checks provider first and returns `{ ok: true, skipped: true }`.
- This happens even if `EMAIL_DELIVERY_ENABLED=true`.
- Callers treat `ok: true` as a successful notification. For example, membership approval shows no warning while no email can be sent.

Impact: after production enablement, a missing or mistyped Resend/sender variable would silently suppress workflow notifications and hide the misconfiguration.

Does it block email readiness? It does not block controlled testing of Supabase Auth emails. It should be fixed before `EMAIL_DELIVERY_ENABLED=true` is set in Production.

Proposed minimal patch (not applied; needs approval):

```ts
  const provider = getConfiguredProvider();
  if (!provider) {
    logEmailDelivery({
      templateId: input.templateId,
      event: "skipped",
      dedupeKey: input.dedupeKey,
    });
    return isDeliveryPermitted()
      ? {
          ok: false,
          error: "Email delivery is enabled, but the email provider is not configured.",
        }
      : { ok: true, skipped: true, providerMessageId: null };
  }
```

Add a targeted test for this branch. Preserve the existing behavior when the flag is off (returns skipped success).

**D2 — Low: sender and reply-to addresses are not format-validated before provider call.**

Location: `apps/web/lib/email/providers/resend.ts`.

Only non-empty checks exist. A malformed `EMAIL_FROM_ADDRESS` or `EMAIL_REPLY_TO_ADDRESS` will be rejected by Resend at send time; the error is handled and logged, but fail-fast local validation with a clearer admin error would improve observability. Use a minimal `Name <address>` or bare-address check. Optional hardening; not blocking.

**D3 — Low / informational: password recovery is not gated by `EMAIL_DELIVERY_ENABLED`.**

Location: `apps/web/app/actions/auth.ts` (`requestPasswordResetAction`).

Invitation Supabase emails and direct Resend notifications are gated by the flag, but public recovery requests call Supabase Auth directly. In Production this is intended and required. If a Preview deployment shares the hosted Supabase project and public URL, a Preview visitor could trigger a real recovery email to an existing account. Supabase rate limits apply. Recommended action: confirm Vercel Preview does not share the production Supabase project (or keep previews protected). No code change required for production readiness.

**D4 — Low / accepted design: no durable outbox or automatic retry for application notifications.**

Provider timeouts and 5xx responses are not auto-retried. Deterministic idempotency keys and manual retry via admin re-decision/reissue cover normal volume. Durable outbox remains a future proposal (`docs/proposals/email-outbox.md`). Not blocking for current club volume.

**D5 — Low: sender/reply-to configured only via env; no admin-visible delivery log table.**

Admins see failure notes in action messages and access Vercel logs and Resend delivery logs. Adequate for launch; monitor provider logs during controlled tests.

---

## 10. Test results with evidence

### 10.1 Independently rerun in this audit (local, no emails sent)

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `pnpm --filter web test` | **PASS** — 66 tests, 0 failures, 0 skipped (includes email template, invitation flow, invitation lifecycle, site origin, request origin, content, admin dashboard, calendar tests) |
| Lint | `pnpm --filter web lint` | **PASS** — exit 0; 0 errors, 3 pre-existing warnings about `<img>` in `content-forms.tsx`, `media-library.tsx`, `media-picker.tsx` |
| Typecheck | `pnpm --filter web typecheck` | **PASS** — `next typegen` + `tsc --noEmit`, exit 0 |
| Whitespace check | `git diff --check` | **FAIL (pre-existing, unrelated)** — trailing whitespace in `packages/database/src/database.types.ts`; no email-related file is involved; not modified |
| Production site | `curl -L https://rcrudramatikathmandu.org.np/` | HTTP 200 |
| Production contact page | `curl -L https://rcrudramatikathmandu.org.np/contact` | HTTP 200 |
| Production logo asset | `curl -L https://rcrudramatikathmandu.org.np/brand/rotary-club-logo.jpg` | HTTP 200, `image/jpeg` |
| DNS records | `dig` TXT/CNAME/MX for DKIM, send, DMARC | DKIM present; send SPF/MX present; DMARC absent |
| Hosted Supabase Auth config | read via Supabase integration | Site URL production; SMTP fields correct; `disable_signup=false`; `password_min_length=6`; templates default; allowlist empty |
| Vercel env inspection | via Vercel integration | **BLOCKED** — `403 forbidden`, `invalidToken` |
| Resend domain/key inspection | via Resend integration (both accounts) | **BLOCKED** — `401 restricted_api_key` (send-only credential) |

### 10.2 Existing automated coverage relevant to email

- Template structure, Supabase variables, secrets absence, local config references (`email-templates.test.mjs`).
- Provider separation, default-disabled flag, non-throwing notifications, deterministic dedupe keys, decision-before-notification ordering, sandboxed previews (`email-templates.test.mjs`).
- Invitation opt-in flag, initial invite vs magic link, unconfirmed-user block, callback routing, error messages, ignored link types (`invitation-email-flow.test.mjs`).
- Invitation preparation flows and cookie properties (`invitation-lifecycle.test.mjs`).
- Site origin parsing and public HTTPS checks (`site-origin.test.mjs`, `request-origin.test.mjs`).

### 10.3 Tests recommended but not added now

These require new unit tests around `send.ts`/`resend.ts` (currently not directly unit-tested because of `server-only` imports) and were not added because this audit is report-only:

- Feature flag disabled with provider configured → safe failure, no network call.
- Feature flag enabled with provider missing → failure after D1 fix.
- Resend success → `ok: true`, message id presence, no secret logging.
- Resend non-2xx → `ok: false`, status/error code logged.
- Resend timeout/network error → `ok: false`, error code timeout/network.
- Missing `RESEND_API_KEY` or missing sender → no provider; behavior per flag.
- Invalid sender/reply-to format (after D2).
- No body/recipient/token in log output.

### 10.4 Not run and why

- No real email was sent. No invitation or password-reset was requested. No test account was created.
- Local Supabase was not reachable (`127.0.0.1:54321` returned no response); no local database or Auth tests were run. Database tests were not needed for this read-only audit and must never target hosted Supabase.
- No production build/deploy was run.
- Vercel and Resend configuration reads were blocked by permissions.

---

## 11. Production change plan (for separate approval)

Do not combine these into one action. Each step has its own approval and verification.

### Step 1 — Hosted Supabase Auth security settings (owner/API)

- Proposed change: `disable_signup: false → true`; `password_min_length: 6 → 12`. No other setting changes.
- Method: Supabase Dashboard Authentication → Sign In / Providers (disable signup) and Password settings (min length 12), or Management API update of the same Auth config fields.
- Verification: re-read hosted Auth config; confirm new values, SMTP fields unchanged, Site URL unchanged, allowlist still empty.
- Risk: low. Existing accounts and passwords continue to work. New invites use admin API and remain compatible.

### Step 2 — Apply branded email templates (owner/manual)

- Save proposed HTML and subjects for Invite, Magic Link, and Recovery from section 5.3.
- Preserve `{{ .ConfirmationURL }}` and `{{ .SiteURL }}`.
- Verification: re-read hosted config; custom template/subject flags `true`; spot-check template rendering in an owned test mailbox only after approval.
- Rollback: restore captured default template content and default subjects.

### Step 3 — DNS DMARC monitoring record (owner/DNS)

- Add TXT at `_dmarc.rcrudramatikathmandu.org.np` with value from section 7.3.
- Verification: `dig +short TXT _dmarc.rcrudramatikathmandu.org.np` returns the record.
- Rollback: remove the TXT record. No immediate delivery impact; monitoring only.

### Step 4 — Verify Vercel Production environment (owner)

- Follow section 8.2. No changes unless a missing/mismatched variable is found; any variable change needs a new Production deployment.
- Keep `EMAIL_DELIVERY_ENABLED` false/unset until Step 6 passes.

### Step 5 — Approve and apply code fix D1 (if desired before enablement)

- Minimal patch in `apps/web/lib/email/send.ts` plus targeted tests.
- Local checks: `pnpm --filter web test`, lint, typecheck. No deploy without approval.

### Step 6 — Controlled production tests (section 12)

- Run only after Steps 1–4 and D1 fix (if approved) are complete, with explicit human authorization and approved test accounts.
- Verify raw email links, request flow, sender identity, Resend delivery logs, and failure behavior.
- Only after all tests pass: set `EMAIL_DELIVERY_ENABLED=true` in Vercel Production and redeploy; keep it false in Preview.

---

## 12. Controlled production test plan (not executed)

All tests require separate authorization. Use only approved test addresses/accounts. Capture only non-sensitive evidence (screenshots of UI messages, sanitized link host/path, Resend log status). Never record tokens, API keys, SMTP passwords, or service-role credentials.

### Test 1 — Password recovery

1. Confirm Vercel Production has correct `NEXT_PUBLIC_SITE_URL` and hosted Site URL is production.
2. Use one approved tester account.
3. Request one recovery email from `/forgot-password`.
4. In the received email, check: sender display name and address; subject; Rotary branding; logo loads; no localhost links.
5. Inspect raw email source link: confirm `redirect_to` contains `https://rcrudramatikathmandu.org.np/auth/callback?flow=recovery`. If it lands on bare site root, stop (issue #2722).
6. Open link. Confirm `/auth/callback?flow=recovery` processes and lands on `/reset-password`.
7. Set a new password (12+ characters). Confirm redirect to sign-in with success message.
8. Confirm old password fails and new password works.
9. Check Supabase Auth logs and Resend delivery log for one accepted send.

### Test 2 — Invitation

1. Use one approved test email address (not a real member).
2. Create one invitation through `/admin/members` intended flow.
3. Confirm action reports success and the invitation shows sent in admin area.
4. Verify email sender, subject, branding, logo, and raw link `redirect_to` contains `/auth/callback?invitation=<token>`.
5. Open link on a desktop browser. Confirm session completes and user lands on `/accept-invitation` with correct invited email shown.
6. Complete acceptance with a 12+ character password.
7. Confirm user lands on `/pending-approval`, membership is pending, and member/admin access rules are unchanged.
8. Confirm one "invitation accepted" notification is delivered through Resend API and visible in Resend logs.
9. Optional negative test: reuse old/revoked invitation link and confirm rejection message.

### Test 3 — Application notification and failure isolation

1. With `EMAIL_DELIVERY_ENABLED=true` approved in Production (or in an approved isolated environment), perform one approved membership decision on a test account.
2. Confirm the decision succeeds and one Resend notification is delivered.
3. Verify Resend delivery log matches template and recipient.
4. In a controlled failure scenario (or by temporarily using an invalid reply provider config in a non-production approved test, not production), confirm a notification failure still leaves the membership decision persisted and shows the safe admin note.
5. Confirm Vercel runtime logs contain only structured `[email-delivery]` metadata without recipient, tokens, or secrets.

### Enablement gate

All three tests must pass, D1 must be fixed, hosted security alignment and templates applied, DMARC published, Vercel verified, and logs show no unexpected mail sources before enabling production email broadly.

---

## 13. Rollback plan

| Change | Rollback |
| --- | --- |
| `disable_signup=true` | Set back to `false` via Auth config update. Re-read config to confirm. |
| `password_min_length=12` | Set back to `6` if required. Existing passwords unaffected either way. |
| Branded templates/subjects | Restore captured default Supabase template HTML and default subjects in dashboard/API; re-read flags. |
| DMARC record | Remove the `_dmarc` TXT record at the DNS provider. Monitoring only; no delivery outage. |
| Vercel env changes | Restore previous values in Vercel and redeploy (if any change was approved). Keep `EMAIL_DELIVERY_ENABLED` false to stop real sends immediately. |
| Code fix D1 | Revert the targeted patch; no database or schema impact. |
| Email delivery incident | Set `EMAIL_DELIVERY_ENABLED=false` (or remove it) in Production and redeploy/restart; invitation and application notifications fail safely. Supabase Auth recovery/invite still depend on SMTP settings separately. |
| Invitation delivery failure | Existing app records `delivery_status='failed'`, keeps invitation reissuable, and does not delete Auth accounts. |
| Membership decision notification failure | Decision is already committed; retry via admin action/manual process; existing dedupe keys apply. |

No database migrations or schema changes are part of this plan.

---

## 14. Remaining blockers and final verdict

### Confirmed correct

- Production Site URL is `https://rcrudramatikathmandu.org.np`.
- Empty redirect allowlist is correct for the actual invitation and recovery callbacks.
- Supabase SMTP host, port, username, sender address, sender name, and non-empty password are saved.
- Application architecture correctly separates Supabase Auth emails from direct Resend workflow notifications.
- Repo templates preserve `{{ .ConfirmationURL }}`, are branded/email-safe, contain no secrets or localhost links, and production logo URL works.
- Local tests (66), lint, and typecheck pass.
- SPF return path and DKIM records are present.

### Defects requiring code changes (proposed, not applied)

- **D1 (Medium):** `sendApplicationEmail` reports skipped success when delivery is enabled but Resend/sender config is missing. Minimal patch proposed in section 9.2; fix before enabling production email.
- **D2 (Low):** no sender/reply-to format validation.
- **D3 (Low/informational):** recovery email not gated by `EMAIL_DELIVERY_ENABLED`; verify Preview isolation.

### Supabase production changes proposed (not applied)

- Set `disable_signup=true`.
- Set `password_min_length=12`.
- Apply branded invite, magic-link, and recovery templates and their subjects.
- Keep `site_url` as production and keep allowlist empty.
- No change to SMTP settings, mailer_autoconfirm (false), or refresh rotation (true).

### Resend/DNS changes proposed (not applied)

- Add DMARC monitoring TXT record (`p=none`, `rua=mailto:rotary.rudramati@gmail.com`).
- Owner to verify in Resend dashboard that the domain is "Verified" and that the active sending key matches the Supabase SMTP password. No key rotation or DNS changes performed.

### Vercel changes proposed (none applied; inspection blocked)

- Verify all production variable names and scopes per section 8.2. Set `EMAIL_DELIVERY_ENABLED=true` only after controlled tests pass.
- Confirm Preview isolation from production delivery.

### Tests and evidence

- Local tests and checks rerun and recorded (section 10).
- Controlled production tests defined (section 12) but not executed.
- Real SMTP authentication and real delivery remain unverified.

### Risks

- Supabase issue #2722 (open/unconfirmed) could cause `ConfirmationURL` to drop callback path/query and fall back to Site URL root. Detection in controlled tests by inspecting raw email links.
- Hosted signup open with 6-character minimum exposes an unintended public account-creation path until fixed.
- Vercel and Resend read access are blocked; claims about those dashboards remain unverified.
- Application notification success can be masked if provider credentials are missing while flag is enabled (D1).

### Final verdict

**PARTIALLY CONFIGURED — REMEDIATION REQUIRED**

Required before controlled production testing:

1. Approve and apply hosted Auth alignment (`disable_signup=true`, `password_min_length=12`).
2. Approve and apply branded templates and subjects, or explicitly accept default templates for testing.
3. Approve/add DMARC monitoring record.
4. Owner verifies Vercel Production environment variables and confirms the Resend dashboard shows the domain verified and SMTP credential is active.
5. Confirm whether D1 is fixed before enabling delivery flag (recommended before controlled notification test).

Required before production email enablement:

- All controlled tests in section 12 pass with evidence (raw links, callback paths, sender identity, delivery logs, failure isolation).
- Code fix D1 applied and tested.
- `EMAIL_DELIVERY_ENABLED=true` set only in Production after approval and redeploy.
