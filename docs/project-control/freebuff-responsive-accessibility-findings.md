# Freebuff Responsive and Accessibility Findings

**Owner:** Freebuff
**Canonical lineage:** PR #7 `feat/portal-platform` @ `062eea6`
**Scope:** Web only. Findings are code-review based; no browser automation was run. No axe audit performed.

Severity: High · Medium · Low.

## 1. Verified strengths

- Root layout includes a skip link: `Skip to main content` (`apps/web/app/layout.tsx`).
- Admin mobile drawer implements focus trap, Escape-to-close, and returns focus to the toggle button (`apps/web/components/admin/admin-sidebar.tsx`).
- Admin drawer has `role="dialog"`, `aria-modal="true"`, `aria-label`, and `aria-expanded`/`aria-controls` on the toggle.
- Admin sidebar links set `aria-current="page"` when active.
- Admin action buttons use `min-h-10`/`min-h-11`, supporting touch targets.
- Page metadata sets `robots: { index: false, follow: false }` on email preview routes.
- `/auth/*` responses carry `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex, nofollow`.
- Baseline security headers present: `X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`, HSTS in production.
- PR7 portals reuse the same layout/skip-link patterns (member/club routes under shared root layout).

## 2. Findings

| ID | Severity | Location | Finding | Evidence | Owner | Acceptance criteria |
|---|---|---|---|---|---|---|
| A-001 | Medium | `apps/web/components/admin/admin-sidebar.tsx` | Drawer panel uses `hidden={!open}` instead of conditional rendering; focusable list queried from hidden container when closed. | Code review of `useEffect` focus trap. | Kilo | Verify no focus can move into hidden drawer; keep `aria-hidden` or unmount when closed. |
| A-002 | Medium | Public + portal pages | No automated accessibility audit (axe) was run; screen-reader behavior unverified. PR7 adds member/club pages not audited. | Release readiness: no automated axe audit. | QA / Kilo | Run axe or Lighthouse on Preview for home, projects, events, news, announcements, login, admin, member, club. |
| A-003 | Medium | `apps/web/app/globals.css` / components | Focus ring styles defined ad hoc per component; consistency not verified. | Grep shows mixed focus classes. | Kilo | Define one focus-ring utility and apply across buttons/links/inputs (incl. portal). |
| A-004 | Low | `apps/web/components/site-header.tsx`, mobile-nav | Mobile navigation implementation not reviewed in detail; verify focus trap and Escape. | Not inspected. | Kilo | Manual keyboard walkthrough of mobile nav. |
| A-005 | Low | Images | Three `<img>` usages trigger lint warnings; some may lack optimized loading or dimensions. | Lint: 3 `<img>` warnings. | Kilo | Convert to `next/image` or document exception with dimensions. |
| A-006 | Low | `apps/web/app/admin/email-previews/*` | Iframe previews have fixed heights (860px / 760px) which may clip content on some templates. | Code review. | Kilo | Verify tall templates scroll inside iframe; adjust height or allow auto-resize. |
| A-007 | Low | Color/contrast | Rotary navy/white/gold tokens not verified against WCAG contrast ratios. | No measurement taken. | Kilo | Measure contrast for text on navy/gold; fix any failing pairs. |
| A-008 | Low (new) | Member/club portals | Portal pages (member profile, directory, club admin) not keyboard-walked; table/list semantics unverified. | PR7 routes exist; no audit. | Kilo | Keyboard walkthrough of member and club routes; record findings. |

## 3. Responsive checks to perform on Preview

- Desktop (>=1280px): public header shows full nav; admin shows 280px sidebar; member/club layouts render.
- Tablet (768-1024px): public header collapses to mobile nav; admin drawer available.
- Mobile (375-430px): no horizontal overflow; buttons wrap; long emails wrap; email preview iframes fit width; member/club lists scroll.

## 4. Keyboard-only walkthrough checklist

- Tab through public header, main content, footer; skip link works first.
- Tab through admin sidebar (desktop) and drawer (mobile); Escape closes drawer.
- Tab through member approval cards; Approve/Decline reachable and operable.
- Tab through email preview page; preview link reachable.
- Tab through member portal and club portal pages (profile, directory, lists).
- Verify focus is visible at every step.