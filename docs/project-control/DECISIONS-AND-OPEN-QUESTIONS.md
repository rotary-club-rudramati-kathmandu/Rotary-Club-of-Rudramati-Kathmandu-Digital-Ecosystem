# Decisions and Open Questions

Date: 21 December 2026

## Decisions

- Use one Supabase project for identity, membership, content, storage, and authorization.
- Keep club membership separate from main membership.
- Scope content with `club_id NULL` for parent content and non-null for one club.
- Enforce authorization in RLS, server actions, and data access.
- Keep production email disabled until approved.
- Keep mobile deployment paused until approved.
- Do not merge without explicit approval.

## Open questions

- Who will complete the initial Super Admin bootstrap?
- When will hosted migrations be approved?
- Which club safeguarding rules apply to minor profiles and photos?
- Who will complete mobile export verification?
