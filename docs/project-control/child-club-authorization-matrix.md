# Child Club Authorization Matrix

## Actor Types

| Actor | Authentication | Club Membership | Parent Role |
|-------|---------------|-----------------|-------------|
| Unauthenticated visitor | No | None | None |
| Authenticated, no club | Yes | None | None |
| Club member | Yes | Active member of Club X | Any |
| Club admin | Yes | Active admin of Club X | Any |
| Parent admin | Yes | None (or any) | `member_profiles.role` = admin/super_admin |
| Super Admin | Yes | None (or any) | `member_profiles.role` = super_admin |

## Route/Action Authorization

| Resource | Unauthenticated | Authenticated (no club) | Club Member | Club Admin | Parent Admin | Super Admin |
|----------|-----------------|------------------------|-------------|------------|--------------|-------------|
| `/clubs/[slug]` (dashboard) | Redirect to /login | Redirect to /access-denied | Read own club | Read own club + admin nav | Read own club | Read any club |
| `/clubs/[slug]/news` | Redirect to /login | Redirect to /access-denied | Read own club | Read own club | Read own club | Read any club |
| `/clubs/[slug]/events` | Redirect to /login | Redirect to /access-denied | Read own club | Read own club | Read own club | Read any club |
| `/clubs/[slug]/projects` | Redirect to /login | Redirect to /access-denied | Read own club | Read own club | Read own club | Read any club |
| `/clubs/[slug]/announcements` | Redirect to /login | Redirect to /access-denied | Read own club | Read own club | Read own club | Read any club |
| `/clubs/[slug]/members` | Redirect to /login | Redirect to /access-denied | Read own club | Read own club | Read own club | Read any club |
| `/clubs/[slug]/profile` | Redirect to /login | Redirect to /access-denied | Read/edit own profile | Read/edit own profile | Read/edit own profile | Read/edit own profile |
| `/clubs/[slug]/admin` | Redirect to /login | Redirect to /access-denied | Redirect to /access-denied | Manage own club | Manage own club | Manage any club |
| `create_club()` RPC | Denied | Denied | Denied | Denied (unless parent admin) | Create child club under parent | Create any club |
| `create_club_membership()` RPC | Denied | Denied | Denied | Manage own club memberships | Manage own club memberships | Manage any club memberships |

## Content Authorization

| Content Type | Public Visitor | Authenticated Member | Club Member | Club Admin |
|--------------|----------------|---------------------|-------------|------------|
| Published, visibility=public | Read | Read | Read | Read/Write (own club) |
| Published, visibility=members | Denied | Read | Read | Read/Write (own club) |
| Published, club_id=X | Denied (unless member of X) | Read (if member of X) | Read (if member of X) | Read/Write (if admin of X) |
| Draft/Archived | Denied | Denied | Denied | Read/Write (own club) |

## Cross-Club Restrictions

1. Club A member cannot access Club B's private content (club_id=B)
2. Club A admin cannot manage Club B's memberships
3. Club A admin cannot create content for Club B
4. Client-supplied `club_id` is never trusted as authorization
5. All server-side queries filter by `club_id` derived from authenticated user's memberships
