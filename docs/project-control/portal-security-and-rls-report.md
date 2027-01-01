# Portal Security and RLS Report

Date: 21 December 2026
Branch: `feat/portal-platform`

## Implemented

- Additive migration `20261221000000_portal_clubs.sql`.
- `clubs` and `club_memberships` tables with RLS.
- Club helper functions `private.club_role_for`, `private.is_club_admin`, `private.is_club_member`.
- Club-scoped content columns and policies.
- Club admin write policies restricted to their club.
- Main admin and club admin boundaries enforced in database and server actions.

## Database tests

- `supabase test db`: 5 files, 112 tests passed.
