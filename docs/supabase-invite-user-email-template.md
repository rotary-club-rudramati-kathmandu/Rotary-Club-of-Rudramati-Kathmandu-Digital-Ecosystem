# Supabase Auth `Invite User` Email Template (Production-ready, not applied)

This prepares the existing **Membership invitation** design for Supabase Auth's **Invite User** template. It does **not** change production Supabase settings, environment variables, invitation delivery logic, or send any email.

## Exact source of the existing design

- Preview registry: `apps/web/lib/email/templates/index.ts`
  - `membershipInvitationTemplate(...)` (source HTML/text content)
  - catalog entry `id: "membership-invitation"` (subject/variables/metadata)
  - preview data in `getTemplatePreview("membership-invitation")`
- Shared renderer/brand (the design system the preview uses): `apps/web/lib/email/render.ts`, `apps/web/lib/email/brand.ts`
- Admin preview UI (unchanged): `apps/web/app/admin/email-previews/page.tsx`, `apps/web/app/admin/email-previews/[template]/page.tsx`

## Prepared Supabase template files

- HTML (paste into Supabase): `supabase/templates/invite.html`
- Plain-text fallback (keep alongside / for reference): `supabase/templates/invite.txt`
- Local config reference (already points at the HTML file): `supabase/config.jsonc` → `auth.email.template.invite` (`subject` + `content_path`)

The HTML preserves the existing visual design: navy/gold header, real club logo (`/brand/rotary-club-logo.jpg`), Rotary wordmark/location, card layout, "What happens next" info block, primary CTA, fallback link, footer/contact, inline styles, table layout, no scripts/external CSS.

## Which Supabase Auth email is actually used by production delivery

Current app delivery (inspected, not changed):

- Initial invitation: `apps/web/app/actions/membership.ts` (`createInvitationAction`) → `prepareInvitationDelivery` / `deliverInvitation` → `sendInvitationAuthEmail(..., "invite", ...)` in `apps/web/lib/invitation-email.ts` calls **`auth.admin.inviteUserByEmail`**. **This uses the Supabase "Invite user" template.**
- Reissue for an existing **confirmed** Auth user: same path but flow `"magiclink"` via `signInWithOtp({ shouldCreateUser: false })` because Supabase cannot invite an already-confirmed user again. **This uses the Supabase "Magic Link" template** (not Invite, not Recovery).
- Reissue for an existing **unconfirmed** Auth user: blocked for manual review (no email sent).
- Password recovery: separate recovery flow (`/reset-password`, `resetPasswordForEmail`) — **uses the Recovery template**.

Implication: to keep the same visual design for *all* membership-invitation deliveries, install the same adapted design in **both Invite user and Magic Link** templates in the hosted project (the repo already keeps branded `invite.html` and `magic_link.html`; only the Invite template was adapted in this task). Recovery must remain a password-reset template.

## Variable mapping (app preview -> Supabase Go template)

| Existing preview variable | Supabase template value | Notes |
|---|---|---|
| `acceptUrl` | `{{ .ConfirmationURL }}` | The actual Supabase confirmation/action link. Includes redirect/callback handling configured by Supabase/Auth. |
| `recipientEmail` | `{{ .Email }}` | Safe and supported by Supabase email templates. |
| `expiresInDays` (default 7) | Static copy: `7 days after issue` | Supabase invite templates do **not** expose the app's invitation-row expiry. The app creates invitations with a 7-day expiry (`createInvitationAction` / reissue set `expires_at = now + 7 days`). The Supabase email-link OTP expiry is separately configured (`otp_expiry`, currently 3600s in local config) — see "Expiry / configuration" below. Kept honest as "7 days after issue" to match app behavior; do not claim the Supabase link itself lasts 7 days unless `otp_expiry` is aligned. |
| `invitedBy` | *(omitted)* | Not available in Supabase Auth template context. The existing preview only shows it when provided; omitting it preserves layout and avoids inventing data. |
| *(branding asset base)* | `{{ .SiteURL }}/brand/rotary-club-logo.jpg` | Uses the deployed site's public logo asset. `{{ .SiteURL }}` is Supabase's configured Site URL. |
| *(site link)* | `{{ .SiteURL }}` | Footer "Visit website" link. |

Supported Supabase variables used: `{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .SiteURL }}`. No secrets, service-role keys, or one-time tokens are embedded.

## Redirect / acceptance-flow preservation (inspected)

- The app builds the redirect as `/auth/callback?invitation=<raw-token>` and passes it as `redirectTo` to Supabase (`apps/web/lib/invitation-token.ts` `getInvitationRedirectUrl`).
- `/auth/callback` (client, `apps/web/app/auth/callback/callback-client.tsx`) reads the token fragment/code, posts to `/auth/complete-session`, then routes invitation links to `/accept-invitation` (`getAuthCallbackDestination` in `apps/web/lib/auth-callback.ts`).
- `/auth/complete-session` (server, `apps/web/app/auth/complete-session/route.ts`) verifies the Supabase token, validates the invitation token against the signed-in account, sets the HttpOnly session + `rotary_invitation` cookie, and only then succeeds.
- `/accept-invitation` (server) validates the invitation cookie/token and shows the acceptance form; acceptance is completed by `acceptInvitationAction`.

**No redirect URL was hardcoded into the email template.** `{{ .ConfirmationURL }}` is required so Supabase includes its own confirmation parameters and the app-supplied `redirectTo` (which carries the invitation token). Changing the template must not change redirect behavior.

## Supabase Production install instructions (manual)

1. In Supabase Dashboard (existing hosted project) go to **Authentication → Email Templates → Invite user**.
2. Set **Subject** to:
   `Invitation to the Rotary Club of Rudramati Kathmandu member area`
3. Paste the full contents of `supabase/templates/invite.html` into the template body (HTML).
4. Confirm the template contains `{{ .ConfirmationURL }}` for the CTA and fallback link, and `{{ .SiteURL }}` for the logo/site link.
5. Because confirmed-user invitation reissues are delivered as **Magic Link** by the app, also update **Authentication → Email Templates → Magic Link** with the matching branded invitation design (`supabase/templates/magic_link.html`) if you want reissued invitations to look identical. (Do not use the Recovery template.)
6. Verify Auth URL configuration (must already match the app): **Site URL** = production origin; **Redirect URLs** include `https://<production-origin>/auth/callback` (and only intended origins).
7. Verify SMTP is configured and the sender identity is the club's verified sender.
8. Expiry alignment (review before go-live): the app's membership invitation record expires in 7 days, but local Supabase `otp_expiry` is 3600 seconds. The email copy states "7 days after issue" (matching the membership invitation record). If you need the Supabase confirmation link to remain valid for the same window, align the hosted Auth email OTP/link expiry to the intended policy; otherwise adjust the copy. Do not guess—confirm the hosted setting.
9. Send a test only through a non-production/controlled test path (no real member). Confirm desktop/mobile rendering, link lands on `/auth/callback` then `/accept-invitation`, and acceptance works.

## Preview comparison

- Original (current preview renderer output): `docs/email-previews/membership-invitation.original.html`
- Adapted (Supabase template with representative variable substitution): `docs/email-previews/membership-invitation.supabase-invite-adapted.html`

The adapted version keeps the same structure/branding; the only intentional differences are data-source substitutions required by Supabase (`{{ .Email }}`, `{{ .ConfirmationURL }}`, `{{ .SiteURL }}`) and omission of `invitedBy` (not available in Supabase template context). Expiry text remains "7 days after issue" to match the app's invitation record.

## Safety / what was not done

- No production Supabase settings changed.
- No production environment variables changed.
- No real emails sent.
- No invitation delivery logic modified.
- No deploy, no merge.
- No unrelated templates modified (recovery/magic_link unchanged; only invite template adapted for this task).
