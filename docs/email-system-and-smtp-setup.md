# Rotary Club of Rudramati Kathmandu — Transactional Email System

This document records the implemented branded email design system, current delivery architecture, provider requirements, security review, previews, and remaining blockers.

## 1. Brand asset inventory

| Item | Exact path | Status |
| --- | --- | --- |
| Actual club logo | `apps/web/public/brand/rotary-club-logo.jpg` | Present; used in web header/footer and email header. 1022×1024 JPEG. |
| Wireframe source logo | `ui-wireframe/images/rotary club of rudramati logo.jpg` | Present. |
| Official standalone Rotary wheel / masterbrand / Mark of Excellence asset | Not found | **Blocker.** Repository search found no wheel/masterbrand/mark-of-excellence file. The club logo already contains Rotary identity. No wheel was invented, redrawn, recoloured, or substituted. |
| Design tokens | `packages/shared/src/design/tokens.ts` | Present; source of truth. |
| Tailwind mirror / web theme | `apps/web/app/globals.css` | Present; mirrors tokens. |
| Website header/footer | `apps/web/components/site-header.tsx`, `apps/web/components/site-footer.tsx` | Present. |
| Verified contact email | `rotary.rudramati@gmail.com` | From `docs/phase-2-research/content.json` and published web content. |
| Verified club website domain | Not configured | `NEXT_PUBLIC_SITE_URL` is required. No official deployed domain was invented. |

Brand colours are taken from the existing design tokens: Royal `#17458F`, Royal Dark `#123A78`, Gold `#F7A81B`, Gold Dark `#E59A12`, Navy `#082447`, Paper `#F7F6F2`, Surface `#EEF3FA`, Border `#E2E5EA`, Text `#082447`, Body `#4A5568`, Muted `#5C6675`. Typography uses Arial/Helvetica stack in email for client safety, with Georgia headings mirroring the web serif accent. No new logo or brand identity was introduced.

## 2. Email design system specification

Implemented in:

- `apps/web/lib/email/brand.ts` — brand tokens and stable asset URL helpers.
- `apps/web/lib/email/render.ts` — email-safe shell, header, heading, paragraphs, CTA, info panel, details table, divider, footer, legal text, and plain-text fallback.
- `apps/web/lib/email/templates/index.ts` — reusable templates and catalogue.
- `apps/web/lib/email/delivery-log.ts` — structured secret-safe delivery log.
- `apps/web/lib/email/provider.ts` — provider-independent interface: message, result, `EmailProvider` contract.
- `apps/web/lib/email/providers/resend.ts` — Resend-specific adapter; the only module that knows the vendor endpoint and credentials. Not configured.
- `apps/web/lib/email/send.ts` — provider-independent orchestrator: environment guard, public-HTTPS guard, provider composition, structured logging.
- `apps/web/lib/email/workflow-notifications.ts` — throw-safe integration helpers for membership/admin notifications.
- `supabase/templates/{invite,magic_link,recovery}.html` — Supabase Auth templates using the same visual language.

Design rules:

- Table-based layout, inline CSS, no external stylesheet, no JavaScript.
- 640px desktop container; fluid full-width table for mobile.
- Navy header with gold accent rule, actual club logo, club and location text (essential message does not depend on images).
- Primary CTA: Royal Blue background, white text, 4px radius. Secondary CTA: white background, Royal border/text.
- Minimum CTA padding: 14px × 24px, suitable for touch.
- Body font 16px / 1.7 line-height; headings 30px serif; labels 12px uppercase with letter-spacing.
- Accessibility: image alt text, meaningful preheader, text equivalents for CTAs, dark mode locked to light via `color-scheme`, high-contrast body/link colours.
- Footer: club name, location, verified contact email, website link when configured, automated-vs-monitored note, copyright.

## 3. Implemented template inventory

Templates are catalogued in `templateCatalog` and previewable at `/admin/email-previews` (disabled in production unless explicitly enabled and admin-authenticated).

### Implemented / wired to existing app events

| Template | Recipient | Trigger | Delivery path |
| --- | --- | --- | --- |
| Membership invitation | Invited prospective member | Admin creates/reissues invitation | Supabase Auth invite / magic-link email (`supabase/templates/invite.html`, `magic_link.html`) via existing `apps/web/lib/invitations.ts` |
| Invitation accepted | Invited member | `acceptInvitationAction` succeeds | Application sender helper `notifyInvitationAccepted` (after membership is persisted) |
| Password reset | Account owner | `requestPasswordResetAction` | Supabase Auth recovery email (`supabase/templates/recovery.html`) |
| Membership approved | Approved member | `decideMembershipAction` (after persisted decision) | Application sender helper `notifyMembershipDecision` |
| Membership rejected/declined | Applicant/member | `decideMembershipAction` (after persisted decision) | Application sender helper |
| Membership status changed / revoked | Member | `revokeMemberAction` / status change | Application sender helper |
| Admin: invitation delivery failure | Administrators | Invitation creation or reissue delivery fails | Application sender helper + existing delivery failure state; recipients from `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` |

### Template-ready for implemented or planned workflows

| Template | Status / reason |
| --- | --- |
| Invitation reminder | No existing scheduled/manual reminder workflow; template ready. |
| Membership application received / under review / activated | The public site does not accept applications; membership is invite-only. Under-review wording exists for pending state. |
| Admin: new membership application / new contact enquiry | No public form submission exists; `/contact` is a `mailto:` link. Templates ready for a future verified form. |
| Password change confirmation / login notification | Supabase notification templates can be enabled, but no hosted auth hook configuration was verified. Templates ready. |
| Event registration/update/cancellation | Event registration does not exist in the app; intentionally not wired. |

No fictitious workflow emails were enabled.

## Readiness at a glance (provider-independent state)

All repository-side work is complete and verified. **All provider account, sending-domain, DNS, SMTP, hosted Supabase, and Vercel secret work is explicitly deferred until the club obtains an official sending domain.** No real emails have been sent.

### Ready now (no provider or domain required)

- Branded, responsive, email-safe HTML and plain-text templates and renderer.
- Provider-independent `EmailProvider` interface and throw-safe orchestrator; Resend isolated in one adapter.
- Safe defaults: the sender skips when no provider is configured; with credentials present it still refuses every send unless `EMAIL_DELIVERY_ENABLED=true`. This opt-in is required in all environments because Vercel Previews also run in production mode.
- Supabase Auth template files and local config for invite, magic link, and recovery (hosted upload/configuration still pending).
- Admin preview routes: fictional data, sandboxed iframes, no sends, production-gated by admin session.
- Wiring for the existing invitation/membership workflows with failure isolation and deterministic idempotency keys.
- Automated checks for template safety, provider separation, safe-disable defaults, failure isolation, and preview safety.

### Requires provider + official domain (deferred)

- A provider account/API key or equivalent credentials; a club-owned verified sending domain; SPF, DKIM, and DMARC; verified sender and reply-to identities.
- Hosted Supabase Auth SMTP settings, branded template paste, and redirect URLs.
- Vercel environment variables for Production/Preview (server-only secrets).
- Controlled delivery tests to authorized recipients, followed by provider-log and inbox verification. An API 2xx alone is not proof of delivery.

### Requires a future application workflow (template-ready only, not wired)

- Invitation reminders.
- Public membership applications: received / under review / activated and admin new-application alerts (membership is invite-only today).
- Contact enquiry acknowledgement and admin contact alerts (`/contact` is `mailto:` only; no backend).
- Event registration / update / cancellation (no registration workflow exists).
- Password-changed confirmation and login/security notifications (need verified auth hooks).
- Durable outbox, automatic retries, and bulk notifications — see `docs/proposals/email-outbox.md`.

## 4. Email delivery architecture

### Current inspected state

- Supabase Auth sends authentication emails. Invitation emails use `auth.admin.inviteUserByEmail` for new accounts and `signInWithOtp({ shouldCreateUser: false })` (magic link) for already-confirmed accounts.
- Password recovery uses `supabase.auth.resetPasswordForEmail` with redirect to `/auth/callback?flow=recovery`.
- Templates were previously only `invite.html` and `magic_link.html` with generic styling; now branded and extended with `recovery.html`.
- No Resend/other provider was integrated in application code before this work.
- No SMTP block is configured in `supabase/config.jsonc` (local Supabase Inbucket captures emails). Hosted SMTP configuration was not inspectable from the repository.
- There was no application-level email sender; the only email sending path was Supabase Auth.
- Existing code carefully separates Auth session handling, invitation token hashing, and delivery state. Invitations are only sent after the database RPC succeeds; delivery failure is recorded via `set_invitation_delivery_status`.

### Recommended single architecture

1. **Supabase Auth owns identity emails**: invite, magic-link invitation reissue, email verification/confirmation, recovery, password-change notification, and login notification where supported. Configure branded templates in hosted Supabase Auth. These messages carry one-time links and must not be duplicated by application code.
2. **Application owns workflow/admin emails**: invitation acceptance, membership decisions, invitation failure alerts, and future contact/application acknowledgements. All application emails go through `sendApplicationEmail`, which uses one provider integration and structured logging. Supabase Auth emails are never duplicated by application code.
3. **No duplicate copies**: acceptance of an invitation sends exactly one confirmation; it changes membership status and the admin sees state in `/admin/members`. Approval/decline/revoke notifications are sent only after `decide_membership` persists the decision. No extra "under review" email is sent because the invitation-confirmation already covers the pending state.
4. **Idempotency and retries**: membership decision, invitation-acceptance and invitation-failure notifications use deterministic dedupe keys (`<workflow>:<context>`) sent as the provider's `Idempotency-Key` header. The sender does not auto-retry on timeouts/5xx — returning a failure is safer than a blind resend, and existing user actions (re-decide a membership, reissue an invitation) provide a manual retry. Provider-side dedupe is time-limited and not guaranteed; an outbox is proposed for future bulk/automatic-retry needs (`docs/proposals/email-outbox.md`).
5. **Failure isolation**: email failure does not modify membership state. Invitation delivery failure updates only invitation `delivery_status = 'failed'`, alerts configured administrators, and allows retry/reissue; no Auth account deletion occurs. Membership decision results report notification problems without rolling back the decision. Notification helpers catch all errors, so a notification problem can never throw into an action after its database change has committed.
6. **Provider abstraction**: `provider.ts` defines the vendor-independent contract, `providers/resend.ts` is the only module that knows the Resend endpoint/credentials, and `send.ts` is the composition root that owns environment/public-HTTPS guards and logging. Replacing the provider does not touch templates, workflows, or previews.

## 5. SMTP/provider configuration requirements

No provider account was purchased or configured, and all such work is explicitly deferred until the club obtains an official sending domain. Resend is evaluated only as a candidate; it is not selected. If the hosted Supabase project already uses a verified domain/SMTP provider, keep it and configure Supabase Auth SMTP; application emails can use the same provider if credentials are provisioned later.

Required before production email delivery:

- A verified sending domain owned by the club, e.g. a subdomain of the official website domain.
- A verified sender address and monitored reply-to address. Do not use `rotary.rudramati@gmail.com` as a sending identity unless the club controls the corresponding SMTP/DKIM setup; it is currently a verified *contact* address only.
- SPF, DKIM, DMARC records for the sending domain.
- SMTP host/port/username/password for Supabase Auth (if using SMTP) or provider API credentials for application emails.
- Provider delivery logs access.
- Rate limits, bounce handling, and retry strategy reviewed.

### Required DNS records (provider-specific)

Exact values depend on the selected provider and verified domain. Do not change DNS until the provider and domain are approved.

| Type | Host | Value | Purpose |
| --- | --- | --- | --- |
| TXT | sending domain or provider-provided host | Provider SPF include / `v=spf1 ... ~all` | Authorize provider sending. |
| TXT/CNAME | provider-provided DKIM selector | Provider DKIM public key / CNAME | Sign messages. |
| TXT | `_dmarc.<sending-domain>` | `v=DMARC1; p=none; rua=...` initially, then tighten | DMARC policy and reporting. |
| TXT | provider ownership host | Provider verification token | Prove domain ownership. |

Do not publish or commit actual DNS values, API keys, SMTP passwords, or service-role keys.

## 6. Required environment variables (names only)

### Existing / required

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### Email system (server-only)

- `RESEND_API_KEY` — provider API key for application emails; never expose as `NEXT_PUBLIC_`.
- `EMAIL_FROM_ADDRESS` — verified sender address.
- `EMAIL_REPLY_TO_ADDRESS` — monitored reply-to address.
- `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` — comma-separated administrator recipients.
- `EMAIL_DELIVERY_ENABLED` — explicit opt-in (`true`) required for **any** real send, in every environment. Keep unset in local and Vercel Preview by default; set it in Production only when delivery testing is approved. Provider credentials alone never send email.
- `EMAIL_PREVIEWS_ENABLED` — opt-in for production preview route; requires admin session.

### Supabase secrets/configuration (hosted dashboard, not client)

- SMTP host / port / user / password (or provider equivalent) configured in Supabase Auth.
- `auth.site_url`, `additional_redirect_urls`, auth email templates, rate limits, and notification settings configured in hosted Supabase.

Vercel: set email secrets in Vercel project Environment Variables for Production/Preview only. Never place secrets in source or client bundles. Supabase service-role key remains server-only.

## 7. Supabase Auth template configuration

Hosted Supabase must mirror the checked-in local templates:

| Auth template | Subject | Content source | Notes |
| --- | --- | --- | --- |
| Invite | `Invitation to the Rotary Club of Rudramati Kathmandu member area` | `supabase/templates/invite.html` | Uses `{{ .ConfirmationURL }}` and `{{ .SiteURL }}`. |
| Magic Link | `Your Rotary Club member area link` | `supabase/templates/magic_link.html` | Used for invitation reissue to confirmed users; keep invitation wording. |
| Recovery | `Reset your Rotary Club of Rudramati Kathmandu password` | `supabase/templates/recovery.html` | Must preserve password-reset semantics and redirect to `/auth/callback?flow=recovery`. |
| Email confirmation/signup | Not enabled (signups disabled) | No custom template needed | Keep auth signup disabled. |
| Password changed / login notification | Configure if supported/desired | Template-ready in `apps/web/lib/email/templates/index.ts` | Requires hosted auth notification settings; not enabled automatically. |

Hosted Auth `site_url` and additional redirect URLs must match the production HTTPS origin. `NEXT_PUBLIC_SITE_URL` must be a public HTTPS origin in production.

## 8. Email security review

- Recipient authorization: invitations are sent only to the administrator-input email and accepted only after Supabase verifies the email matches the invitation account.
- Invitation tokens: bearer token is never stored; only SHA-256 hash in DB. Tokens are not logged. Cookie is HttpOnly, SameSite=Strict, path-scoped.
- Password recovery: uses Supabase recovery flow and `/auth/callback?flow=recovery`; no token logging; public response does not reveal account existence.
- Untrusted content: all template values are HTML-escaped before insertion. No user-provided HTML is rendered in email bodies.
- Header injection: recipient addresses are validated; no user input is placed into raw headers. Sender/reply-to come only from server environment variables. Deterministic dedupe keys are passed as the `Idempotency-Key` request header, never interpolated into message headers or bodies.
- Asset URLs: the application sender refuses to send unless `NEXT_PUBLIC_SITE_URL` is a public HTTPS origin, so no `localhost`/temporary asset URL can be emailed. Supabase Auth templates resolve the logo from the hosted `{{ .SiteURL }}`, which must also be the public HTTPS origin.
- Public form abuse: no contact form exists; contact uses `mailto:`. Future forms must add CAPTCHA/rate limiting before sending acknowledgements.
- Rate limits: Supabase Auth rate limits apply. Application sender requires provider rate limits and dedupe keys; bulk notifications remain disabled until a delivery-log table is added.
- Enumeration: password recovery returns generic message. Invitation creation is admin-only.
- Personal information: public/admin notification templates include only necessary data; no passwords, tokens, service-role keys, or API keys in logs.
- Logging: `logEmailDelivery` logs only template ID, event, provider, status code, error code, and presence of message/dedupe IDs.
- Email failure handling: invitation failure updates delivery state and remains reissuable; membership decisions persist independently and email failures are surfaced, not silently swallowed in workflow notifications.
- Environment guard: `EMAIL_DELIVERY_ENABLED=true` is required in addition to provider credentials in every environment; credentials alone cannot email real people from Preview/local. With credentials present but the flag absent, the sender reports a safe failure so no one is told a message was sent.
- Admin recipients: `getAdminNotificationRecipients()` returns an empty list until delivery is explicitly opted in. Addresses come only from `EMAIL_ADMIN_NOTIFICATION_ADDRESSES`, never from member data or hardcoded values.
- Notification helpers never throw: malformed site configuration is reported as a failure result, not propagated into an action whose database change already committed.
- Preview iframes use `sandbox=""` so rendered HTML cannot run scripts or navigate; previews use fictional data and never call the sender.
- Residual dedupe risk: `membership-decision:<decision>:<memberId>` is stable per decision type, so a very rapid approve → revoke → approve sequence could be deduplicated within the provider's idempotency window. Admin actions are low-volume; the outbox proposal includes per-event keys if stronger uniqueness is later required.

## 9. Preview and testing

### Local visual previews

- Preview route: `/admin/email-previews` and `/admin/email-previews/[template]`.
- Desktop and mobile (375px) iframes show each template.
- Subject, preheader, example content, CTA destinations, variables, logo, wheel slot, footer, and plain-text version are displayed.
- Test data is clearly fictional (`member@example.org`, `Asha Shrestha`, `example-token`). No real emails are sent from the preview route.

Preview-only placeholder: the reserved `https://example.org` domain is used solely in previews as example link text; it is **not configured as the production domain** and must not be treated as a club domain.

### Local checks (run and passing)

- `pnpm --filter web lint` — clean, no warnings.
- `pnpm --filter web typecheck` — passing (`next typegen` + `tsc --noEmit`).
- `pnpm --filter web test` — 42 tests passing. `apps/web/tests/email-templates.test.mjs` covers branded/table-based Supabase templates, preserved Supabase variables, correct auth semantics, absence of secrets/tokens, config references, provider/interface separation, safe-disable defaults, non-throwing notifications with deterministic dedupe keys, decision-before-notification ordering, and sandboxed no-send previews.
- `NEXT_PUBLIC_SITE_URL=https://example.org pnpm --filter web build` — passing. The dynamic preview route uses `export const instant = false` so the shared header's `usePathname()` is not prerendered.

### Delivery tests (status)

Blocked until provider/domain/DNS are configured and an authorized test recipient is approved. No real emails were sent during this implementation.

| Test | Status |
| --- | --- |
| Confirmation / invitation email | Blocked — requires hosted SMTP/provider + public site URL + test recipient approval. |
| Password reset email | Blocked — same requirements; local Supabase Inbucket can be used without real recipients. |
| Invitation email | Blocked — same requirements; no invitations may be sent to club members without explicit approval. |
| Membership approval email | Blocked — provider configuration required. |
| Contact acknowledgement | Not applicable — no contact backend form exists. |
| Administrative notification | Blocked — provider configuration and admin recipient approval required. |

Provider logs and recipient inbox verification are required after delivery tests; an API 2xx alone is not sufficient.

## 10. Production deployment instructions

1. Obtain explicit approval for domain, provider, DNS, SMTP, and recipient testing. Do not perform these without approval.
2. Verify a club-owned sending domain with the chosen provider; configure SPF, DKIM, DMARC.
3. Set Vercel environment variables listed above; keep all secrets server-only.
4. Configure hosted Supabase Auth SMTP and paste the branded invite/magic-link/recovery templates from `supabase/templates/`.
5. Set hosted `auth.site_url` and `additional_redirect_urls` to the exact production HTTPS origin; set `NEXT_PUBLIC_SITE_URL` to the same origin.
6. Apply database migrations only after review/approval; no new migration was added by this email work.
7. Deploy to a Vercel Preview environment first. Verify preview route, server-only sender, and no secret leakage in client bundles.
8. Run local checks: `pnpm check`, `pnpm --filter web test`, `pnpm --filter web build`.
9. Send authorized test emails only after approval. Verify with provider logs and recipient inbox.
10. Enable production notifications only after delivery tests pass. Keep `EMAIL_PREVIEWS_ENABLED` unset unless admin-only previews are needed.

## 11. Remaining blockers

- Official standalone Rotary wheel artwork is missing from the repository. Blocker for adding a wheel mark; omitted rather than invented.
- Production website domain is not configured/verified in the repository.
- No sending domain, provider account, SMTP credentials, or API key has been configured.
- Hosted Supabase configuration cannot be inspected or changed from this repository.
- No approved real recipient is available for delivery testing.
- No public contact form or event registration exists; those templates remain ready, not wired.
- Durable outbox is deferred; see `docs/proposals/email-outbox.md`. Its SQL sketch is outside `supabase/migrations/` and has not been applied.
- Bulk notifications and production deployment require explicit approval. Provider/domain/SMTP work resumes only after the club obtains its official sending domain.
