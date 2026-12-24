# Email Notification Preview Verification

Date: 2026-12-24

## Branch and publication

- Branch: `feat/centralized-email-notifications`
- Base commit: `609cea767dc3b03b02d163e4a5e3d5b184a7daeb7b7828a434d79faa8320d68f`
- Feature commit SHA: `7c9c7dd4c065a27ef35b771fc3f16d5539306f32659460cc127204b6efcdf19a`
- Push result: **success** (`git push -u origin feat/centralized-email-notifications`, exit 0; remote branch head matched the feature commit SHA).
- No direct push to `main`; no force push; no production deploy; no pull request created.

## Vercel Preview

- Project (context): `prj_IA95aKlKXbFZ5SiYmlVuUlGsUqYB` (Vercel scope observed: `aura-ff3b`)
- Preview URL: `https://rotary-club-of-rudramati-kathmandu-digital-git-1b4d7e-aura-ff3b.vercel.app`
- Vercel dashboard deployment reference: `93r4gebexgNXf7uKjxhVb22Pruzc`
- Dashboard URL: `https://vercel.com/aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem/93r4gebexgNXf7uKjxhVb22Pruzc`
- Deployment commit SHA: `7c9c7dd4c065a27ef35b771fc3f16d5539306f32659460cc127204b6efcdf19a`
- Build status: **success** reported by Vercel through the GitHub commit status for the exact feature commit:
  - Context `Vercel`, state `success`, description `Deployment has completed`, timestamp `2026-12-24T10:16:15Z`.
  - `Vercel Preview Comments` check completed with conclusion `success`.
- Preview URL was obtained from the Vercel Preview Comments check feedback link and verified live with `curl`.

### Preview access result

- `GET https://rotary-club-of-rudramati-kathmandu-digital-git-1b4d7e-aura-ff3b.vercel.app/` returns `HTTP/2 302` with `location: https://vercel.com/sso-api?...` (Vercel Authentication / SSO).
- `GET .../admin/email-notifications` returns the same `HTTP/2 302` SSO redirect.
- No SSO bypass, production credential, or unauthorized access was attempted.

### Build and runtime log access

- Vercel build and runtime logs could **not** be inspected:
  - Connected Vercel accounts `vercel_clew-mapo` and `vercel_effund-newar` returned `forbidden` / `invalidToken`.
  - Account `vercel_octine-laical` returned `Deployment not found` for direct lookup and `Not authorized ... scope "aura-ff3b" ... SAML` for project deployment listing; team list was empty.
  - No `vercel` CLI is installed locally.
- Therefore "deployment completed successfully" is based on the GitHub Vercel commit status and Preview Comments check, not on inspected build logs.
- Separate non-Vercel check observed: `Workers Builds: rotary-club-of-rudramati-kathmandu-digital-ecosystem` (Cloudflare) completed with `failure`. This is not the Vercel deployment; it was not changed or investigated in this task.

## Local production server smoke test

The production build was started locally with `next start` and dummy non-secret test environment values (not Preview and not production):

- `/` returned `200`.
- `/admin/email-notifications` emitted an RSC redirect to `/login` (`NEXT_REDIRECT;replace;/login;307`) through the existing admin access check when unauthenticated. In the dummy local environment, metadata also logged `NEXT_PUBLIC_SITE_URL must be configured in production`, which is an expected local configuration gap, not a Preview result.
- `/api/cron/email-notifications` with no authorization returned `401`; wrong bearer returned `401`; correct dummy bearer reached the worker and returned `503` because real notification storage/migration is unavailable with dummy Supabase config.
- `GET /api/webhooks/resend` returned `405` (POST-only route).

## Browser and Preview verification not completed

The following could not be verified in the deployed Preview because Vercel SSO blocked access and no authorized Preview session was available:

- Public pages in Preview and confirmation that public design is unchanged in the deployed build.
- Runtime logs for Preview requests/errors.
- Authenticated admin/super-admin view of the Email Notifications interface.
- Template preview rendering in Preview.
- Draft save producing no notification event in Preview.
- Publishing producing one logical event in Preview.
- Disabled delivery producing no send in Preview.
- Client/response inspection for secret exposure in Preview.
- Invitation behavior in Preview.

No Preview database migration was applied. If Preview uses a database that matches production/staging baseline, the new notification tables and routes will report configuration/migration limitations until the migration is reviewed and applied. No real email was sent.

## Remaining owner actions for Preview verification

1. Grant authorized access to Vercel scope `aura-ff3b` (or fix the connected integration token) so build/runtime logs can be inspected.
2. Provide an authorized way to pass Vercel Preview protection (for example an authorized session or approved access method) without sharing production credentials.
3. Optionally apply the reviewed migration to a controlled Preview/test database with safe test data before exercising queue/history checks.
4. Keep `EMAIL_DELIVERY_ENABLED` off in Preview unless a controlled test recipient and explicit approval are provided.
