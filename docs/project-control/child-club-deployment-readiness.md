# Child Club Deployment Readiness

## Production Domain
`https://rcrudramatikathmandu.org.np`

## Environment Variables

| Variable | Exposure | Required | Purpose |
|----------|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase project URL (existing) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Anon key with RLS (existing) |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Canonical HTTPS origin (existing) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Admin operations (existing) |

No new environment variables required for Child Club Portal.

## Build Requirements

- Node.js 24.x (per `.nvmrc`)
- pnpm 10
- Next.js 16.5.1
- Build command: `pnpm --filter web build`

## Migration Deployment

1. Apply `supabase/migrations/20261220000000_child_club_membership.sql` to the hosted Supabase project
2. Verify RLS is enabled on `clubs` and `club_memberships`
3. Verify content tables have `club_id` column
4. Do not apply migrations directly to production; use reviewed migration process

## Vercel Configuration

- Root Directory: `apps/web` (existing)
- Framework: Next.js (existing)
- Production branch: `main` (existing)

No changes to Vercel settings required.

## Smoke Test Plan

1. Deploy to Vercel Preview
2. Create a test Child Club via Super Admin
3. Invite a member to the Child Club
4. Verify member can access `/clubs/[slug]/` dashboard
5. Verify member cannot access `/clubs/[other-slug]/` (cross-club isolation)
6. Verify club admin can access `/clubs/[slug]/admin`
7. Verify non-admin cannot access `/clubs/[slug]/admin`

## Rollback

1. Redeploy previous known-good build
2. Database changes are additive; no data loss on rollback
3. If migration must be reversed, prepare a separate reversal migration

## Known Blockers

- Local Supabase stack not available; RLS tests not run against live database
- No browser/responsive tests performed
- No accessibility audit performed
