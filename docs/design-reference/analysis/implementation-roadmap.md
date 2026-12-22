# Implementation Roadmap (Design Alignment)

## Scope guardrails
- **Active:** admin portal (Super Admin, Club Admin, Member Management, Projects/News/Events/Announcements/Media/Email Previews) and member mobile app.
- **Excluded:** public website landing/homepage redesign (`reference_01` archived only).
- **No redesign in this task.** This is a sequencing plan only.
- Preserve auth/RLS/RPC/server actions/content metadata/storage boundaries; no hosted Supabase changes; no fake data/non-functional controls.

## Evidence basis
- Official export: `docs/design-reference/source/rotary-export/` (copied, verified identical to source).
- Export frames (design.json): Admin = Club overview, Member management, Content editor, Media library. Mobile = Sign in, Home, Club directory, Club updates. Shared foundations present.
- Existing app routes/components inspected (web admin + mobile). See analysis docs in this folder.

## Stage A — Administration (web) — highest priority

### A1. Super Admin dashboard alignment (`/admin`)
- **Goal:** Match export “Club overview” layout rhythm while keeping real data only.
- **Work:** align stat-card/panel spacing/typography, section hierarchy, quick actions, recent activity/register presentation; responsive QA.
- **Reuses:** `admin/page.tsx`, `admin-stat-card`, `admin-section`, `admin-status-badge`, `button-link`.
- **Risk/notes:** no new metrics; keep role redirect behavior.

### A2. Club Admin landing/dashboard alignment
- **Goal:** Make Club Admin experience visually consistent with admin foundations.
- **Work:** confirm role landing (`/admin` -> `/admin/members` for admin) remains intentional; align members-page header/workspace to same dashboard language; only add a club-admin overview page if backed by real existing data and clear permission model.
- **Risk:** avoid duplicating `/admin` logic or exposing super-admin-only data.

### A3. Member Management alignment (`/admin/members`)
- **Goal:** Match “Member register” clarity.
- **Work:** improve table/list scanability, action grouping (invite/review/reissue/revoke/role), status badges, empty/loading/error states, responsive overflow; optional accessible confirm dialog pattern for destructive actions (same behavior).
- **Reuses:** `membership-actions.tsx`, admin sections/badges/alerts.
- **Risk:** do not alter server actions/RPC contracts/role rules.

### A4. Content Management alignment (Projects/News/Events/Announcements)
- **Goal:** Match “Content editor” pattern across list + detail screens.
- **Work:** unify list-page structure (filters/counts as existing data allows), align editor form layout into editor/publishing/media-panel composition, keep shared ImageUrlField/media picker, preserve delete danger zone.
- **Reuses:** `content-forms.tsx`, `media-picker.tsx`, admin page/section components.
- **Risk:** preserve metadata invariant; no schema/API changes.

### A5. Media Library alignment (`/admin/media`)
- **Goal:** Match “Upload panel + Library” layout.
- **Work:** visual polish for upload/library panels, card/grid density, metadata display, copy/open affordances; responsive QA.
- **Constraint:** keep Supabase `club-media` flow; no delete action unless safe reference-check designed/approved; no policy/bucket changes.

### A6. Email Previews alignment (`/admin/email-previews*`)
- **Goal:** Consistent admin shell/preview framing.
- **Work:** minor layout polish only; keep sandboxed iframe and no-send behavior.
- **Risk:** no delivery/provider/config/test-send features.

## Stage B — Mobile app (`apps/mobile`) — after admin priorities

### B1. Shared mobile foundation
- **Goal:** Align mobile UI primitives with shared foundations.
- **Work:** map `mobile/src/components/ui.tsx` styles to shared tokens/type scale (colors/spacing/radius/status), ensure touch targets/safe areas.
- **Risk:** avoid breaking theme provider/navigation.

### B2. Authentication (`index/login/status`)
- **Goal:** Match export “Sign in” composition.
- **Work:** brand panel/form-card hierarchy, CTA styling, error/loading states; keep magic-link/auth flow unchanged.

### B3. Navigation and home
- **Goal:** Align home shell to export “Home”.
- **Work:** hero/greeting/action cards/latest update card; evaluate tab IA against export (Home/Updates/Events/Profile) but **default preserve existing routes** (`home/projects/news/events/more`) unless an explicit safe remap is approved.

### B4. Profile and directory
- **Goal:** Align “Club directory” and profile/settings patterns.
- **Work:** directory row/card styling/search states; profile form/card layout.

### B5. Club information and leadership
- **Goal:** Apply shared foundations to existing content screens.
- **Work:** typography/cards/spacing only; no new claims.

### B6. Projects, news, announcements
- **Goal:** Consistent card/list/detail patterns for “Club updates” and content.
- **Work:** unify list/detail templates where safe; keep data models separate.

### B7. Events and notifications
- **Goal:** Events visual alignment; notifications only if real backend exists.
- **Work:** event list/detail styling. **No notification center** unless existing real data/push workflow is confirmed.

## Stage C — Cross-platform QA / stabilization
1. Shared design-token verification (web + mobile + shared package parity).
2. Responsive web QA (desktop/tablet/mobile widths) for every admin route touched.
3. Native mobile QA (iOS/Android simulators or devices): safe areas, keyboard, touch targets, scroll, loading/empty/error).
4. Accessibility/interaction review (focus, labels, contrast, confirm dialogs, reduced-motion where applicable).
5. Final design consistency audit against `reference_02/03/04` (with explicit “not Figma-MCP-verified” note unless MCP access is available).

## Recommended implementation order (practical)
1. A1 Super Admin dashboard (sets admin shell rhythm)
2. A3 Member Management (highest admin workflow value)
3. A4 Content editor/pages (Projects/News/Events/Announcements)
4. A5 Media Library
5. A6 Email previews
6. B1 Mobile foundation
7. B2 Mobile auth
8. B3 Mobile home/nav
9. B4/B5/B6/B7 remaining mobile screens
10. Stage C QA pass

## Dependencies / checks per implementation PR-sized step
- Before coding: inspect target route/component + reference frame/screenshot.
- After coding: `pnpm --filter @rotary/shared typecheck`, `pnpm --filter web typecheck`, `pnpm --filter web lint`, `pnpm --filter web test`; mobile steps also `pnpm --filter mobile typecheck`/`lint`.
- Manual QA: logged-in admin for admin routes; device/simulator for mobile.
- No hosted Supabase migration/policy/storage changes.
