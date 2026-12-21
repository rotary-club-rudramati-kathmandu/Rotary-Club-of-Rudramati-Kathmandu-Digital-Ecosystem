# Child Club Route and Component Inventory

## Routes

| Route | Purpose | Auth Required | Club Access |
|-------|---------|---------------|-------------|
| `/clubs/[slug]/` | Club dashboard | Yes | Member or Admin of club |
| `/clubs/[slug]/news` | Club news listing | Yes | Member or Admin of club |
| `/clubs/[slug]/events` | Club events listing | Yes | Member or Admin of club |
| `/clubs/[slug]/projects` | Club projects listing | Yes | Member or Admin of club |
| `/clubs/[slug]/announcements` | Club announcements listing | Yes | Member or Admin of club |
| `/clubs/[slug]/members` | Club member directory | Yes | Member or Admin of club |
| `/clubs/[slug]/profile` | User's club profile | Yes | Member or Admin of club |
| `/clubs/[slug]/admin` | Club administration | Yes | Admin of club only |

## Layout

| Component | File | Purpose |
|-----------|------|---------|
| `ClubLayout` | `app/clubs/[slug]/layout.tsx` | Club-scoped layout with navigation |
| `ClubHeader` | `components/club/club-header.tsx` | Club identity header with logo, name, admin link |

## Server Actions

| Action | File | Purpose | Authorization |
|--------|------|---------|---------------|
| `createClubAction` | `app/actions/clubs.ts` | Create a new club | Authenticated + is_active_admin() |
| `createClubMembershipAction` | `app/actions/clubs.ts` | Create/update club membership | Club admin of target club |

## Library Modules

| Module | File | Purpose |
|--------|------|---------|
| `club-access.ts` | `lib/club-access.ts` | `getClubAccess()` - determines user's access to a specific club |

## Database Migration

| File | Purpose |
|------|---------|
| `supabase/migrations/20261220000000_child_club_membership.sql` | Creates clubs, club_memberships tables, club_id on content, RLS, security-definer functions |

## Shared Package

| File | Purpose |
|------|---------|
| `packages/shared/src/types/clubs.ts` | ClubRecord, ClubMembershipRecord, ClubAccess types |
| `packages/shared/src/schemas/clubs.ts` | clubFormSchema, clubMembershipSchema, clubSlugSchema |
| `packages/shared/src/index.ts` | Exports club types and schemas |

## Database Types

| File | Changes |
|------|---------|
| `packages/database/src/database.types.ts` | Added club_role, club_status enums; clubs, club_memberships tables; club_id on content tables; create_club, create_club_membership functions |
