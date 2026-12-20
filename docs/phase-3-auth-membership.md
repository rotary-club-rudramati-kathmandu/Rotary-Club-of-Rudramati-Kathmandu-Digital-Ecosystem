# Phase 3: Authentication and Membership

Phase 3 adds invite-only member access to the web application. Supabase Auth
handles identity and email verification; the database stores membership state
and enforces authorization with row-level security (RLS) and narrowly scoped
security-definer functions.

## Membership model

- Public self-registration is disabled. A club administrator must send an
  invitation.
- Invitation links expire after seven days. The database stores a SHA-256
  token hash, not the bearer token. The invitation email must match the
  verified Auth account used to accept it.
- Accepting an invitation creates a `pending` member profile. The invitee
  cannot access the member area until an administrator approves them.
- Membership roles are `member`, `admin`, and `super_admin`; membership states
  are `pending`, `active`, `rejected`, and `revoked`.
- Active administrators can invite members and review pending applications.
  Only the Super Admin can grant or revoke administrator roles and transfer
  Super Admin.
- Role and status are sourced from `member_profiles`, never user-editable Auth
  metadata. RLS protects profile, invitation, decision, and audit data.
- Password recovery is available to existing accounts. It does not create a
  membership profile or bypass invitation and approval requirements.
- This is not a public membership application, payment flow, or public
  self-service sign-up.

## Local development

Requirements: Node.js 24.3 or later, pnpm 10, Supabase CLI 3.5 or later, and
Docker Desktop or Podman.

From the repository root:

```sh
supabase start
supabase status
cp apps/web/.env.example apps/web/.env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` in `apps/web/.env.local` using the local values
reported by `supabase status`. Keep the service-role key server-only. For local
development, leave `SUPER_ADMIN_BOOTSTRAP_TOKEN` unset unless you are
performing the one-time bootstrap described below.

Run the app and database tests:

```sh
pnpm dev:web
pnpm --filter web test
supabase test db
```

The web app serves on `http://127.0.0.1:3001` because `.env.example` and
`supabase/config.jsonc` use that port. Keep both values equal; Auth builds
invitation redirect URLs from `NEXT_PUBLIC_SITE_URL`.

A local production build needs a public-looking site URL, because runtime code
refuses to send invitation links to a loopback address. Use:

```sh
NEXT_PUBLIC_SITE_URL=https://example.org pnpm --filter web build
```

The local Supabase email service captures messages for inspection; it does not
send email to real recipients. See the local Supabase dashboard's Inbucket
email UI at `http://127.0.0.1:54324`. `supabase db reset` reapplies migrations
and seed data and discards local database changes.

## First Super Admin bootstrap

Bootstrap is a one-time operation. It requires a verified Auth account and the
server-only service-role key; it does not enable public sign-up.

1. Provision the intended initial administrator's Auth account through a
   trusted Supabase administrative interface and verify its email. Confirm the
   person's identity out of band before granting this role.
2. Generate a random 32-byte secret, for example with `openssl rand -hex 32`.
   Set that value as `SUPER_ADMIN_BOOTSTRAP_TOKEN` in the web server's
   environment. Never expose it through a `NEXT_PUBLIC_` variable, source
   control, browser code, or logs.
3. Send a server-to-server `POST` request to `/api/admin/bootstrap`, with
   `Authorization: Bearer <secret>` and JSON containing the verified account's
   `userId` and matching `email`. The endpoint independently verifies the
   Auth user and calls the guarded database function.
4. Confirm the returned account can sign in and has the Super Admin role.
   Remove `SUPER_ADMIN_BOOTSTRAP_TOKEN` from the web server environment
   immediately after successful bootstrap. The database singleton also rejects
   subsequent bootstrap attempts.

The bootstrap endpoint returns `409` if the database has already been
initialized. If the initial Super Admin account is later unavailable, recover
access through a separately reviewed operational procedure with trusted
database administration; do not re-enable or bypass the one-time guard.

## Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Publishable/anon key used with RLS |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site origin used for Auth redirects; production must use HTTPS |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Invitation email delivery, verified user lookup, and bootstrap |
| `SUPER_ADMIN_BOOTSTRAP_TOKEN` | Server only, temporary | One-time bootstrap bearer secret; unset after use |

Use the corresponding hosted Supabase project URL and keys for each deployment
environment. Never put the service-role key or bootstrap token in a
`NEXT_PUBLIC_` variable.

## Hosted Supabase and deployment setup

Before enabling member access in a hosted environment:

1. Review and apply every file under `supabase/migrations/` in filename order
   through the project's approved database migration process. Do not rely on
   manual production edits.
2. Keep Auth email sign-up disabled and email confirmation enabled. The
   checked-in `supabase/config.jsonc` expresses the local configuration;
   verify equivalent hosted Auth settings separately.
3. Configure a production SMTP provider and review the invite and recovery
   email templates. Supabase's default email limits are not a production mail
   service.
4. Allow only the deployed site's exact Auth callback/redirect URLs in the
   hosted Auth URL configuration. Use HTTPS for the public site.
5. Set the public Supabase URL/key and server-only service-role key in the
   deployment environment. Confirm the host supports Next.js server routes,
   server actions, cookies, and the Node.js runtime used by the bootstrap
   endpoint; this app is not a static export.
6. Perform the one-time Super Admin bootstrap only after verifying the
   intended account, then remove the bootstrap token from the environment.
7. Test invitation delivery, email confirmation, acceptance, pending approval,
   rejection/revocation, password recovery, and role restrictions in a
   non-production project before release.

Hosted configuration, migrations, SMTP, and deployment are operational
responsibilities; this implementation does not access or modify a hosted
project.

## Validation

```sh
pnpm check
pnpm --filter web build
supabase test db
```

```sh
pnpm --filter web test     # 47 local unit tests, no network
supabase test db           # pgTAP suites: membership, reissue, lifecycle
git diff --check
```

Database regression tests live in `supabase/tests/database/`:

- `phase3_membership.test.sql` — bootstrap, invitation, acceptance, approval,
  role limits, RLS.
- `phase3_invitation_reissue.test.sql` — cooldown, token rotation, old links.
- `phase3_invitation_lifecycle.test.sql` — existing users, rejected and revoked
  members, failed delivery retry, revocation metadata.

`supabase test db` needs a running local Supabase stack (Docker). CI runs it as
a separate job.

## Invitation lifecycle

An invitation has one of four states: `pending`, `accepted`, `expired`, or
`revoked`. Delivery is tracked separately as `pending`, `sent`, or `failed`.

| Situation | Behaviour |
| --- | --- |
| New email address | Supabase's invite email creates the account. |
| Existing unconfirmed Auth user | The account is preserved, not deleted. Invitation delivery is blocked so an administrator can recover or review it first. |
| Existing confirmed Auth user | Supabase refuses a second invite, so a magic link signs the user in. The invitation token stays in the redirect URL. |
| Email with a rejected or revoked membership | A new invitation is allowed. Accepting it returns the profile to `pending`. |
| Active or pending membership | A new invitation is refused with `account_already_exists`. |
| Pending invitation already exists | A second invitation is refused with `invitation_already_pending`. Reissue the existing one instead. |
| Accepted invitation | It cannot be reissued. The membership already exists. |

Administrators create, revoke, and reissue invitations from `/admin/members`.
The "Rejected or revoked" list offers "Send new invitation" for those members.

### Reissue and the five-minute cooldown

Reissue rotates the token, so the previous email link stops working. A
delivered reissue starts a five-minute cooldown, stored as an audit event and
guarded by a row lock, so repeated or concurrent clicks cannot rotate the token
twice.

A reissue whose email delivery fails does not start the cooldown.
`set_invitation_delivery_status(p_sent => false)` sets `delivery_status =
'failed'`, and the cooldown check skips a failed invitation. The administrator
can retry at once. The audit event stays as written; the app never edits or
deletes audit rows.

## Email delivery and templates

`apps/web/lib/invitation-email.ts` selects the Supabase email flow:

- `invite` calls `admin.inviteUserByEmail`.
- `magiclink` calls `signInWithOtp({ shouldCreateUser: false })`.

Supabase has no supported way to invite an already-confirmed user again, so a
magic link is the correct workaround. It must never be treated as a password
reset: the app never calls `resetPasswordForEmail` for an invitation.

Local email templates live in `supabase/templates/` and are wired through
`supabase/config.jsonc`. They give both flows invitation wording. Hosted
projects need the same wording pasted into the Supabase dashboard's **Invite**
and **Magic Link** templates; the recovery template must keep its password-reset
wording. Because the app has no separate magic-link sign-in feature, changing
the Magic Link template affects invitations only.

A failed delivery sets `delivery_status = 'failed'`, so an unsent invitation
cannot be validated or accepted until it is reissued successfully.

## Callback and session handling

Supabase email links (invite, magic link, recovery) redirect to
`/auth/callback` either with an implicit session in the URL fragment, for
example `#access_token=...&refresh_token=...&type=invite`, or with a one-time
PKCE `code` in the query string. The app accepts both forms without creating a
Supabase client in the browser.

The page:

1. Reads a Supabase link error (`#error=...` or `?error=...`) and explains it.
2. Reads the PKCE `code` from the query string or `#access_token` and
   `#refresh_token` from the hash.
3. Removes the code, tokens, and invitation token from the address bar and
   history.
4. Posts the code or tokens and the invitation token to
   `/auth/complete-session`.
5. The server exchanges a PKCE code with `exchangeCodeForSession` or verifies
   the implicit tokens with Auth through a client that holds no cookies. It
   validates the invitation token against that account and only then sets the
   HttpOnly session and invitation cookies.
6. Sends the user to `/accept-invitation` (or `/reset-password` for recovery).

Why the server owns the session: the app stores its auth cookie with
`HttpOnly`, so browser JavaScript can neither read nor replace it. A browser
client that tried to `setSession` would report success and then read no session,
which failed every invitation opened in a browser that was already signed in
(same tab, same profile). Writing the cookie only on the server fixes that and
avoids two writers for one cookie. The browser client was removed for the same
reason.

An existing session is never replaced silently. A request without tokens reuses
the session the server can already read. A request with invalid or expired
tokens writes nothing. A request with a valid link but an invalid, expired,
revoked, or already used invitation also writes nothing, because the session
cookie is written only after every check passes. A stale invitation link
therefore cannot swap the account that is signed in.

Accepting a valid invitation in a browser that is signed in as someone else
replaces that browser's session with the invited account, which is what the
invitee needs. The invitation must belong to the signed-in email address, so the
membership always lands on the invited user. The account that was signed in
keeps its own membership and can sign in again.

Every Auth call has a 20-second timeout. A stuck or blocked request shows an
error message instead of leaving "Verifying your secure link…" on screen.

Failure logging uses the tag `[auth-callback]` and records only a checkpoint
name and a numeric HTTP status. It never logs tokens, cookies, or email
addresses.

`/auth/*` responses send `Referrer-Policy: no-referrer` so tokens cannot leak
through the `Referer` header.

## Invitation acceptance

The invitation cookie is named `rotary_invitation`. It is HttpOnly,
SameSite=Strict, `Secure` in production, scoped to `/accept-invitation`, and
valid for 60 minutes. One hour covers reading the email, choosing a
12-character password, and confirming it, while keeping re-use of a stale
browser session short. The invitation itself stays valid for seven days, so a
closed tab is recovered by reopening the email link.

Acceptance checks, in order: authenticated user, confirmed email, unexpired and
delivered invitation bound to that email, password update, then
`accept_membership_invitation`. The database re-checks all of it and returns the
new `pending` status.

If the password save succeeds but acceptance fails, the password stays saved and
the page asks the user to reopen the newest invitation link and submit again.
The same invitation can then complete normally.

## Approval and access

An administrator approves or declines a pending membership from
`/admin/members`. The database writes a decision row and an audit event, and
only `active` memberships reach `/member`. Revoking an active membership clears
`approved_at` and `approved_by`, so no stale approval remains. Revoked and
rejected members can be invited again, but they must be approved again.

## Recovery procedures

- **Link expired or already used:** an administrator reissues the invitation
  (same record) or sends a new invitation (rejected and revoked members).
- **User set a password but acceptance failed:** the user signs in and opens the
  newest invitation email link, then submits the form again.
- **Cookie expired before acceptance:** the email link still works; it sets a
  new cookie.
- **Corrupt or stale session cookie:** the app treats it as signed out and
  redirects to `/login` instead of returning a server error.
- **Failed delivery:** the invitation shows `email failed`; reissue it. The
  cooldown does not block the retry.
- **Wrong Super Admin:** only the current Super Admin can transfer the role,
  from the active admin list. There is no self-service override.

## Known limits

- Invitation email delivery runs inside the server action, so the administrator
  waits for the provider. A queue is a future improvement.
- The admin list reads the newest 100 profiles and invitations. Pagination is
  not implemented.
- `packages/database/src/database.types.ts` is generated by hand. After a
  migration, run `supabase gen types --lang typescript --schema public` and
  commit the output.
- The invitation lifecycle is tested against PostgreSQL with a stub `auth`
  schema in continuous integration. Full browser tests against a running Auth
  server are not part of the automated suite.
