# Email Notification Security Review

## Scope

Review of the centralized notification migration, queue, audience resolver, renderer, provider adapter, webhook route, cron route, invitation changes, and admin controls.

## Controls implemented

### Authorization and privilege separation

- Queue, event, delivery, settings, and suppression tables have RLS enabled with no client policies.
- Table privileges are revoked from `public`, `anon`, and `authenticated`; only `service_role` is granted access.
- Claim RPCs are `SECURITY DEFINER`, set an empty `search_path`, and check `auth.role() = 'service_role'`; non-service callers raise `42501`.
- Admin server actions call the existing membership access check. Settings changes and test sends require active `super_admin`; retry and read access require active `admin` or `super_admin`. No new role was added and no existing role was weakened.
- The admin test-send form has no recipient input. The only recipient is the server-configured `EMAIL_TEST_RECIPIENT_ADDRESS`.
- Audiences are resolved on the server from database rows and server environment values. Client-provided recipient lists are never trusted.

### Invitation security

- Invitation delivery remains Supabase Auth owned, preserving secure one-time token creation, expiry, existing-user handling, and acceptance flow.
- Raw invitation tokens are not stored in notification payloads, logs, error messages, or admin responses.
- Invalid email addresses are rejected before provider calls.
- `createSupabaseAdminClient` validates key type and project reference without logging or returning key values. Invitation actions validate configuration before creating/reissuing records.
- Error messages from RPC/provider failures are replaced with safe messages; tests assert raw errors and tokens do not leak.

### Content privacy and escaping

- Club content notifications go only to active approved members with valid, non-suppressed emails. Pending/rejected/revoked profiles are excluded.
- Private membership lifecycle messages go only to the affected member, never the whole club.
- Admin failure alerts go only to valid configured admin addresses.
- Delivery history masks recipient addresses in the UI.
- Template rendering requires declared variables, HTML-escapes untrusted values, rejects unsafe URL schemes, and produces plain text. Missing variables and unsafe URLs throw controlled render errors.
- User-generated content is not inserted as raw HTML.

### Queue integrity and idempotency

- Event idempotency keys are unique; delivery rows are unique per `(event_id, recipient_email)` and carry a deterministic key.
- Trigger inserts use `ON CONFLICT (idempotency_key) DO NOTHING`; delivery inserts use `ON CONFLICT DO NOTHING`, preventing duplicates from retries or repeated submissions.
- Workers claim work with `FOR UPDATE SKIP LOCKED`, preventing two workers from claiming the same job.
- Stale `processing` work older than 10 minutes is recovered as failed/dead based on attempts.
- Retries are bounded (max 5 attempts, exponential backoff capped at 360 minutes); permanent failures move to `dead`.
- Delivery payloads contain IDs and sanitized content fields, not secrets or raw tokens.

### Delivery truthfulness and suppression

- `sent` means provider accepted the message; it is not treated as delivered.
- Only signed webhook events update `delivered`, `bounced`, or `complained`.
- Bounce and complaint events add lowercased suppressions; suppressed recipients are excluded by audience resolution.
- Disabled delivery records `skipped` with a safe reason and never claims delivery. Invitation delivery does not call Auth when disabled.
- Provider API keys, webhook secrets, cron secrets, and bearer tokens are not logged or returned.

### Webhook and cron endpoints

- Resend webhook verifies `svix-id`, `svix-timestamp`, and `svix-signature` using HMAC-SHA256 over the raw request body with timing-safe comparison and 5-minute timestamp tolerance.
- Missing secret returns 503; invalid/missing/stale signature returns 401; malformed JSON/events return 400. Unknown message IDs are acknowledged without mutation.
- Cron route requires `Authorization: Bearer <CRON_SECRET>`; missing configuration returns 503, wrong authorization returns 401.

### Safe defaults

- `EMAIL_DELIVERY_ENABLED=true` and the database switch must both be enabled for application email sending. Both default to off.
- Admin alert recipients are empty unless the environment flag is true.
- `.env.example` contains names only; no secret values are committed.
- Migration is additive and has not been applied to production or staging.

## Residual risks and required owner controls

1. **Production invitation 401**: Exact Vercel environment values were not inspectable. The owner must verify the service-role key role and project reference and run an authorized controlled test. Code diagnostics reduce silent misconfiguration but cannot repair a wrong deployed secret.
2. **DNS authentication**: Historical duplicate DKIM at `resend._domainkey` was not changed. Sending-domain readiness is unproven; verify DNS in Resend before enabling real sends.
3. **Webhook registration**: `RESEND_WEBHOOK_SECRET` must be configured and the endpoint registered in Resend. Without it, deliveries stay `sent` and bounces/complaints cannot suppress addresses.
4. **Cron scheduling**: The protected cron route is implemented but not scheduled. Configure an external schedule with `CRON_SECRET` for unattended retry/recovery.
5. **Migration review**: The SQL migration and claim RPCs passed static tests only, not execution against Postgres in this environment. Review and apply in a controlled environment before enabling delivery.
6. **Preview/test recipient**: Test sends require `EMAIL_DELIVERY_ENABLED=true` and a controlled `EMAIL_TEST_RECIPIENT_ADDRESS`; do not enable this in Preview unless explicitly approved.
7. **Legacy preview routes**: Existing `/admin/email-previews` routes remain behind existing admin/preview gates for compatibility. They send no email and were not removed to avoid breaking existing consumers.
8. **Retry scope**: Admins can retry failed/dead/skipped deliveries, which can resend a legitimate notification. This is intentional and role-restricted; retries remain idempotent at the queue/delivery level but a manual retry after a delivery failure can produce a duplicate provider attempt.

## Verdict

No blocking security defect was found in the implemented code for a disabled-delivery Preview review. Production enablement remains blocked on owner credential verification, migration execution, DNS verification, webhook registration, cron scheduling, and an authorized controlled delivery test.
