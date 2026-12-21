# Child Club Organization and Role Model

## Organization Entities

### Parent Rotary Club
- Represented as a `clubs` row with `parent_club_id IS NULL`
- Status: `active`
- The primary Rotary Club of Rudramati Kathmandu

### Child Club
- Represented as a `clubs` row with `parent_club_id` referencing the parent club
- Each Child Club is affiliated with exactly one parent club
- Status: `active` or `inactive`

### Individual Members
- Represented by `auth.users` (Supabase Auth identity)
- One identity per person
- Club membership is tracked separately via `club_memberships`

### Club Membership
- `club_memberships` table links a user to a club
- Fields: `club_id`, `user_id`, `role` (member|admin), `status` (active|inactive)
- Unique constraint on `(club_id, user_id)` prevents duplicate memberships
- A person may belong to multiple clubs
- Membership in a Child Club is distinct from parent Rotary membership

## Roles

| Role | Scope | Can |
|------|-------|-----|
| `member` | Club-scoped | View club content, see member directory, edit own profile |
| `admin` | Club-scoped | Manage club memberships, view club admin dashboard |
| `super_admin` | Global | Create clubs, manage any club, bootstrap platform |

## Authorization Rules

1. A user's club access is determined by their `club_memberships` row, not by `member_profiles.role`
2. `member_profiles.role` (member/admin/super_admin) governs parent-level access only
3. `club_memberships.role` (member/admin) governs club-scoped access only
4. A Child Club admin cannot administer another club
5. A Child Club admin cannot grant themselves `super_admin` or parent-level `admin` privileges
6. Parent club admins (`member_profiles.role = 'admin'`) can create Child Clubs under the parent
7. Super Admin can create clubs under any parent or create top-level clubs

## Multiple Affiliations

A person may have active memberships in multiple clubs simultaneously. Each membership is independent:
- Membership in Club A does not imply membership in Club B
- Membership in a Child Club does not imply parent Rotary membership
- Parent Rotary membership does not imply Child Club membership
- Roles are club-specific: a person can be `admin` in Club A and `member` in Club B

## Pending/Inactive States

- `club_memberships.status` = `active`: full club access
- `club_memberships.status` = `inactive`: no club access
- `clubs.status` = `active`: club is visible and usable
- `clubs.status` = `inactive`: club is hidden from listings
