# Invitation Workflow — Root Cause, Repair, and Verification

- Date: 2026-12-24 (UTC)
- Worktree: `/private/tmp/rotary-release1-web-only-verified`
- Branch: `release/1-web-only-verified` (HEAD `609cea767dc3b03b02d163e4a5e3d5b184a7daeb7b7828a434d79faa8320d68f`; unchanged)
- Final status: **CODE FIXED — PROVIDER CONFIGURATION BLOCKED**

## 1. Observed Behavior and Exact Failure Location

Historical production symptoms were re-verified against current runtime evidence (read-only Supabase logs and production DB introspection on `bgmekngdcyvgpryofxdx` / `https://bgmekngdcyvgpryofxdx.supabase.co`).

| Step | Code path | Observed production result |
|---|---|---|
| 1. Admin authorization & input | `apps/web/app/actions/membership.ts` `createInvitationAction`: `getMembershipAccess()` admin check, `invitationSchema`, `SUPABASE_SERVICE_ROLE_KEY` presence, `resolveActionSiteOrigin()` | PASS (admin session ES256 JWT) |
| 2. Invitation insert | `supabase.rpc("create_membership_invitation", ...)` on `createSupabaseServerClient()` (user-scoped) | **HTTP 200** (`2026-12-23T10:55:36.603Z`, `10:56:13.041Z`) |
| 3. Existing Auth user lookup | `prepareInvitationDelivery` → `admin.rpc("find_auth_user_id", { p_email })` on `createSupabaseAdminClient()` | **HTTP 401** (`2026-12-23T10:55:07.593Z`, `10:55:37.657Z`, `10:56:14.113Z`, `11:01:00.269Z`, `2026-12-24T08:37:50.384Z`) |
| 4. Delivery status update | `recordInvitationDeliveryFailure` → `admin.rpc("set_invitation_delivery_status", { p_invitation_id, p_sent: false })` on same admin client | **HTTP 401** (`2026-12-23T10:55:37.676Z`, `10:56:14.139Z`) |
| 5. Secure URL / branded email / provider | `buildInvitationRedirectUrl`, `supabase/templates/invite.html` or `magic_link.html`, `admin.auth.admin.inviteUserByEmail` / `createSupabaseEmailAuthClient().auth.signInWithOtp` | **NOT REACHED** in production (preflight aborted) |
| 6. Recipient acceptance | `apps/web/app/auth/callback/page.tsx`, `apps/web/app/accept-invitation/page.tsx`, `acceptInvitationAction` → `validate_membership_invitation` / `accept_membership_invitation` | Not reached for the 5 stranded invitations |

Production table state: **5 rows** in `public.membership_invitations`, all with `delivery_status='pending'`, 0 `sent`, 0 `failed`; latest created `2026-12-23 10:56:13.936+00`. No invitation email was sent for them.

## 2. Phase 2 — HTTP 401 Diagnosis (Evidence, Not Guesswork)

Supabase unified `edge_logs` for the same host and the same second show a decisive JWT mismatch:

| Request | HTTP | `request.host` | JWT `role` | JWT `issuer` | JWT `alg` | `apikey.prefix` |
|---|---|---|---|---|---|---|
| `/rest/v1/rpc/create_membership_invitation` | 200 | `bgmekngdcyvgpryofxdx.supabase.co` | `authenticated` | `https://bgmekngdcyvgpryofxdx.supabase.co/auth/v1` | `ES256` | `sb_publishable_mooyc` |
| `/rest/v1/rpc/find_auth_user_id` | 401 | `bgmekngdcyvgpryofxdx.supabase.co` | `service_role` | **`supabase-demo`** | **`HS256`** | (empty) |
| `/rest/v1/rpc/set_invitation_delivery_status` | 401 | `bgmekngdcyvgpryofxdx.supabase.co` | `service_role` | **`supabase-demo`** | **`HS256`** | (empty) |

Client header on 401 rows: `supabase-js/2.120.0; runtime=node; runtime-version=24.24.0` — the application's `createSupabaseAdminClient()`.

Checklist resolution:

1. **Project URL consistency:** PASS — `NEXT_PUBLIC_SUPABASE_URL` resolves to `https://bgmekngdcyvgpryofxdx.supabase.co` for both 200 and 401 calls; no cross-project URL.
2. **Server-side credential loading:** PASS — `apps/web/lib/supabase/admin.ts` reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, passes both to `createClient()` with `autoRefreshToken:false, detectSessionInUrl:false, persistSession:false`.
3. **Service-role credential type and validity:** **FAIL (root cause)** — the JWT presented as `service_role` has issuer `supabase-demo` and algorithm `HS256`, i.e. a **local/demo Supabase service-role key**, whereas hosted project `bgmekngdcyvgpryofxdx` validates `ES256` JWTs issued by `https://bgmekngdcyvgpryofxdx.supabase.co/auth/v1`. PostgREST rejects the invalid signature with HTTP 401 before executing either RPC.
4. **Env availability in server runtime:** key is present (otherwise `createSupabaseAdminClient()` throws a configuration error); its **value is wrong** for the hosted project. Exact Vercel env target/name values are not readable here (Vercel MCP `403 invalidToken: true`; no Vercel CLI/token).
5. **Client initialization and reuse:** PASS — no accidental anon/user client for these two RPCs; the 401 request carries the `service_role` claim.
6. **RPC request authorization:** PASS — production DB introspection confirms both functions exist with matching signatures (`find_auth_user_id(p_email text) returns uuid`, `set_invitation_delivery_status(p_invitation_id uuid, p_sent boolean) returns void`), are `SECURITY DEFINER` with `search_path=""`, check `auth.role() <> 'service_role'` internally, and have `EXECUTE` granted only to `service_role`/`postgres` (`anon_exec=false`, `auth_exec=false`, `svc_exec=true`). An authorization/privilege failure would be HTTP 403 (`not_authorized` / `permission denied`), not 401.
7. **Function permissions and execution role:** PASS (see above).
8. **Function signatures and argument names:** PASS — match `apps/web/lib/invitation-email.ts` and `apps/web/lib/invitations.ts` exactly.
9. **Accidental anonymous/user-scoped client:** NO — user-scoped client is used intentionally for `create_membership_invitation`, `reissue_membership_invitation`, and `validate/accept_membership_invitation` (all `authenticated`-executable); admin client is used for the two `service_role`-only RPCs.
10. **Authentication vs authorization vs project mismatch:** **Authentication failure caused by a project/credential mismatch** — a demo/local service-role key is configured on the hosted project's server runtime.

No API keys, service-role secrets, or invitation tokens were printed, rotated, or modified.

## 3. Safe Code Defects Found and Fixed

Although the 401 itself requires an owner-controlled Vercel Production env correction, the existing code had two real recoverability/reporting defects under this failure:

1. **Orphaned pending invitations (`createInvitationAction`)**: `create_membership_invitation` ran before `find_auth_user_id`. On a service-role 401, a pending invitation was persisted, `set_invitation_delivery_status` also failed with 401, and `create_membership_invitation` then blocked every later invitation for the same email with `invitation_already_pending`. Recovering required manually revoking the orphan row.
2. **Misleading error reporting (`prepareInvitationDelivery`, `recordInvitationDeliveryFailure`)**: 401 auth failures were collapsed into generic "could not be checked" / "status could not be updated" messages that did not indicate the server credential problem.

Minimal code changes (production DB, RLS, Storage, Vercel env, DNS, and Resend untouched):

- `apps/web/app/actions/membership.ts`: call `prepareInvitationDelivery(admin, parsed.data.email)` **before** `create_membership_invitation`; on preflight failure return the error without inserting an invitation. Delivery and failure-status recording proceed unchanged after insertion (`reissueInvitationAction` already preflighted before rotation).
- `apps/web/lib/invitation-email.ts`: add `isServiceRoleAuthFailure(error)` and `SERVICE_ROLE_AUTH_FAILURE_MESSAGE`; return an actionable administrator error (`"The invitation service could not authenticate with the database. Contact the system administrator to check the server Supabase service-role configuration. No invitation email was sent."`) for PostgREST 401 / `PGRST301` / invalid-JWT errors, while keeping the generic message for other RPC errors.
- `apps/web/lib/invitations.ts`: use `isServiceRoleAuthFailure` in `recordInvitationDeliveryFailure` so a 401 status-write failure reports the same actionable message without leaking key material.

Existing architecture preserved: Supabase Auth invite/magic-link delivery, `supabase/templates/invite.html` and `supabase/templates/magic_link.html` (branding, club identity, `{{ .ConfirmationURL }}`, 7-day expiry), HttpOnly invitation cookie, SHA-256 token hash, `validate_membership_invitation` / `accept_membership_invitation`, `EMAIL_DELIVERY_ENABLED` gate, and admin-only authorization. No second invitation template was created.

## 4. Invitation Workflow — Before and After

**Before:** Admin insert (200) → `find_auth_user_id` (401) → `set_invitation_delivery_status` (401) → orphan `delivery_status='pending'` row, no email, confusing status-update error, retries for same email blocked by `invitation_already_pending`.

**After (code):** Admin authorization + email validation + site origin → service-role preflight `find_auth_user_id` (401 → immediate actionable error, **no invitation row created**, no email, retryable after credential fix) → admin insert (200, 7-day expiry, hashed token, duplicate check) → `deliverInvitation` (`EMAIL_DELIVERY_ENABLED` gate, branded Supabase Auth invite or non-creating magic link, `set_invitation_delivery_status` `sent`/`failed`) → recipient callback → `validate_membership_invitation` → `acceptInvitationAction` → `accept_membership_invitation` → `pending-approval`.

**After (owner action still required):** correct Vercel Production `SUPABASE_SERVICE_ROLE_KEY` so preflight succeeds; only then can provider acceptance and end-to-end delivery be verified.

## 5. Database / RPC Dependencies and Owner Action

- Required Vercel Production env: `NEXT_PUBLIC_SUPABASE_URL=https://bgmekngdcyvgpryofxdx.supabase.co`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key for project `bgmekngdcyvgpryofxdx`), and **`SUPABASE_SERVICE_ROLE_KEY` matching project `bgmekngdcyvgpryofxdx`** (replacing the `supabase-demo` / HS256 key). Must be set for the Production target (and Preview target if Preview acceptance is desired). Never log or expose the key.
- `EMAIL_DELIVERY_ENABLED` remains `false`; owner approval is required before setting it to `true` and running a single controlled test invitation.
- `NEXT_PUBLIC_SITE_URL=https://rcrudramatikathmandu.org.np` also remains missing in Vercel Production (14 runtime errors, W-02), which blocks auth callback origin resolution in Production; set it in the same owner-approved Vercel env change.
- Production Supabase Auth callback origin must be in the project's `additional_redirect_urls` for the production site (local `supabase/config.jsonc` only lists localhost/127.0.0.1); verify with owner access.
- No DB/RLS/Storage migration is required for this fix. The 5 historical `pending` invitations can be revoked or reissued by an administrator once the credential is corrected.

## 6. Tests Added / Updated and Results

| File | Change |
|---|---|
| `apps/web/tests/membership-actions.test.mjs` | Updated ordering assertions for preflight-before-insert; added 2 tests (service-role 401 create with no invitation created; admin-client misconfiguration), no token/secret leak; preserves pre-existing 4 invitation tests |
| `apps/web/tests/invitation-lifecycle.test.mjs` | Added `isServiceRoleAuthFailure` + `SERVICE_ROLE_AUTH_FAILURE_MESSAGE` test for `PGRST301`/status 401 and negative cases |
| `apps/web/tests/invitation-delivery.test.mjs` | Added service-role 401 branch test for `recordInvitationDeliveryFailure` (actionable error, no secret leak); preserves pre-existing 10 delivery/resend-template tests |
| `apps/web/tests/auth-actions.test.mjs` | Updated DB-error test to assert preflight admin client call while keeping safe-message / no-leak assertions |

Verification (actual commands and exit codes on the dedicated invitation-fix branch):

- Invitation-focused tests (`membership-actions`, `invitation-lifecycle`, `invitation-delivery`, `invitation-email-flow`, `invitation-reissue`): **53 pass / 0 fail**.
- `pnpm --filter web test`: **139 pass / 0 fail** (exit 0; 121 baseline web unit tests + 14 preserved pre-existing invitation tests + 4 new invitation-regression tests).
- `pnpm --filter web typecheck`: **PASS** (exit 0).
- `pnpm --filter web lint`: **PASS** (exit 0; 0 errors, 3 pre-existing `@next/next/no-img-element` warnings).
- `pnpm --filter web build`: **PASS** (exit 0).
- `git diff --check`: **PASS** (exit 0).

## 7. Verification Limits (Code vs Provider)

- **Code verification:** PASS locally with mocked Supabase Auth/provider responses; no real club member received an email; `EMAIL_DELIVERY_ENABLED=false` unchanged.
- **Provider / end-to-end verification:** **BLOCKED** — requires owner-approved Vercel Production `SUPABASE_SERVICE_ROLE_KEY` correction, `NEXT_PUBLIC_SITE_URL`, and explicit approval to enable `EMAIL_DELIVERY_ENABLED=true` for one controlled test. Vercel integration currently returns `403 invalidToken: true`; Preview is SSO-protected; local `supabase test db` cannot run (Docker daemon down). No production env, DB, DNS, Resend, or credential mutation was performed, and nothing was committed, pushed, merged, or deployed.
