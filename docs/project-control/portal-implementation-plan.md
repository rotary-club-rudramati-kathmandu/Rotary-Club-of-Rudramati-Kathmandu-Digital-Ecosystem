# Portal Implementation Plan

Date: 21 December 2026
Branch: `feat/portal-platform`

## Phase 1: Shared contracts and database

1. Add shared club types and schemas.
2. Add `club_id` to content and media types.
3. Add migration for clubs, club memberships, content club scoping, RLS and helper functions.
4. Regenerate database types.
5. Add database tests for club boundaries.

## Phase 2: Main member portal

Routes: `/member`, `/member/news`, `/member/news/[slug]`, `/member/events`, `/member/projects`, `/member/announcements`, `/member/directory`, `/member/profile`.

## Phase 3: Affiliated club portal

Routes: `/clubs/[slug]`, news, events, projects, announcements, members, profile, admin.

## Phase 4: Administration expansion

- Create affiliated clubs.
- Assign club memberships.
- Manage club-scoped content.
- Keep main admin and club admin boundaries separate.

## Phase 5: Mobile

- Reuse the Expo member app.
- Add shared identity and club context.
- Run Expo typecheck, lint and bundle checks.

## Phase 6: Testing and release

- Unit tests.
- Integration tests.
- Database tests.
- Browser tests.
- Build checks.
- Documentation and PR.
