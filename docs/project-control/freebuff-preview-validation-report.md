# Freebuff Preview Validation Report

**Owner:** Freebuff
**Status:** Template — to be executed against a Vercel Preview deployment of the approved release candidate.
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6`
**Baseline commit:** `062eea6` (PR7 candidate)
**Preview URL:** _to be filled_
**Validation date:** _to be filled_
**Validator:** _to be filled_

## 1. Scope and method

- Web application only (`apps/web`). Mobile deferred.
- Read-only validation; no production settings changed.
- Test widths: desktop (>=1280px), tablet (768-1024px), mobile (375-430px).
- Test roles: signed-out, pending member, active member, Club Admin, Super Admin.
- Keep `EMAIL_DELIVERY_ENABLED=false`; verify records and preview pages, not inboxes.

## 2. Automated checks (run on candidate)

| Check | Result | Notes |
|---|---|---|
| `pnpm lint` | _to be filled_ | Expected: 0 errors, 3 `<img>` warnings |
| `pnpm typecheck` | _to be filled_ | |
| `pnpm --filter web test` | _to be filled_ | PR6 91/91; PR7 repro pending |
| `pnpm --filter web build` | _to be filled_ | Expected: exit 0 |
| GitHub Actions `workspace` | _to be filled_ | |
| GitHub Actions `database` | _to be filled_ | |
| `supabase test db` | _to be filled_ | Expected: 5 files, 112+ tests |

## 3. Route validation (HTTP status)

### Public

| Route | Expected | Actual | Notes |
|---|---|---|---|
| `/` | 200 | | |
| `/about` | 200 | | |
| `/leadership` | 200 | | |
| `/areas-of-focus` | 200 | | |
| `/projects` | 200 | | |
| `/projects/[slug]` (each) | 200 | | |
| `/events` | 200 | | |
| `/events/[slug]` (each) | 200 | | |
| `/news` | 200 | | |
| `/news/[slug]` (each) | 200 | | |
| `/announcements` | 200 | | |
| `/membership` | 200 | | |
| `/contact` | 200 | | |

### Auth

| Route | Expected | Actual | Notes |
|---|---|---|---|
| `/login` | 200 | | |
| `/forgot-password` | 200 | | |
| `/reset-password` | 200 | | |
| `/accept-invitation` | 200 | | |
| `/auth/callback` | 200 | | |
| `/auth/complete-session` | 200 | | |
| `/pending-approval` | 200/redirect | | |
| `/membership-unavailable` | 200/redirect | | |
| `/access-denied` | 200 | | |

### Member portal (PR7)

| Route | Expected (active member) | Actual | Notes |
|---|---|---|---|
| `/member` | 200 | | |
| `/member/profile` | 200 | | |
| `/member/directory` | 200 | | |
| `/member/projects` | 200 | | |
| `/member/projects/[slug]` | 200 | | |
| `/member/events` | 200 | | |
| `/member/events/[slug]` | 200 | | |
| `/member/news` | 200 | | |
| `/member/news/[slug]` | 200 | | |
| `/member/announcements` | 200 | | |
| `/member` (signed out) | redirect to `/login` | | |

### Club portal (PR7)

| Route | Expected (club member) | Actual | Notes |
|---|---|---|---|
| `/clubs/[slug]` | 200 | | |
| `/clubs/[slug]/profile` | 200 | | |
| `/clubs/[slug]/projects` | 200 | | |
| `/clubs/[slug]/events` | 200 | | |
| `/clubs/[slug]/news` | 200 | | |
| `/clubs/[slug]/announcements` | 200 | | |
| `/clubs/[slug]/members` | 200 | | |
| `/clubs/[slug]/admin` | 200 (club admin) | | |

### Admin

| Route | Expected | Actual | Notes |
|---|---|---|---|
| `/admin` (Super Admin) | 200 | | |
| `/admin` (Club Admin) | redirect to `/admin/members` | | |
| `/admin/members` | 200 (admin) | | |
| `/admin/email-previews` | 200 (admin, flag on) / redirect (flag off) | | |
| `/admin/projects`, `/admin/events`, `/admin/news`, `/admin/announcements`, `/admin/media` | 200 (admin) | | |

### Protected redirect checks

| Route | Expected (signed out) | Actual | Notes |
|---|---|---|---|
| `/member` | redirect to `/login` | | |
| `/admin` | redirect to `/login` | | |
| `/admin` (pending member) | redirect to `/pending-approval` or `/membership-unavailable` | | |
| `/admin` (rejected/revoked) | redirect to `/membership-unavailable` | | |

### System

| Route | Expected | Actual | Notes |
|---|---|---|---|
| `/robots.txt` | 200 | | |
| `/sitemap.xml` | 200, non-empty | | |

## 4. Navigation validation

- [ ] All public header nav items resolve.
- [ ] All footer "Explore" items resolve.
- [ ] All available admin sidebar items resolve.
- [ ] Planned admin items are disabled, not links.
- [ ] Member portal navigation resolves.
- [ ] Club portal navigation resolves.
- [ ] No 404 on any intended destination.

## 5. Responsive validation

- [ ] Desktop layout (>=1280px).
- [ ] Tablet layout (768-1024px).
- [ ] Mobile layout (375-430px).
- [ ] No horizontal overflow (incl. member/club lists).
- [ ] Admin drawer focus trap and Escape.

## 6. Accessibility validation

- [ ] Skip link works.
- [ ] Focus visible on all controls.
- [ ] `aria-current` on active nav.
- [ ] Icon buttons have `aria-label`.
- [ ] Keyboard-only walkthrough complete (incl. portals).

## 7. Loading/empty/error states

- [ ] Admin overview data failure shows "Overview unavailable".
- [ ] Empty states render for empty lists.
- [ ] Email previews render desktop, mobile, plain-text.
- [ ] Member/club empty states render.

## 8. Sitemap and robots

- [ ] `robots.txt` disallows private routes (incl. `/member`, `/member/`, `/clubs` if intended).
- [ ] `robots.txt` includes `Sitemap:` when site URL is set.
- [ ] `sitemap.xml` non-empty and uses Preview origin.
- [ ] `sitemap.xml` excludes private routes.

## 9. Email preview safeguards

- [ ] Preview route redirects to `/access-denied` in production when flag is off.
- [ ] Preview route renders for signed-in admin when flag is on.
- [ ] No emails sent from preview routes.

## 10. Security smoke (read-only)

- [ ] Cross-club data access denied (club member of club A cannot read club B).
- [ ] Club admin cannot grant admin role via direct RPC (after SB-04 fix).
- [ ] Revoked member session blocked on next protected request (after SB-07 fix).
- [ ] Club admin media upload works for own club only (after SB-08 fix).

## 11. Findings raised during validation

| ID | Severity | Route/Component | Reproduction | Owner | Status |
|---|---|---|---|---|---|
| | | | | | |

## 12. Verdict

- [ ] Approved for production
- [ ] Approved with documented exceptions
- [ ] Not approved

Notes: _to be filled_