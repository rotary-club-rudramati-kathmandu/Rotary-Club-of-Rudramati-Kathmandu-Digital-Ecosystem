# Deployment and Operations

**Status:** Initial direction; production plan pending.

## Initial direction

- Supabase is the initial backend platform.
- Cloudflare Pages is the preferred web-hosting target, pending validation that the chosen Next.js features work with its supported deployment model.
- Expo is the mobile development and build toolchain.
- GitHub Actions runs workspace checks and app build verification on pull requests and pushes to `main`.

## Cloudflare hosting decision

- [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) remains an option if `apps/web` can be statically exported and admin sign-in and data operations can run through the browser and Supabase. The current Next.js configuration enables Cache Components and Partial Prefetching; both must be disabled for static export.
- If admin authentication needs server-side sessions, request-time redirects, or route handlers, test a [Cloudflare Workers preview](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) with the actual sign-in, sign-out, and protected-route flow. Cloudflare currently recommends vinext, which is in beta; verify compatibility before selecting it. Use a compatible Next.js runtime host if the preview cannot meet the requirements.
- Supabase remains the backend on either path. Local development does not require a Cloudflare account.

## Operational requirements

Before production launch, document:
- Development and production Supabase projects and environment separation.
- Secret management.
- Database backup schedule and independent backup destination.
- Restore testing and recovery procedure.
- Usage and quota monitoring.
- Deployment and rollback procedure.
- Incident ownership and access recovery.

Do not place production credentials in the repository or in client-side environment variables.
