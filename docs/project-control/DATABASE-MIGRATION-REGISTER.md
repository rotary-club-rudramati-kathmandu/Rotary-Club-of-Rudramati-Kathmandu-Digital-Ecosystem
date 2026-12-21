# Database Migration Register

Date: 21 December 2026

| Migration | Status | Notes |
|---|---|---|
| `20261219000000_release1_content.sql` | Present in worktree | Hosted application pending approval |
| `20261219001000_fix_content_read_policies.sql` | Present in worktree | Hosted application pending approval |
| `20261221000000_portal_clubs.sql` | Present in worktree | Adds clubs, memberships, club-scoped content, RLS, helper functions |

Local `supabase db reset`: passed.
Local pgTAP tests: 5 files, 112 tests passed.
Hosted migrations: not applied.
