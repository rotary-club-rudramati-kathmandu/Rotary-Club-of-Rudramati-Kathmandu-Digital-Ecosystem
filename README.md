# Rotary Club of Rudramati Kathmandu Digital Ecosystem

One workspace for the club’s public website, protected administration dashboard, member mobile app, and shared backend. The Next.js and Expo starter apps are in place. Club features, sign-in, and the application database schema are the next phase.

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

The starter apps require no environment files, hosted credentials, or local database. For native Expo testing and bundling, see [the mobile guide](apps/mobile/README.md). For backend work, follow [the local Supabase guide](supabase/README.md).

## Where to work

| Path | Owns |
| --- | --- |
| [`apps/web`](apps/web/) | Next.js public site and the future admin dashboard |
| [`apps/mobile`](apps/mobile/) | Expo Router screens for the iOS and Android member app |
| [`packages/shared`](packages/shared/) | Framework-independent validation, types, and utilities |
| [`packages/database`](packages/database/) | Generated Supabase database types once migrations exist |
| [`supabase`](supabase/) | Local backend config, migrations, and synthetic seed data |
| [`rotary-monorepo-v1-docs`](rotary-monorepo-v1-docs/docs/README.md) | Project scope, approved architecture, and decisions |

Run `pnpm check` before opening a PR. GitHub Actions also runs the Next.js production build and exports Expo bundles. See [Contributing](rotary-monorepo-v1-docs/CONTRIBUTING.md) for branching and code boundaries.

## First development milestone

The proposed first feature is announcement publishing: an authorized admin publishes an announcement, public announcements appear on the website, and approved members can also read member-only announcements in the app. Confirm the milestone, member onboarding, and admin permissions with the project owner before implementing the schema or access rules. See the [development roadmap](rotary-monorepo-v1-docs/docs/04-development-roadmap/README.md).
