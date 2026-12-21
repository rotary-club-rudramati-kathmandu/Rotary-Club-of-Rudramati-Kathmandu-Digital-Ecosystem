# Child Club Data and Migration Register

## Migration

**File:** `supabase/migrations/20261220000000_child_club_membership.sql`
**Type:** Additive (no existing tables modified)
**Order:** After `20261219001000_fix_content_read_policies.sql`

### New Types

| Type | Values |
|------|--------|
| `public.club_status` | `active`, `inactive` |
| `public.club_role` | `member`, `admin` |

### New Tables

| Table | Key Columns | RLS |
|-------|-------------|-----|
| `public.clubs` | id, name, slug, description, website, email, logo_url, parent_club_id, status, created_by, created_at, updated_at | Enabled |
| `public.club_memberships` | id, club_id, user_id, role, status, created_at, updated_at | Enabled |

### Modified Tables

| Table | Change |
|-------|--------|
| `public.projects` | Added `club_id uuid REFERENCES clubs(id) ON DELETE SET NULL` |
| `public.news_articles` | Added `club_id uuid REFERENCES clubs(id) ON DELETE SET NULL` |
| `public.announcements` | Added `club_id uuid REFERENCES clubs(id) ON DELETE SET NULL` |
| `public.events` | Added `club_id uuid REFERENCES clubs(id) ON DELETE SET NULL` |
| `public.media_assets` | Added `club_id uuid REFERENCES clubs(id) ON DELETE SET NULL` |

### New Indexes

- `clubs_parent_club_id_idx` on `clubs(parent_club_id)`
- `clubs_status_idx` on `clubs(status)`
- `club_memberships_club_id_idx` on `club_memberships(club_id)`
- `club_memberships_user_id_idx` on `club_memberships(user_id)`
- `club_memberships_status_idx` on `club_memberships(status)`
- `projects_club_id_idx` on `projects(club_id)`
- `news_articles_club_id_idx` on `news_articles(club_id)`
- `announcements_club_id_idx` on `announcements(club_id)`
- `events_club_id_idx` on `events(club_id)`
- `media_assets_club_id_idx` on `media_assets(club_id)`

### New Functions

| Function | Security | Purpose |
|----------|----------|---------|
| `private.club_role_for(uuid)` | security definer | Returns user's role in a club |
| `private.is_club_admin(uuid)` | security definer | Returns true if user is club admin |
| `public.create_club(text, text, text, text, text, uuid)` | security definer | Create a club (Super Admin or parent admin only) |
| `public.create_club_membership(uuid, uuid, club_role, club_status)` | security definer | Create/update a club membership |

### RLS Policies

| Table | Policy | Condition |
|-------|--------|-----------|
| `clubs` | `clubs_read_active` | `status = 'active'` (select, all authenticated) |
| `clubs` | `clubs_admin_all` | `is_active_admin()` (all, admin only) |
| `club_memberships` | `club_memberships_read_own_or_club_admin` | `user_id = auth.uid()` OR `is_club_admin(club_id)` |
| `club_memberships` | `club_memberships_write_own_or_club_admin` | Same as read |

### Rollback

Drop tables `club_memberships` and `clubs`, remove `club_id` columns from content tables, drop custom types and functions. Migration is forward-only; no reversal migration provided.

## Migration Sequence

1. `20261220000000_child_club_membership.sql` — clubs + club_memberships + RLS
2. Future: `20261221000000_club_content_management.sql` — club-scoped content creation (pending product decision)

## Production Deployment

Never apply migrations directly to production. Apply via reviewed migration process in Supabase dashboard or CLI.
