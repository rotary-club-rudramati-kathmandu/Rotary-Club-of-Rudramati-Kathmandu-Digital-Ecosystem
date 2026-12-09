# Deployment and Operations

**Status:** Initial direction; production plan pending.

## Initial direction

- Supabase is the initial backend platform.
- Cloudflare Pages is the preferred web-hosting target, pending validation that the chosen Next.js features work with its supported deployment model.
- Expo is the mobile development and build toolchain.
- GitHub Actions will run automated checks after the workflows are configured.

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
