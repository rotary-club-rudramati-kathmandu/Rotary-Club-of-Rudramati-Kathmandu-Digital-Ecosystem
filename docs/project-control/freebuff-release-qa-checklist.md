# Freebuff Release QA Checklist — Web Release Candidate

**Owner:** Freebuff (release QA and deployment documentation)
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6`
**Scope:** Web application only (`apps/web`). Mobile is out of scope and deferred.
**Mode:** Read-only QA. No code, database, DNS, Vercel, or Supabase changes.
**Evidence:** PR6 baseline: lint 0 errors (3 `<img>` warnings), typecheck pass, tests 91/91, production build pass (exit 0). PR7 CI: workspace + database green, Vercel green; local pgTAP 5 files / 112 tests pass.

## 1. How to use

1. Separate three verification levels: **Local** (dev/build), **Preview** (Vercel Preview deployment), **Production** (live). Never label a local build as production validation.
2. Test at three widths: desktop (>=1280px), tablet (768-1024px), mobile (375-430px).
3. Test with five roles: signed-out, pending member, active member, Club Admin, Super Admin.
4. Record pass/fail with a short note. An unverified item is not a pass.
5. Do not send real emails. Keep `EMAIL_DELIVERY_ENABLED` false unless approved.

## 2. Automated checks (run on candidate)

### Local

- [ ] `pnpm install --frozen-lockfile` succeeds.
- [ ] `pnpm --filter web lint` passes (0 errors; 3 `<img>` warnings known).
- [ ] `pnpm --filter web typecheck` passes.
- [ ] `pnpm --filter web test` passes (PR6 91/91; PR7 repro pending).
- [ ] `NEXT_PUBLIC_SITE_URL=https://example.org pnpm --filter web build` passes (exit 0).
- [ ] `supabase test db` passes (5 files, 112+ tests incl. portal RLS).

### Preview (CI)

- [ ] GitHub Actions `workspace` job green.
- [ ] GitHub Actions `database` job green.
- [ ] Vercel Preview deployment succeeds.

### Production

- [ ] Production deployment verified over HTTPS.
- [ ] No runtime error markers in sampled pages.

## 3. Public website

- [ ] `/` loads and shows the hero, about, areas of focus, projects, events, news, leadership, get-involved, footer.
- [ ] `/about`, `/leadership`, `/areas-of-focus`, `/membership`, `/contact` load with correct titles.
- [ ] `/projects` lists published projects; `/projects/[slug]` loads for every published slug.
- [ ] `/news` lists published news; `/news/[slug]` loads for every published slug.
- [ ] `/events` lists published events; `/events/[slug]` loads for every published slug.
- [ ] `/announcements` shows only public announcements to a signed-out visitor.
- [ ] Every header nav item (Home, About, Leadership, Areas of Focus, Projects, Events, News, Announcements, Membership, Contact) resolves to a 200 page.
- [ ] Footer "Explore" links resolve to 200 pages.
- [ ] "Get Involved" button on the header resolves to `/membership`.
- [ ] `mailto:` link in the footer uses the published club address.
- [ ] External links open safely (`rel="noreferrer"` where `target="_blank"`).
- [ ] No broken images; images have meaningful `alt` text.

## 4. Authentication and membership

- [ ] Public self-registration is unavailable.
- [ ] `/login` renders and submits.
- [ ] Signed-out request to `/member` redirects to `/login`.
- [ ] Signed-out request to `/admin` redirects to `/login`.
- [ ] Pending member request to `/admin` redirects to `/pending-approval` or `/membership-unavailable`.
- [ ] Rejected/revoked member request to `/admin` redirects to `/membership-unavailable`.
- [ ] Club Admin can reach `/admin/members` but not `/admin` overview.
- [ ] Super Admin can reach `/admin` overview and `/admin/members`.
- [ ] `/auth/callback` returns 200 and sets no referrer (`Referrer-Policy: no-referrer`).
- [ ] `/auth/complete-session` works on Preview.
- [ ] Password recovery flow works and does not create a membership.
- [ ] Acceptance requires a verified email and a 12-character password.
- [ ] Invitation acceptance flow works end-to-end (Preview, test inbox).

## 5. Parent Member Portal (PR7)

- [ ] `/member` loads for active member; shows profile summary.
- [ ] `/member/profile` loads and allows edit of own profile.
- [ ] `/member/directory` lists active parent members only.
- [ ] `/member/projects` and `/member/projects/[slug]` load published projects.
- [ ] `/member/events` and `/member/events/[slug]` load published events.
- [ ] `/member/news` and `/member/news/[slug]` load published news.
- [ ] `/member/announcements` loads public/member announcements.
- [ ] Pending/rejected/revoked member cannot access `/member` (redirects).

## 6. Child Club Portal (PR7)

- [ ] `/clubs/[slug]` loads for club member; shows club info.
- [ ] `/clubs/[slug]/profile` loads.
- [ ] `/clubs/[slug]/projects`, `/events`, `/news`, `/announcements` load club-scoped content.
- [ ] `/clubs/[slug]/members` lists same-club members with minimal fields (least privilege).
- [ ] `/clubs/[slug]/admin` loads for club admin only.
- [ ] Cross-club access denied: club A member cannot read club B data.
- [ ] Club admin cannot grant admin role or alter protected roles (after SB-04).
- [ ] Club admin cannot reparent/deactivate/rename slug (after SB-05).

## 7. Admin navigation and routes

- [ ] Every item in `content/admin-navigation.ts` with `available: true` resolves to a 200 page for an authorized role.
  - `/admin` (Super Admin only)
  - `/admin/members`
  - `/admin/email-previews`
  - `/admin/projects`
  - `/admin/events`
  - `/admin/news`
  - `/admin/announcements`
  - `/admin/media`
- [ ] Planned items (Roles & Permissions, Settings) render as disabled "Planned" entries, not links.
- [ ] `/admin/page.tsx` "Published club register" cards link to the correct admin pages.
- [ ] `/admin/page.tsx` quick actions resolve.
- [ ] Email previews are disabled in production unless `EMAIL_PREVIEWS_ENABLED=true` and an active admin is signed in.
- [ ] Admin content edit/unpublish/delete verified (manual).
- [ ] Media upload form verified (manual).

## 8. Responsive layout

- [ ] Public header: desktop nav hidden below `xl`, mobile nav usable at 375px.
- [ ] Mobile nav opens/closes and traps focus (Escape returns focus to button).
- [ ] Admin sidebar: desktop fixed 280px aside at `lg`; mobile drawer opens/closes with focus trap and Escape.
- [ ] No horizontal overflow on any admin/member/club page at 375px, including long email addresses.
- [ ] Action buttons wrap below member details and stay tappable (`min-h-10`+).
- [ ] Email preview iframes scale on mobile (max width 375px).
- [ ] Member/club lists scroll without horizontal overflow on mobile.

## 9. Accessibility and focus

- [ ] Skip link "Skip to main content" is present and works.
- [ ] Every interactive control has a visible focus ring.
- [ ] Admin sidebar links have `aria-current="page"` when active.
- [ ] Mobile drawer has `role="dialog"`, `aria-modal="true"`, `aria-label`.
- [ ] Icon-only buttons have `aria-label`.
- [ ] Images in admin media library have alt text or are marked decorative.
- [ ] Page titles follow the template `%s | Rotary Club of Rudramati Kathmandu`.
- [ ] Member/club pages keyboard-walked (A-008).

## 10. Loading, empty, success, error states

- [ ] Admin overview shows "Overview unavailable" if the data layer throws; no misleading numbers.
- [ ] Pending memberships empty state renders when none exist.
- [ ] Rejected/revoked section renders only when records exist.
- [ ] Email preview index lists templates grouped by category.
- [ ] Email preview detail renders desktop, mobile, and plain-text views.
- [ ] Public lists show empty state when no published content exists.
- [ ] Member/club empty states render.

## 11. RLS and storage (PR7)

- [ ] Club member/admin isolation verified (pgTAP).
- [ ] Parent vs club membership isolation verified (no `club_id` on `member_profiles`).
- [ ] Revoked/pending denied for portal access.
- [ ] Club admin cannot cross-club.
- [ ] Storage policy aligned for club-admin media (after SB-08).
- [ ] Direct API/RPC denial verified (after SB-09).

## 12. Sitemap and robots

- [ ] `/robots.txt` disallows `/admin`, `/admin/`, `/member`, `/member/`, `/api`, `/api/`, `/auth`, `/auth/`, `/accept-invitation`, `/pending-approval`, `/membership-unavailable`, `/access-denied`, `/login`, `/forgot-password`, `/reset-password`.
- [ ] `/robots.txt` includes a `Sitemap:` line when `NEXT_PUBLIC_SITE_URL` is set.
- [ ] `/sitemap.xml` is non-empty and uses the production origin when `NEXT_PUBLIC_SITE_URL` is set.
- [ ] `/sitemap.xml` excludes private routes.
- [ ] Note: sitemap uses static Phase 2 content only; DB-published content not included (F-004). Document deferral or fix.

## 13. Email previews and production safeguards

- [ ] In production with `EMAIL_PREVIEWS_ENABLED` unset, `/admin/email-previews` redirects to `/access-denied`.
- [ ] With `EMAIL_PREVIEWS_ENABLED=true` and a signed-in admin, previews render.
- [ ] No emails are sent from preview routes (verified by code review).
- [ ] `EMAIL_DELIVERY_ENABLED` remains false in Preview unless approved.

## 14. Environment and deployment

- [ ] All required env vars present in Vercel for the target environment (names only, never values).
- [ ] `NEXT_PUBLIC_SITE_URL` equals the deployed origin exactly (HTTPS).
- [ ] `SUPABASE_SERVICE_ROLE_KEY` and `SUPER_ADMIN_BOOTSTRAP_TOKEN` are server-only.
- [ ] `SUPER_ADMIN_BOOTSTRAP_TOKEN` removed after bootstrap.
- [ ] Vercel Root Directory is `apps/web`, Framework Preset Next.js, Node 24.x, pnpm.
- [ ] Hosted migrations applied and verified (10 incl. portal migration).

## 15. Sign-off

Release candidate is approved for production only when all items above pass, the route/navigation issue register has no open Critical or High items, security blockers B-004..B-007 resolved or risk-accepted, and preview smoke passes. Mobile remains deferred.