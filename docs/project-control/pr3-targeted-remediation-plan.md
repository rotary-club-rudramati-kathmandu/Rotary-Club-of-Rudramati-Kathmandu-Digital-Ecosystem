# PR #3 Targeted Remediation Plan

**Repository:** `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`  
**PR:** #3 — Deliver Phase 2 public website and Phase 3 membership platform  
**Reviewed commit:** `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`  
**Base commit:** `e27df08534c2d58ba99b1f9ed65f60f4e5bf54d52f17644500a68fa505812275`  
**Plan date:** 2026-12-20  
**Mode:** Read-only planning; no implementation performed

## 1. Scope and constraints

This plan covers the confirmed findings assigned to Phase 3:

- **Priority 1 — M-01:** invitation reissue reliability and token preservation.
- **Priority 2 — H-01:** `NEXT_PUBLIC_SITE_URL` resolution, validation, metadata behavior, and controlled action errors.
- **Priority 3 — M-02 / M-03:** automated coverage and CI execution for authentication routes, server actions, membership lifecycle, role/RLS boundaries, and concurrency.

No implementation is included in this phase. No code, SQL, migrations, commits, pushes, merges, deployments, email sends, hosted settings, or existing reports were changed. Database migration is **not required** for any change in this plan; all database authorization and lifecycle functions reviewed are already in place. Any need for a migration discovered during implementation must be raised separately for approval.

Out of scope unless separately approved: Low-severity findings L-01 through L-05, splitting/rewriting PR history, hosted Supabase/Vercel/Cloudflare configuration changes, and production data/email operations.

## 2. Finding-to-change summary

| ID | Proposed change | Primary files/functions | DB migration? |
|---|---|---|---|
| M-01 | Run delivery preflight before token rotation and centralize safe reissue ordering | `apps/web/app/actions/membership.ts` `reissueInvitationAction`; `apps/web/lib/invitation-reissue.ts` `deliverInvitationAfterReissue`; possibly `apps/web/lib/invitations.ts` delivery-enabled preflight | No |
| H-01.1 | Centralize required/optional site-origin resolution and safe error results | `apps/web/lib/site-origin.ts`; `apps/web/lib/invitation-token.ts` `getSiteOrigin`, `getInvitationRedirectUrl` | No |
| H-01.2 | Resolve site origin before mutation and return controlled errors in invitation actions | `apps/web/app/actions/membership.ts` `createInvitationAction`, `reissueInvitationAction` | No |
| H-01.3 | Return controlled password-recovery config error instead of throwing | `apps/web/app/actions/auth.ts` `requestPasswordResetAction` | No |
| H-01.4 | Fail consistently for missing/invalid production origin in metadata routes | `apps/web/app/layout.tsx` `generateMetadata`; `apps/web/lib/public-site.ts` `getOptionalSiteUrl`; `apps/web/app/sitemap.ts`; `apps/web/app/robots.ts` | No |
| H-01.5 | Configure and verify canonical production HTTPS origin (operational, outside code) | Vercel production environment and deployment smoke verification | No |
| M-02.1 | Run the reissue concurrency integration test in CI | `.github/workflows/checks.yml` `database` job; `apps/web/package.json` scripts if needed | No |
| M-02.2 | Add route/action/server-guard tests using extracted pure handlers/helpers and optional E2E smoke | New/extended tests under `apps/web/tests/`; selected helpers under `apps/web/lib/` | No |
| M-03.1 | Extend pgTAP authorization/RLS/function boundary tests | Existing `supabase/tests/database/phase3_*.test.sql` suites; one focused boundary SQL test only if needed | No |
| M-03.2 | Extend concurrency/reliability tests | `apps/web/tests/integration/reissue-cooldown.integration.test.mjs` or a sibling integration test | No |

## 3. Priority 1 — M-01: Invitation reissue reliability

### 3.1 Investigated flow and confirmed failure point

The current reissue flow is:

1. `reissueInvitationAction` authenticates the caller through `getMembershipAccess()` and requires an active `admin` or `super_admin` (`apps/web/app/actions/membership.ts:144-151`).
2. It validates `invitationId`, requires `SUPABASE_SERVICE_ROLE_KEY`, loads the invitation through the RLS-constrained server client, validates the returned shape, and blocks `accepted`/`revoked` rows in the action (`membership.ts:153-185`).
3. It creates a replacement token and expiry in memory (`membership.ts:187-191`: `createInvitationToken()` and `expiresAt`).
4. It calls `deliverInvitationAfterReissue(...)` (`membership.ts:193-225`).
5. `deliverInvitationAfterReissue` calls the reissue RPC **first** and returns its error immediately if the RPC fails (`apps/web/lib/invitation-reissue.ts:9-20`, specifically line 14).
6. The RPC `public.reissue_membership_invitation` performs the token rotation, resets delivery/lifecycle fields, and inserts the `invitation_reissued` audit event immediately (`supabase/migrations/20261211002000_invitation_lifecycle.sql:149-163`). The old `token_hash` is gone at this point.
7. Only after the RPC succeeds does the delivery callback run (`membership.ts:200-222`):
   - `prepareInvitationDelivery(admin, email)` is called (`membership.ts:203-206`; implementation `apps/web/lib/invitation-email.ts:62-114`).
   - If preparation returns `flow: null`, the action records `set_invitation_delivery_status(..., false)`, alerts admins, and returns `{ error: plan.error }` (`membership.ts:207-214`).
   - Otherwise it calls `deliverInvitation(...)` (`membership.ts:216-222`).
   - `getInvitationRedirectUrl(newToken.token)` is evaluated **inside** that delivery call at `membership.ts:220`.

#### What happens when delivery preflight fails

`prepareInvitationDelivery` returns `flow: null` for:

- `find_auth_user_id` RPC failure (`invitation-email.ts:70-76`).
- Invalid returned user ID (`invitation-email.ts:78-85`).
- `getUserById` failure, missing user, or email mismatch (`invitation-email.ts:91-103`).
- Existing **unconfirmed** Auth account (`invitation-email.ts:105-111`).
- Existing confirmed account in mismatch/failure cases above.

At that point the invitation has already been mutated by the reissue RPC. The old token is invalid, the new token exists in the database, no new invitation email is sent, and the action reports an error. Recording failure happens only after the RPC has already rotated the token, so the rollback does not restore the old link. The audit row and token rotation remain committed.

#### Additional stranding path

`getInvitationRedirectUrl(newToken.token)` at `membership.ts:220` can throw from `getSiteOrigin()` (`apps/web/lib/invitation-token.ts:22-40`) when production site configuration is missing/invalid. Because this call occurs **after** the reissue RPC, a site-origin failure also leaves the old token invalid and the new token unsent. The action does not catch that throw, and because the failure happens before `deliverInvitation` records a failure, `delivery_status` can remain `pending` while the cooldown audit event exists. That is the worst stranding case: the old link is invalid, the new link was never delivered, and an immediate retry is blocked by cooldown if the delivery state remains non-failed.

#### Confirmed stranding behavior

- **Yes, an existing valid invitation can be stranded** for deterministic preflight failures and for site-origin resolution failures after rotation.
- If the actual email-provider call fails after rotation (`deliverInvitation`, `apps/web/lib/invitations.ts:33-83`), the action records `delivery_status = failed` and the RPC's cooldown exception allows an immediate retry (`20261211002000_invitation_lifecycle.sql:131-139`). That post-rotation provider failure remains an accepted recoverable state, but deterministic failures that can be detected beforehand should not rotate the token.
- If `EMAIL_DELIVERY_ENABLED` is false, `deliverInvitation` records failure after rotation (`invitations.ts:40-46`), which also invalidates the old link even though no send could occur. This is another preflight-checkable condition.

### 3.2 Proposed change M-01 — preflight before token rotation, explicit safe ordering

**Finding ID:** M-01

**Exact file paths and functions:**

- `apps/web/app/actions/membership.ts` — `reissueInvitationAction` (lines 144-241).
- `apps/web/lib/invitation-reissue.ts` — `deliverInvitationAfterReissue` (lines 9-20).
- `apps/web/lib/invitations.ts` — `deliverInvitation` / `recordInvitationDeliveryFailure` (lines 13-83), if the delivery-enabled check is moved earlier.
- `apps/web/lib/invitation-email.ts` — `prepareInvitationDelivery` (lines 62-114), read-only helper reused as the preflight.
- Integration with H-01 in `membership.ts:220` and `apps/web/lib/invitation-token.ts:42-45`.

**Current behavior:**

- Replacement token is created before the RPC (`membership.ts:188`).
- Reissue RPC runs before `prepareInvitationDelivery` (`invitation-reissue.ts:14`, `membership.ts:195-206`).
- Preflight failure records delivery failure for the already-rotated row and returns an error.
- Redirect URL resolution happens after the RPC, inside the delivery callback (`membership.ts:220`), so a throw leaves the old token invalid.

**Proposed behavior:**

1. Keep the existing admin, input, service-role-key, invitation-load, shape, and terminal-status checks in `reissueInvitationAction`.
2. Resolve the canonical site origin using the non-throwing H-01 resolver **before** preflight or RPC. If configuration is invalid, return a controlled `FormActionState` error and do not mutate the invitation.
3. Check whether invitation email delivery is enabled in this environment **before** rotating the token. If disabled, return a controlled error and leave the invitation untouched. (The same failure behavior can be reused from `deliverInvitation` messaging, adjusted to say the existing invitation remains unchanged.)
4. Run `prepareInvitationDelivery(admin, invitation.data.email)` before invoking the reissue RPC.
   - If it returns `flow: null`, send the existing admin alert if desired, return `{ error: plan.error }`, and **do not** call `reissue_membership_invitation`, `recordInvitationDeliveryFailure`, or `set_invitation_delivery_status`.
   - The old token hash, status, delivery status, expiry, and cooldown audit state remain unchanged.
5. Only after preflight succeeds: create the replacement token, token hash, expiry, and redirect URL; then call `reissue_membership_invitation`; then deliver using the already prepared flow.
6. Preserve existing behavior for genuine post-rotation delivery failures: record `set_invitation_delivery_status(false)`, alert admins, return the delivery error, and allow the existing failed-delivery retry path.
7. Preserve DB-side authorization, status checks, account/profile checks, advisory locks, cooldown logic, token hashing, and audit events unchanged.

**Minimal implementation approach:**

- Refactor `deliverInvitationAfterReissue` so the order is enforced in one testable place rather than relying on a post-RPC callback. It should take a preparation phase first, then reissue only if preparation succeeded, then delivery using the prepared flow/redirect data. For example, a preparation result containing `{ flow, tokenHash, redirectTo, expiresAt }` or `{ error }` makes the ordering explicit.
- The action's preparation callback should perform the site-origin resolution (H-01), email-delivery-enabled check, and `prepareInvitationDelivery`, then generate the token/redirect data only after those checks succeed.
- If the helper is kept simpler, at minimum move steps 2-5 above `deliverInvitationAfterReissue` and add a regression test that fails if `prepareInvitationDelivery` is called after the reissue RPC. Prefer the enforced-ordering helper so future callers cannot reintroduce the defect.
- Do not alter the SQL migration or RPC.

**Security and reliability implications:**

- **Positive:** deterministic preflight failures no longer invalidate valid invitation links, no new email is sent, and administrators can retry without unnecessary support intervention. The old link remains usable until a genuinely sendable replacement exists.
- **Positive:** resolving the redirect URL before the RPC also closes the site-origin throw path that currently leaves a rotated but unsent token.
- **No security weakening:** authorization checks remain before all work; the DB RPC remains the final authority for role, status, cooldown, pending-email uniqueness, and audit; token rotation still happens for every actual send attempt; cooldown is preserved because a preflight failure does not mark the existing invitation `failed` or bypass its delivered cooldown.
- **Residual race:** an Auth account can theoretically become unconfirmed or change between preflight and delivery. The subsequent RPC still enforces membership/profile constraints; if the actual send fails after rotation, the existing `failed` delivery state and retry semantics apply. This is not fully transactional with external Supabase Auth, which is acceptable for this targeted fix.

**Tests required:**

- Extend `apps/web/tests/invitation-reissue.test.mjs` to assert:
  - Preflight returning an unconfirmed-account error prevents the reissue RPC and delivery calls.
  - A rejected preflight returns the preflight error and does not call `recordInvitationDeliveryFailure`.
  - Site-origin resolution failure prevents the reissue RPC.
  - Disabled email delivery prevents the reissue RPC when checked as preflight.
  - Successful preflight runs RPC once, then delivery once, with the prepared flow and redirect URL.
  - RPC cooldown/error still maps via `databaseErrorMessage`, with no delivery call.
- Extend integration or database-adjacent tests to confirm no `token_hash`, `status`, `delivery_status`, or `invitation_reissued` audit change occurs when preflight fails before the RPC.
- Re-run existing `phase3_invitation_reissue.test.sql` cooldown/token tests and `reissue-cooldown.integration.test.mjs` concurrency test.

**Potential regression risks:**

- Moving the email-delivery-enabled check can change the exact error text or make an invitation remain saved rather than marked `failed`; update UI expectations and tests deliberately.
- Ensure a preflight failure does not trigger `set_invitation_delivery_status` through shared error paths.
- Ensure successful reissue still sends exactly one email and still invalidates the old token after the RPC.
- Do not move site-origin resolution back inside the post-RPC callback.
- Existing cooldown tests must still see token rotation only after a valid reissue.

**Database migration necessary:** **No.** The existing RPC already has the desired token rotation, lock, cooldown, and audit semantics; only application ordering changes.

## 4. Priority 2 — H-01: Site-origin configuration

### 4.1 Current resolution trace

| File / function | Current behavior |
|---|---|
| `apps/web/lib/site-origin.ts:16-20` `requiresPublicSiteOrigin` | Returns true only when `NODE_ENV=production` and `NEXT_PHASE !== "phase-production-build"`. Local build and development are exempt. |
| `apps/web/lib/site-origin.ts:27-47` `parseConfiguredSiteUrl` | Returns `undefined` for missing/blank `NEXT_PUBLIC_SITE_URL`; throws on malformed/non-absolute or non-http(s) values; does **not** require HTTPS or reject loopback. |
| `apps/web/lib/site-origin.ts:53-55` `isPublicHttpsOrigin` | Requires `https:` and rejects loopback hosts (`localhost`, `127.0.0.1`, `[::1]`, `*.localhost`). |
| `apps/web/lib/invitation-token.ts:22-40` `getSiteOrigin` | In deployed production runtime, throws if `NEXT_PUBLIC_SITE_URL` is missing/blank (`line 30`) or not public HTTPS (`line 36`). In development/build, falls back to `http://127.0.0.1:3000` when missing. Malformed values throw a raw `new URL` error (`line 33`). |
| `apps/web/lib/invitation-token.ts:42-45` `getInvitationRedirectUrl` | Calls `getSiteOrigin()` and places the raw invitation token in `/auth/callback?invitation=...`. |
| `apps/web/lib/public-site.ts:10-20` `getOptionalSiteUrl` | Catches parser errors, logs a warning, returns `null` for missing/invalid values. Does **not** enforce public HTTPS in deployed production runtime, so a configured loopback/insecure URL can pass through if present. |
| `apps/web/app/actions/membership.ts:71-142` `createInvitationAction` | Calls `getInvitationRedirectUrl` at line 92 before the create RPC. Missing/invalid origin throws an unhandled server-action error; no invitation row is created. |
| `apps/web/app/actions/membership.ts:144-241` `reissueInvitationAction` | Calls `getInvitationRedirectUrl` at line 220 inside the post-RPC delivery callback. Missing/invalid origin throws after the reissue RPC has already rotated the token (compounds M-01). |
| `apps/web/app/actions/auth.ts:77-101` `requestPasswordResetAction` | Calls `getSiteOrigin()` at line 87 without catch before `resetPasswordForEmail`. Missing/invalid production config throws an unhandled action error; no recovery email is sent. |
| `apps/web/app/layout.tsx:23-79` `generateMetadata` | `parseConfiguredSiteUrl()` returns `undefined` when missing. The production check at lines 26-36 only runs when `siteOrigin` is truthy. Missing production value is silently accepted and metadataBase/social image are omitted (`lines 38-43, 56-67, 69-74`). Malformed values throw from parser; non-public production values throw here. |
| `apps/web/app/sitemap.ts:23-53` `sitemap` | Calls `getOptionalSiteUrl`; returns `[]` when no site URL (`lines 24-27`). Missing/degraded production config yields an empty sitemap; loopback URL is not rejected by public-site helper. |
| `apps/web/app/robots.ts:9-43` `robots` | Calls `getOptionalSiteUrl`; omits `sitemap` and `host` when absent (`lines 36-41`). |
| `apps/web/app/auth/complete-session/route.ts:68-79` | Passes `process.env.NEXT_PUBLIC_SITE_URL` as an optional trusted origin to `isTrustedRequestOrigin`; request URL/host origins remain trusted. Missing value does not break this origin check. |
| `apps/web/lib/request-origin.ts:54-81` | Treats configured site URL as an additional trusted origin only if parseable HTTP(S); no change required for H-01. |

### 4.2 Required vs optional and localhost fallback determination

- **`NEXT_PUBLIC_SITE_URL` is operationally required in a deployed production runtime** and must be a canonical public HTTPS origin with no loopback host.
- It is intentionally **optional during development and `next build`** (`NEXT_PHASE=phase-production-build`) so local builds/CI can run without production configuration.
- **Localhost fallback cannot occur in deployed production through `getSiteOrigin`**: when `requiresPublicSiteOrigin()` is true, missing values throw and non-public HTTPS values throw. In development/build, fallback to `http://127.0.0.1:3000` is intentional.
- The inconsistency is that production paths using `parseConfiguredSiteUrl`/`getOptionalSiteUrl` can silently accept a missing value (layout, sitemap, robots) or accept a loopback/insecure value in metadata routes, while interactive actions throw unhandled errors. A deployed production loopback value also makes layout throw but leaves sitemap/robots potentially emitting loopback URLs.
- **Separation:** missing/invalid production environment configuration in the deployed Vercel project is an operational/configuration defect and is not fixed by code changes. The unhandled throw paths, inconsistent runtime validation, and silent metadata degradation are code defects in this PR and are addressed below.

### 4.3 Proposed change H-01.1 — centralize site-origin resolution

**Finding ID:** H-01

**Exact file paths and functions:**

- `apps/web/lib/site-origin.ts` — `requiresPublicSiteOrigin` (lines 16-20), `parseConfiguredSiteUrl` (lines 27-47), `isPublicHttpsOrigin` (lines 53-55); add a pure non-throwing resolver such as `resolveSiteOrigin(env, raw)` / `getSiteOriginResult()` returning `{ ok: true, origin } | { ok: false, code, message }`.
- `apps/web/lib/invitation-token.ts` — `getSiteOrigin` (lines 22-40) and `getInvitationRedirectUrl` (lines 42-45) should consume the shared resolver; add a non-throwing action-facing helper or origin-parameterized URL builder.
- `apps/web/app/layout.tsx` — use shared required-origin validation.
- `apps/web/lib/public-site.ts` — use shared validation instead of only `parseConfiguredSiteUrl` for deployed production.

**Current behavior:** resolution rules are duplicated and inconsistent: `getSiteOrigin` throws, `parseConfiguredSiteUrl` optionally returns undefined, `getOptionalSiteUrl` swallows errors, and layout only partially validates.

**Proposed behavior:**

- Define one source of truth distinguishing:
  - development/non-production build: optional with existing local fallback;
  - deployed production runtime: required public HTTPS origin;
  - optional metadata/build parsing: missing allowed only when production requirement is not active.
- Return safe machine-readable error codes (for example `missing_site_origin`, `invalid_site_origin`, `non_public_site_origin`) and a safe user-facing message without echoing the configured value or secrets.
- Keep `getSiteOrigin()` throwing for internal invariant callers, but implement it through the shared resolver. Expose a non-throwing result for server actions.
- Keep `getInvitationRedirectUrl` output format unchanged after validation (`/auth/callback?invitation=<token>`) so callback routing and tests remain compatible.
- Do not change `next.config.ts` security headers or `request-origin.ts` trust behavior.

**Security and reliability implications:** prevents insecure/loopback callback links in production; avoids raw `new URL` exceptions; gives actions a safe error path; preserves build/CI behavior.

**Minimal implementation approach:** add small pure resolver functions in `site-origin.ts` with relative imports and no Next dependencies, then have `invitation-token.ts`, `layout.tsx`, and `public-site.ts` call them. Keep existing exported helpers or adapt signatures with minimal churn.

**Tests required:** extend `apps/web/tests/site-origin.test.mjs` with missing/blank/malformed/http/loopback/public HTTPS cases for production runtime, build phase, and development; test redirect URL uses resolved origin; test no localhost fallback in production runtime.

**Potential regression risks:** local builds/CI without env must continue to pass; `NEXT_PHASE` behavior must remain; malformed-input error messages may change in tests; ensure `getOptionalSiteUrl` callers still work during build phase.

**Database migration necessary:** **No.**

### 4.4 Proposed change H-01.2 — controlled site-origin errors and ordering in invitation actions

**Finding ID:** H-01

**Exact file paths and functions:**

- `apps/web/app/actions/membership.ts` — `createInvitationAction` (lines 71-142, current origin call line 92) and `reissueInvitationAction` (lines 144-241, current origin call line 220).

**Current behavior:**

- `createInvitationAction` throws unhandled if site origin is missing/invalid, though before the create RPC.
- `reissueInvitationAction` throws after the reissue RPC has rotated the token, compounding M-01.
- Other delivery failures return `FormActionState` errors.

**Proposed behavior:**

- Resolve site origin via the non-throwing H-01 resolver after admin/input/service-key validation and before any database mutation or preflight side effect.
- In `createInvitationAction`, return `{ error: "Invitation links cannot be created because the public site URL is not configured. Contact the system administrator." }` (or equivalent existing style) and do not call the create RPC or email provider.
- In `reissueInvitationAction`, resolve origin before M-01 preflight/RPC; return the same controlled error and preserve the existing token/status/cooldown.
- Never call `getSiteOrigin`/`getInvitationRedirectUrl` inside the post-RPC delivery callback after this change.
- Do not expose raw environment values or internal error messages to users; log only a safe code server-side if logging is needed.

**Security and reliability implications:** missing config becomes an actionable controlled error, admin actions do not produce 500s, and existing invitations are never invalidated by configuration errors. No authorization change.

**Minimal implementation approach:** use the result-returning origin helper and build the redirect URL only after a successful result. Keep `createInvitationAction` ordering before RPC as it already is; move `reissueInvitationAction` resolution ahead of preflight/RPC. The M-01 ordering helper should return the same `{ error }` shape as other action failures.

**Tests required:** action-level/helper tests proving missing/invalid origin returns controlled error, no RPC/email call, no invitation mutation; mocks for Supabase client/admin; successful origin continues golden path.

**Potential regression risks:** error message expectations in UI/tests; ensure site-origin check does not run after an invitation has been loaded when it could mask not-found errors; repeated action behavior remains idempotent and no email sent.

**Database migration necessary:** **No.**

### 4.5 Proposed change H-01.3 — controlled password-recovery configuration error

**Finding ID:** H-01

**Exact file path and function:**

- `apps/web/app/actions/auth.ts` — `requestPasswordResetAction` (lines 77-101; current uncaught call line 87).

**Current behavior:** `getSiteOrigin()` throws before `resetPasswordForEmail`; the server action rejects with an unhandled error. Invalid email input returns a normal `FormActionState` error first.

**Proposed behavior:**

- Resolve the origin using the non-throwing H-01 resolver after validating the email schema.
- If configuration is missing/invalid, log a safe error code server-side and return a controlled, generic `FormActionState` error, e.g. `"Password recovery is temporarily unavailable. Please contact the club."`; do not call `resetPasswordForEmail`.
- Keep the existing generic success message for valid requests regardless of account existence.
- Keep Supabase error logging limited to code.

**Security and reliability implications:** avoids unhandled 500s and avoids revealing whether an account exists; prevents attempting recovery with a bad redirect URL. Generic config error does not disclose environment contents.

**Minimal implementation approach:** replace direct `getSiteOrigin()` call with result helper; map failure to `FormActionState`; preserve current schema and success path.

**Tests required:** missing/malformed/loopback origin returns controlled error and does not call `resetPasswordForEmail`; valid public origin calls reset with the canonical callback URL; Supabase error still returns generic success message; invalid email still returns schema error.

**Potential regression risks:** changing error message on missing config; ensure local dev fallback still works for password recovery; ensure no account-existence leak via differing messages for valid email vs config state.

**Database migration necessary:** **No.**

### 4.6 Proposed change H-01.4 — metadata, sitemap, and robots validation

**Finding ID:** H-01

**Exact file paths and functions:**

- `apps/web/app/layout.tsx` — `generateMetadata` (lines 23-79; condition lines 26-36).
- `apps/web/lib/public-site.ts` — `getOptionalSiteUrl` (lines 10-20).
- `apps/web/app/sitemap.ts` — `sitemap` (lines 23-53).
- `apps/web/app/robots.ts` — `robots` (lines 9-43).

**Current behavior:**

- Missing production `NEXT_PUBLIC_SITE_URL`: layout silently omits `metadataBase`/social images; sitemap returns `[]`; robots omits `sitemap`/`host`.
- Invalid/loopback production site URL: layout throws only if present and non-public; `public-site` can pass loopback/insecure values through to metadata routes.

**Proposed behavior:**

- In deployed production runtime (`requiresPublicSiteOrigin()` true), require a configured public HTTPS origin consistently:
  - `generateMetadata` should treat both missing and non-public/invalid production configuration as a configuration error (fail loudly/clearly), while still permitting development and `phase-production-build` behavior.
  - Metadata route builders should validate the same production requirement instead of silently returning empty sitemap/robots or emitting loopback/insecure absolute URLs.
- In development/build phase, preserve optional/empty metadata route behavior needed by CI/local builds. Where practical, export pure builder functions taking a resolved origin so tests can assert generated sitemap/robots output without Next runtime imports.
- Keep `getOptionalSiteUrl` naming/behavior only if its production semantics are clarified; otherwise add a production-aware helper used by sitemap/robots.
- No secret or environment value should be echoed in error responses.

**Security and reliability implications:** prevents silent production SEO/canonical degradation and prevents loopback URLs in public sitemap/robots; makes missing production config visible during smoke/deploy verification. Tradeoff: deployed pages/routes may return a configuration error until Vercel env is set; that is intentional fail-fast and must be coordinated with H-01.5.

**Minimal implementation approach:** centralize validation in `site-origin.ts`; use shared helper in `layout.tsx` and metadata route helpers. Keep Next metadata route files thin; optionally extract pure functions for unit tests. Do not change static page content.

**Tests required:** pure resolver/builders tests for production missing/invalid/loopback vs development/build; verify generated sitemap includes absolute public URLs and robots includes sitemap/host only when valid; production-like smoke test for `/sitemap.xml`, `/robots.txt`, and root metadata/canonical output.

**Potential regression risks:** local `next build` or CI without env must still succeed; production build behavior may differ by phase; avoid breaking metadata type expectations; deploy sequence must set env before rollout.

**Database migration necessary:** **No.**

### 4.7 Proposed change H-01.5 — production environment configuration (operational)

**Finding ID:** H-01

**Exact file path/function:** No repository source change; Vercel production environment configuration for `NEXT_PUBLIC_SITE_URL` and deployment verification. Local `.env.example`/development configuration remains local-only.

**Current behavior:** prior read-only deployment audit recorded production evidence consistent with missing/invalid `NEXT_PUBLIC_SITE_URL` (empty sitemap, no canonical/`og:url`, no robots sitemap line). Hosted configuration was not modified in this phase.

**Proposed behavior:** configure the canonical public HTTPS site URL for the approved production hostname in Vercel, rebuild/redeploy, and verify:
- `/sitemap.xml` contains public absolute URLs;
- `/robots.txt` contains the sitemap URL;
- page metadata includes canonical/metadata base and social image URLs;
- invitation and password recovery callback URLs use the canonical origin;
- existing `/auth/callback` and `complete-session` origin checks remain valid.

**Security and reliability implications:** required for production invite/recovery and public metadata; use only a public HTTPS origin, never localhost or an unreviewed preview URL. This is an external configuration action requiring separate approval and must not be performed as part of this planning phase.

**Minimal implementation approach:** update Vercel env settings after approval, redeploy, and run read-only smoke checks. Do not store secrets or actual environment values in this report.

**Tests required:** deployment smoke checks listed above, plus a production-like local run with a valid HTTPS origin and with missing/invalid origin to confirm controlled behavior.

**Potential regression risks:** if code fail-fast is deployed before env is configured, pages/metadata routes will report configuration errors; sequence config and code deployment deliberately. Preview deployments need their own approved scope or use build-phase exemption if appropriate.

**Database migration necessary:** **No.**

## 5. Priority 3 — M-02 and M-03: Test coverage

### 5.1 Existing tests to extend instead of duplicate

| Existing test | Extension use |
|---|---|
| `apps/web/tests/invitation-reissue.test.mjs` | Extend for M-01 ordering: preflight failure must prevent RPC/delivery and preserve state; success runs RPC then delivery; cooldown/error mapping unchanged. |
| `apps/web/tests/invitation-lifecycle.test.mjs` | Already covers `prepareInvitationDelivery` unknown/confirmed/unconfirmed/mismatch/failure; keep as the primary preflight unit suite; add origin/preflight combinations only where they test new behavior. |
| `apps/web/tests/invitation-email-flow.test.mjs` | Already covers invite/magiclink flow selection, callback hash routing, failure messages; extend only if callback route handling changes; avoid duplicating template/email helper tests. |
| `apps/web/tests/site-origin.test.mjs` | Extend for H-01 combined resolver: missing/blank/malformed/http/loopback/public HTTPS in production runtime, build phase, development; add redirect behavior. |
| `apps/web/tests/request-origin.test.mjs` | Already covers trusted origins; add cases only for complete-session route behavior or changed origin helper composition. |
| `apps/web/tests/integration/reissue-cooldown.integration.test.mjs` | Keep concurrency/reissue serialization coverage; wire into CI; add adjacent concurrency cases if needed. |
| `supabase/tests/database/phase3_super_admin_authorization.test.sql` | Extend substantially with active regular-admin denied role operations and elevated-target decisions; current file only tests profile-less dummy identity. |
| `supabase/tests/database/phase3_membership.test.sql` | Extend with core RLS/column-privilege/function-authorization and validation-state assertions that fit this suite. |
| `supabase/tests/database/phase3_invitation_lifecycle.test.sql` | Extend with invitation validation/acceptance edge states and rejected/revoked/pending profile boundary cases. |
| `supabase/tests/database/phase3_invitation_reissue.test.sql` | Keep cooldown/token rotation coverage; no duplicate app-level preflight tests here. |

If the RLS/ACL matrix becomes too large for `phase3_membership.test.sql`, add one focused `supabase/tests/database/phase3_rls_authorization_boundaries.test.sql` rather than duplicating existing happy-path lifecycle tests.

### 5.2 Proposed test work M-02.1 — CI execution of integration tests

**Finding ID:** M-02

**Exact file paths and functions:**

- `.github/workflows/checks.yml` — `workspace` job (unit tests at lines 24-31) and `database` job (lines 36-49).
- `apps/web/package.json` — scripts `test` line 11 (`node --test tests/*.test.mjs`) and `test:reissue-cooldown:integration` line 12.
- `apps/web/tests/integration/reissue-cooldown.integration.test.mjs` — `runSql` (lines 9-44) uses `pnpm exec supabase db query --workdir ...`.

**Current behavior:** `workspace` runs `pnpm --filter web test`, which excludes the `tests/integration/` directory. The `database` job starts local Supabase and runs `supabase test db` only; it never runs the web integration test.

**Proposed behavior:**

- Add a step in the CI or provider job that runs the integration test after `supabase db start` against the local database, and ensure it stops Supabase in `if: always()` cleanup.
- Ensure the database job has the tooling required by the test (`pnpm`/Node from `.nvmrc` if `pnpm exec` remains, or make the integration helper invoke the available `supabase` CLI directly with a configurable binary fallback).
- Keep the default workspace unit test glob unchanged unless new unit test files match `tests/*.test.mjs`; do not accidentally put integration tests in the default unit glob.
- Do not send outbound email or require hosted credentials in this test.

**Security and reliability implications:** concurrent/reissue serialization and cooldown logic get automatic regression coverage on every PR; no production/hosted access involved.

**Minimal implementation approach:** add `pnpm/action-setup@v4`, `actions/setup-node@v5` (`node-version-file: .nvmrc`), and `pnpm install --frozen-lockfile` as required by the database job if using `pnpm --filter web test:reissue-cooldown:integration`, or adjust `runSql` to use `supabase` from PATH in CI with an explicit `SUPABASE_CLI`/fallback. Add the test step after `supabase test db` (or before stop). Preserve `supabase stop --no-backup` under `if: always()`.

**Tests required:** CI run shows the integration test executes and passes; deliberate local run confirms it fails when cooldown/serialization is broken; existing SQL tests remain green.

**Potential regression risks:** CI time increase; missing Node/pnpm setup causes command not found; test fixture cleanup must not leave rows behind; local developer behavior must still work when `supabase` is available via pnpm.

**Database migration necessary:** **No.**

### 5.3 Proposed test work M-02.2 — authentication routes, server actions, and protected routes

**Finding ID:** M-02

**Exact file paths and functions to cover:**

- `apps/web/app/auth/complete-session/route.ts` — `POST` (lines 68-219).
- `apps/web/app/api/admin/bootstrap/route.ts` — `POST` (lines 19-95).
- `apps/web/app/actions/auth.ts` — `loginAction`, `logoutAction`, `requestPasswordResetAction`, `acceptInvitationAction`, `resetPasswordAction`.
- `apps/web/app/actions/membership.ts` — all admin/member actions (lines 71-503).
- Protected page guards: `apps/web/app/member/page.tsx`, `apps/web/app/admin/members/page.tsx`, `apps/web/app/accept-invitation/page.tsx`, `apps/web/app/pending-approval/page.tsx`, `apps/web/app/membership-unavailable/page.tsx`, `apps/web/app/reset-password/page.tsx`.
- Helpers: `apps/web/lib/membership.ts` `getMembershipAccess`, `apps/web/lib/request-origin.ts`, `apps/web/lib/auth-callback.ts`, `apps/web/lib/invitation-cookie.ts`.

**Current behavior:** existing `node:test` suites are pure helper tests; there are no automated tests for the route handlers, server actions, Supabase client integration boundaries, origin rejection/response codes, or page redirects. Direct imports of Next route/action modules are constrained by Next path aliases (`@/`), `server-only`, `next/headers`, and `next/cache`; Node 24's module mocks require the `--experimental-test-module-mocks` flag and are not currently used.

**Proposed behavior / test plan:**

1. **`complete-session` route cases:** reject missing/evil `Origin` (403) and verify trusted request URL/host/forwarded proto/configured origin acceptance; reject non-JSON content type (415); reject malformed JSON/invalid schema (400); enforce schema rules (code + implicit tokens rejected; code + invitation rejected); PKCE exchange failure (401), successful exchange requiring `getUser` verification and session save; implicit invalid/expired token (401), unconfirmed invitation email (401), invalid invitation token (400), valid implicit token + usable invitation saves session and sets HttpOnly/SameSite=Strict scoped invitation cookie; no-token branch with missing existing session (401), existing session + unusable invitation (400), existing session + usable invitation sets cookie and returns ok; assert failed checks do not save/overwrite the server session cookie where controllable.
2. **Bootstrap route cases:** missing/malformed/incorrect bearer token (401, timing-safe path), non-JSON (415), malformed body/schema (400), non-existent/unconfirmed/mismatched email account (400), RPC `bootstrap_already_completed` (409), success returns `{ ok: true, userId }` with `Cache-Control: no-store`.
3. **Auth action cases:** login schema validation, bad credentials, active/pending/rejected/revoked/profile-missing routing and sign-out for profile-missing; logout error throw and success redirect; password recovery config error controlled and generic response; accept invitation missing cookie, unconfirmed user, invalid/expired RPC state, password update failure, acceptance failure (password kept + message), success notification/cookie clear/redirect; reset-password schema, expired recovery user, updateUser error/success.
4. **Membership admin action cases:** each action returns administrator/Super Admin error before RPC for non-admin/non-Super-Admin; active admin decision/revoke/reissue/revoke-invitation paths; Super Admin grant/revoke/transfer/redirect; profile update active-only and error mapping; database error mapping.
5. **Protected route guard cases:** pure redirect resolver or page/component tests covering unauthenticated -> `/login`, pending -> `/pending-approval`, rejected/revoked -> `/membership-unavailable`, profile-missing -> `/access-denied`, active member vs admin vs super_admin access to `/member` and `/admin/members`, and `/accept-invitation` cookie/confirmation states.
6. **Browser E2E smoke (pre-production, recommended):** run against local Next + local Supabase (and optional Playwright if approved): invite creation -> callback -> accept -> pending approval -> admin approve -> member page; reject/revoke/re-invite; recovery link -> reset password; unauthorized direct URL/action denial. Keep this as a release gate if adding a browser runner is not desired in CI yet.

**Minimal implementation approach:** prefer extracting small dependency-injected pure functions/orchestrators from action/route bodies where tests need call ordering or authorization decisions (using relative imports, no Next runtime imports), and test those with existing `node:test`. For direct handler imports, either add a test script using Node's `--experimental-test-module-mocks` and path-alias-compatible test loader, or extract the route core into a relative-import helper called by the thin `route.ts`; do not add broad test frameworks without approval. If direct route/action tests require a new dependency (e.g., Vitest or Playwright), flag it for approval rather than silently adding it. Mock Supabase/Auth clients at the boundary; do not weaken production modules with test-only branches.

**Security and reliability implications:** these tests protect origin checks, cookie flags, server-side role gates, and session replacement behavior—the highest-impact boundaries in PR #3. They reduce regression risk for future UI changes and ensure hidden controls are never the only protection.

**Tests required:** the cases above, plus existing helper tests extended where applicable (`request-origin.test.mjs`, `site-origin.test.mjs`, `invitation-email-flow.test.mjs`, `invitation-lifecycle.test.mjs`) rather than duplicating pure helper coverage.

**Potential regression risks:** test-only extraction must preserve exact handler behavior and imports; mocking too much can hide real integration bugs, so pair with DB/integration and browser smoke coverage; Node module mocking is experimental and should be isolated if used.

**Database migration necessary:** **No.**

### 5.4 Proposed test work M-03.1 — database RLS, grants, and function authorization boundaries

**Finding ID:** M-03

**Exact file paths and functions:**

- Existing suites:
  - `supabase/tests/database/phase3_membership.test.sql` (plan 15; bootstrap, invitation create/accept, self/cross decision basics, role column check, transfer).
  - `supabase/tests/database/phase3_invitation_lifecycle.test.sql` (plan 16; invite existing confirmed user, accept pending, reject, re-invite, pending duplicate refusal, reissue cooldown/failed delivery, revoke metadata, accepted cannot reopen).
  - `supabase/tests/database/phase3_invitation_reissue.test.sql` (plan 8; cooldown, token preservation/rotation, latest/superseded token validity).
  - `supabase/tests/database/phase3_super_admin_authorization.test.sql` (plan 2; only profile-less dummy identity denial for grant/revoke admin).
- Final function definitions to test against: `20261211000000_phase3_membership.sql` policies/grants/lines 216-283, `20261211002000_invitation_lifecycle.sql`, `20261212151846_harden_membership_functions.sql`, `20261212153419_clear_revoked_membership_metadata.sql`.

**Current behavior:** happy-path lifecycle and some denials are covered, but many authorization boundaries are unverified.

**Proposed test matrix (extend existing suites; add one focused matrix file only if size requires):**

1. **Role/Super Admin authorization:**
   - Active regular `admin` attempting `decide_membership` on another active admin or the active Super Admin -> denied (`not_authorized` / expected error); regular admin can still decide on active member/pending profiles per intended rules.
   - Active regular `admin` attempting `grant_admin_role`, `revoke_admin_role`, and `transfer_super_admin` -> denied.
   - Pending, rejected, revoked, and profile-less identities attempting all admin RPCs -> denied.
   - Active Super Admin grants/revokes admin and transfers; old/new roles and bootstrap tracking update atomically; self and non-admin target edge cases.
   - Only one active Super Admin invariant remains enforced.
2. **RLS and table privileges:**
   - `member_profiles` SELECT visibility: self only for member/pending/revoked; active admins see all; anon denied; profile-missing denied.
   - Direct `authenticated` UPDATE on `member_profiles`: only own `display_name` for pending/active; attempts to change `email`, `role`, `status`, `approved_at`, `approved_by`, `rejected_at` denied via column privileges/RLS; revoked user's own update denied.
   - `membership_invitations` SELECT limited to active admin, and selectable columns exclude `token_hash` (assert column privileges/select behavior, not just policy); anon denied.
   - `membership_decisions` visibility self/admin; `membership_audit_events` active admin only; anon denied.
   - `member_profiles` insert/delete privileges denied to authenticated.
3. **Function execute privileges and validation:**
   - `set_invitation_delivery_status`, `find_auth_user_id`, and `bootstrap_super_admin` cannot be executed by `authenticated`/`anon`, only `service_role`.
   - `create_membership_invitation` rejects non-admin/pending/revoked/unauthenticated; validates token hash/expiry; blocks duplicate pending per normalized email; blocks existing pending/active/elevated-role profiles; permits rejected/revoked confirmed-email re-invite.
   - `validate_membership_invitation` returns `valid`, `expired`, `revoked`, `used`, `unavailable`, `invalid` for matching/wrong-email, expired, revoked, accepted, failed-delivery, malformed/missing-hash cases; no cross-user information leakage.
   - `accept_membership_invitation` rejects unconfirmed user, email mismatch, expired/revoked/used/failed-delivery invitation, already active/pending profile; accepts pending/rejected/revoked rejoin as pending; preserves single pending behavior.
   - `reissue_membership_invitation` denied for non-admin; rejected for accepted/revoked; cooldown/failed-delivery retry behavior; token rotation and audit event.
4. **Bootstrap:**
   - Only service role can bootstrap; repeat bootstrap returns `bootstrap_already_completed`; wrong/duplicate email handling; concurrent bootstrap behavior covered at integration level if feasible.

**Minimal implementation approach:** add tests directly to the existing pgTAP suites using transaction-local identities/rows and rollback; do not modify production schema. Add a focused `phase3_rls_authorization_boundaries.test.sql` only if the matrix is too large for the existing suites. Reuse existing fixture patterns and `set local request.jwt.claim.*` conventions.

**Security and reliability implications:** verifies server-side/database enforcement is not merely documented, protects against future grant/policy regressions, and tests direct-table attacks that UI hiding cannot stop.

**Tests required:** successful `supabase test db` with expanded plans; each test must roll back and not depend on hosted state.

**Potential regression risks:** pgTAP expectations can be brittle around error codes/messages; ensure tests target intended behavior rather than incidental text; keep fixtures within transaction; avoid parallel unsafe global state.

**Database migration necessary:** **No.**

### 5.5 Proposed test work M-03.2 — concurrent membership/invitation operations

**Finding ID:** M-03 / M-02

**Exact file path:** `apps/web/tests/integration/reissue-cooldown.integration.test.mjs` (extend or add sibling integration files).

**Current behavior:** existing integration test covers concurrent reissue serialization against local Supabase, but is not run by CI; other concurrency paths are only covered by transactional pgTAP tests which cannot exercise true parallel sessions.

**Proposed behavior:** add or extend integration tests for true parallel connections covering:
- two concurrent `create_membership_invitation` calls for the same email: one succeeds, the other fails without corrupting pending invariant;
- two concurrent `reissue_membership_invitation` calls: existing serialization/cooldown behavior remains;
- concurrent acceptance of the same invitation by two sessions: only one succeeds and profile/invitation states remain consistent;
- concurrent `transfer_super_admin` or `bootstrap_super_admin` attempts: one wins, no duplicate active Super Admin; concurrent `decide_membership` decision/review attempts do not corrupt state.

**Minimal implementation approach:** reuse the existing spawn/SQL fixture/cleanup pattern in the integration suite; use unique emails/UUIDs per test and explicit cleanup. Run in the CI database job per M-02.1. Keep destructive operations confined to local Supabase test database; never use hosted credentials.

**Security and reliability implications:** validates advisory locks and uniqueness/transaction guarantees under real parallel requests, reducing race-condition risk. Tests must not touch production data.

**Tests required:** all concurrency scenarios above pass in CI; repeated CI runs show no flaky lock timing; cleanup verified.

**Potential regression risks:** concurrency tests can be timing-sensitive; use deterministic barriers/row locks and adequate timeouts rather than sleeps; avoid cross-test interference through unique identifiers; database job timeout may need adjustment.

**Database migration necessary:** **No.**

## 6. Implementation order

Recommended order after explicit approval:

1. **M-01 (code + unit tests):** introduce explicit safe reissue ordering/preflight in `invitation-reissue.ts` and `membership.ts`; extend `invitation-reissue.test.mjs`; ensure existing cooldown tests stay green. This has the highest user-impact correctness fix and must be in place before H-01 action edits.
2. **H-01.1–H-01.4 (code + tests):** centralize site-origin resolution and controlled action errors; update invitation/recovery actions and metadata route validation; extend `site-origin.test.mjs` and relevant helper/action tests. Keep local build/CI behavior working.
3. **M-03.1 / M-03.2 (database tests + integration tests):** extend pgTAP suites for authorization/RLS boundaries and add concurrency cases; run `supabase test db` and integration tests locally.
4. **M-02.1 (CI wiring):** update `.github/workflows/checks.yml` tooling/steps to run integration tests and include new unit tests; run the full CI command set locally where possible.
5. **H-01.5 (operational, separate approval):** configure canonical production HTTPS `NEXT_PUBLIC_SITE_URL` in Vercel and redeploy; run production smoke checks. Do not bundle with code deploy without coordinated sequencing.
6. **Separate unrelated/disposition items:** resolve Cloudflare Workers Builds check and hosted Supabase hardening outside this targeted code plan; do not claim those fixed by this remediation.

## 7. Acceptance criteria

### M-01 acceptance criteria

- When `prepareInvitationDelivery` returns `flow: null` (including existing unconfirmed account, lookup error, invalid user ID, or email mismatch), `reissueInvitationAction` returns the preflight error and:
  - does not call `reissue_membership_invitation`;
  - does not call email/Auth send APIs;
  - does not modify the invitation's `token_hash`, `status`, `delivery_status`, expiry, or audit events;
  - does not mark the existing invitation failed or bypass/alter cooldown.
- When site origin is missing/invalid, reissue returns a controlled error and preserves the existing invitation/token.
- When email delivery is disabled, reissue returns a controlled error and preserves the existing invitation/token (if preflight check is included).
- Successful reissue still rotates the token, invalidates the previous token, audits `invitation_reissued`, and sends exactly one email with the new redirect URL.
- Genuine post-RPC delivery failure still records `failed` delivery status and permits immediate retry per existing semantics.
- Existing reissue/cooldown SQL and integration tests pass.

### H-01 acceptance criteria

- In deployed production runtime, missing, blank, malformed, non-HTTP(S), loopback, or non-HTTPS `NEXT_PUBLIC_SITE_URL` does not produce unhandled action exceptions:
  - invitation creation/reissue and password recovery return controlled `FormActionState` errors;
  - no database/email side effects occur for configuration errors.
- In deployed production runtime, metadata/layout/sitemap/robots validation consistently requires a public HTTPS origin rather than silently omitting or emitting loopback URLs; development and `phase-production-build` behavior remains compatible with local builds/CI.
- Valid public HTTPS configuration produces canonical metadata, absolute sitemap URLs, robots sitemap/host, and correctly formed invitation/recovery callback URLs.
- Existing `complete-session` origin validation and auth callback flows continue to pass tests.
- Production environment configuration is verified and documented after separate approval; no hosted settings changed in this phase.

### M-02 / M-03 acceptance criteria

- `apps/web/tests/integration/reissue-cooldown.integration.test.mjs` runs in PR CI against local Supabase and passes; cleanup always stops local Supabase.
- Unit test command runs all new unit tests; targeted route/server-action/helper tests cover origin, schema, session cookies, authorization denials, redirects, and error paths listed in Section 5.3.
- Expanded pgTAP tests pass and cover the authorization/RLS/function boundary matrix in Section 5.4 without schema changes.
- Concurrency integration tests cover parallel invitation creation/reissue/acceptance and privileged operations without flakiness across repeated runs.
- `pnpm check`, `pnpm --filter web test`, `pnpm --filter web build`, `supabase test db`, and the wired integration test all pass before merge request is reopened for approval.
- No security issue is declared fixed until tests and verification actually pass.

## 8. Worktree, report path, and Git state

- **Worktree used:** `<repo-root>` (main worktree, at reviewed commit; no isolated worktree needed for this planning-only document).
- **Commit SHA:** `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`.
- **Report path:** `docs/project-control/pr3-targeted-remediation-plan.md`.
- **Git status before:** main worktree at branch `feat/phase-2-public-website`, HEAD `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`; pre-existing status had 118 lines, 45 tracked changes, and 734 untracked paths; target plan file absent.
- **Git status after:** only this new plan document added as an untracked file under `docs/project-control/`; all pre-existing tracked modifications, deletion, and untracked work preserved. No code or migration files changed.

**Implementation has not started. Await explicit approval before making any code, test, workflow, or configuration changes.**
