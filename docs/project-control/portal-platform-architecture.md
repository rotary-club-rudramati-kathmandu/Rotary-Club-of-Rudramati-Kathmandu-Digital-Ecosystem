# Portal Platform Architecture

Date: 21 December 2026
Branch: `feat/portal-platform`

## Product shape

The platform has four connected experiences:

1. Public website.
2. Main Rotary Member Portal.
3. Affiliated Child Club portal.
4. Role-based administration platform.

All experiences use one Supabase project for identity, membership, content, storage and authorization.

## Identity model

- Supabase Auth owns user identity and password recovery.
- `public.member_profiles` owns main-club membership state and role.
- A person may have one main membership record.
- A person may have zero or more affiliated club memberships through `public.club_memberships`.
- Club membership does not imply main membership.
- Main membership does not imply membership in any affiliated club.

## Club hierarchy

- `public.clubs` stores the parent Rotary club and affiliated clubs.
- A club with `parent_club_id IS NULL` is the parent club.
- A club with `parent_club_id` set is an affiliated club of that parent.
- A club has status `active` or `inactive`.

## Membership model

Main membership statuses: `pending`, `active`, `rejected`, `revoked`.
Main roles: `member`, `admin`, `super_admin`.
Affiliated club roles: `member`, `admin`.
Affiliated club statuses: `active`, `inactive`.

A user can belong to multiple clubs. Authorization is always checked for the requested club.

## Content ownership

Content tables are `projects`, `news_articles`, `announcements`, `events` and `media_assets`.
Each content row has `club_id NULL` for parent-level content and a non-null `club_id` for one affiliated club.

## Authorization layers

1. Supabase Auth session.
2. `member_profiles` status and role.
3. `club_memberships` status and role.
4. PostgreSQL RLS and security-definer functions.
5. Server-side route and action checks.

UI visibility is not authorization.

## Mobile

Mobile uses the same Supabase identity and data contracts. It does not create a second permission system.

## Migration strategy

All schema changes are additive. Existing records remain valid. Migrations are tested in a local database before hosted use.
