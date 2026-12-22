# Dashboard Governance Plan

**Evidence snapshot:** 19 December 2026, 03:06 NPT

## 1. Purpose

The administration dashboard is the club's operational control center for membership, content and media. It must show truthful data, expose only implemented actions, and enforce every permission on the server and in PostgreSQL RLS. UI visibility alone is never a security control.

## 2. Role responsibilities and access

| Role | Scope | Dashboard access | Enforcement |
|---|---|---|---|
| Member | Own account, active-member content and directory | No admin pages. `/admin` redirects to `/access-denied`. | Server layout checks use `getMembershipAccess()`; admin RLS/RPCs deny writes. |
| Pending member | Membership status only | Redirected to `/pending-approval`; no admin pages. | Membership status check plus RLS; directory RPC denies. |
| Rejected / revoked | Status page only | Redirected to `/membership-unavailable`. | Status check plus RLS. |
| Club Admin (`admin`) | Membership and content operations | `/admin/members`, email previews, projects, events, news, announcements, media. `/admin` overview redirects to `/admin/members`. | Server-side active-admin check in content/membership actions; admin RLS policies. |
| Super Admin (`super_admin`) | Everything a Club Admin can do plus platform-level overview, role grant/revoke and Super Admin transfer | `/admin` overview + Club Admin workspaces. | Same checks plus role checks and existing database RPC authorization. |

Rotary board designations (President, Secretary, etc.) are club data, not system roles. Do not map board titles to `admin` or `super_admin` automatically.

## 3. Navigation model

Defined in `apps/web/content/admin-navigation.ts`:

- **Workspace:** Overview (super admin), Members (admin), Email previews (admin).
- **Club operations:** Projects, Events & Meetings, News & Articles, Announcements, Media Library (admin).
- **Administration:** Roles & Permissions and Settings are marked `available: false` with explanatory notes; existing role controls live on Members and settings are environment-managed. No dead links.

Navigation filtering is presentation only. Each page and server action repeats the access check.

## 4. Module governance

### Overview (`/admin`)
- Read-only snapshot from live tables: total members, active, pending, declined/revoked, pending invitations (unexpired), failed deliveries, recent membership audit entries, published public projects, upcoming public events, published public news, public announcements.
- Empty/error state: if data queries fail, show "Overview unavailable" instead of false numbers.
- Known gap: no system health section beyond delivery failure count; no content-edit audit activity feed.

### Members (`/admin/members`)
- Lists pending, active and inactive profiles (`.range(0, 99)` — 100-row cap; add pagination before data grows).
- Actions: create invitation, reissue, revoke invitation; approve/decline pending member; revoke member; grant/revoke admin; transfer Super Admin; reinvite inactive member.
- Invitation email delivery now requires `EMAIL_DELIVERY_ENABLED=true`; otherwise the invitation is saved and marked failed with a clear message and can be reissued.
- Every decision is revalidated in PostgreSQL; failures return safe messages.
- Audit: `membership_audit_events` records membership actions. Verify coverage in DB tests and after role changes before production.

### Content (`/admin/projects`, `/news`, `/events`, `/announcements`)
- Create/edit form fields validated by shared Zod schemas; slug uniqueness handled with safe duplicate message.
- Status: draft vs published. Visibility: public vs members. Public site reads published + public only; member RLS adds published + members for active members.
- Delete uses a confirmation form and redirects to the module list.
- Server action sets `published_at` to now when status is published; saving an already-published item resets the timestamp, and update payload currently sets `created_by`/`author_id` to the current user. These are P3 data-quality issues to fix later.
- Content changes are not yet written to an audit table.

### Media (`/admin/media`)
- `club-media` bucket is public-read; uploads limited to JPEG/PNG/WebP/GIF ≤ 5 MB; admin-only write/delete by storage policy.
- Upload inserts `media_assets` metadata; failed insert removes the uploaded object.
- UI lists uploaded assets with public URL; no delete button in the media library yet.
- Member-only media protection is not provided at file level; treat bucket as public.

### Email previews (`/admin/email-previews`)
- Internal preview of templates; no email sending. In production requires `EMAIL_PREVIEWS_ENABLED=true` and active admin. Open in local/dev for QA.

## 5. Data and reporting requirements

- Counts must come from live queries. Never fabricate statistics.
- Public-facing counts filter `status=published` and `visibility=public`; upcoming events compare `starts_at` with current time.
- Reports should remain read-only unless a workflow exists.
- Personal data minimization: display only names, emails and role/status needed for administration. Do not add analytics tracking with member PII.

## 6. Security requirements

- Supabase service-role key stays server-only; browser/mobile use anon/publishable key.
- Every server action calls `adminContext()`/`isActiveAdministrator()` before writing.
- RLS on `projects`, `news_articles`, `announcements`, `events`, `media_assets`, `club-media` storage objects; membership tables continue existing Phase 3 policies.
- Admin access is redirect-based in pages and error-based in actions. Test unauthorized direct URL and direct action attempts after any change.
- Avoid exposing internal error messages; map known DB errors to safe text.

## 7. Responsive and accessibility behavior

- Admin layout hides public header/footer via `data-admin-portal`, uses sidebar on `lg` and header on smaller screens.
- Forms use labels, required fields, focus styles and inline feedback. Tables are card lists at narrow widths.
- Admin sidebar items with planned status are disabled labels, not focusable broken links.
- Before release: verify keyboard navigation, focus rings and contrast on admin pages at 390px and 1280px.

## 8. Future improvements (not Release 1 blockers unless approved)

1. Content audit log and publish/unpublish history.
2. Media delete UI and cleanup of unused files.
3. Pagination/search on members, invitations and content lists.
4. System health card (Supabase reachability, storage config, email configuration flag) with no secret exposure.
5. Settings reference page that explains environment-managed settings safely.
6. Preserve original creator and first-publish timestamp on edits.
