# Rotary Club of Rudramati Kathmandu Digital Ecosystem

One workspace for the club’s public website, protected administration dashboard, member mobile app, and shared backend. The public website, invite-only member area, membership administration, admin content/media modules, Expo member app, and local Supabase schema are implemented in the working tree. Hosted migration, production email/domain and deployment remain pending.

## Start here

1. Clone this repository using your GitHub account and create a feature branch from `main`.
2. Install Node.js 24 (24.3.0 or newer in the 24.x series) and pnpm 10.34.9. With `nvm`, run `nvm install` and `nvm use` from the repo root. If pnpm is missing, run `npm install --global pnpm@10.34.9`.
3. From the repo root:

   ```sh
   pnpm install --frozen-lockfile
   pnpm check
   ```

4. Start the apps in separate terminals as needed:

   ```sh
   pnpm dev:web       # Next.js at http://localhost:3000
   pnpm dev:mobile    # Expo dev server; press w for a browser preview
   ```

The public site runs without backend configuration or hosted credentials. The member area and invitation flow require `apps/web/.env.local` and a running local or hosted Supabase project; follow [the local Supabase guide](supabase/README.md) and the [Phase 3 guide](docs/phase-3-auth-membership.md). For native Expo testing and bundling, see [the mobile guide](apps/mobile/README.md).

## Where to work

| Path | Owns |
| --- | --- |
| [`apps/web`](apps/web/) | Next.js public site, member area, and membership administration |
| [`apps/mobile`](apps/mobile/) | Expo Router screens for the iOS and Android member app |
| [`packages/shared`](packages/shared/) | Framework-independent validation, types, and utilities |
| [`packages/database`](packages/database/) | Generated Supabase database types from the migrated schema |
| [`supabase`](supabase/) | Local backend config, migrations, and synthetic seed data |
| [`rotary-monorepo-v1-docs`](rotary-monorepo-v1-docs/docs/README.md) | Project scope, approved architecture, and decisions |

Run `pnpm check` before opening a PR. GitHub Actions also runs the web unit tests, the Next.js production build, the Expo bundle export, and the Supabase database regression tests. See [Contributing](rotary-monorepo-v1-docs/CONTRIBUTING.md) for branching and code boundaries.

## Current status

- Phase 1 and Phase 2 delivered the public website and content foundation.
- Phase 3 delivered invite-only authentication, invitations, membership
  approval, role administration, RLS, and database regression tests. See the
  [Phase 3 guide](docs/phase-3-auth-membership.md).
- The mobile member app is implemented locally and verified on Expo web; physical iPhone/Android testing is still pending. Content modules (projects, news, events, announcements, media) are wired to local Supabase only; the new migrations have not been applied to hosted Supabase.
- The hosting platform is **Vercel** (Next.js web app in `apps/web`, deployed via Vercel GitHub integration). Cloudflare is not used for application hosting or deployment; Cloudflare may still be used independently for DNS if chosen. Vercel project setup, environment variables, existing hosted Supabase Auth URL/redirect configuration, SMTP, secrets, Super Admin bootstrap, and backup/rollback procedures still require configuration and verification. See the
  [Vercel deployment runbook](docs/deployment/vercel-deployment.md), the
  [deployment readiness runbook](docs/deployment-readiness.md), and the
  [development roadmap](rotary-monorepo-v1-docs/docs/04-development-roadmap/README.md).
