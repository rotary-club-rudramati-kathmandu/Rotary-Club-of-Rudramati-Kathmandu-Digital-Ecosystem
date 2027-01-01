# Portal Data Contracts

Date: 21 December 2026
Branch: `feat/portal-platform`

## Main identity

`MemberProfile`: id, email, display_name, role, status, created_at, updated_at, approved_at.

## Affiliated clubs

`ClubRecord`: id, name, slug, description, website, email, logo_url, parent_club_id, status, created_by, created_at, updated_at.

`ClubMembershipRecord`: id, club_id, user_id, role, status, created_at, updated_at.

## Content

All content records gain `club_id: UUID | null`.
`NULL` means parent-level content. A non-null value means content belongs to one affiliated club.

## Access results

`MembershipAccess`: unauthenticated, profile-missing, pending, rejected, revoked, active.

`ClubAccess`: unauthenticated, no-access, club-member, club-admin.

## Shared rules

- Date and time values use ISO 8601.
- Slugs use lowercase letters, numbers and hyphens.
- Content status uses `draft`, `published` or `archived`.
- Content visibility uses `public` or `members`.
- Server actions return `{ message }` on success or `{ error }` on failure.
