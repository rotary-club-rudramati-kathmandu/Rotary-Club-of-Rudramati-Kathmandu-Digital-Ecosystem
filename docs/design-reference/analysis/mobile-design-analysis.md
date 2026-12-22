# Mobile App Design Analysis (`apps/mobile`)

## Reference sources (official export)
- Primary screenshot: `source/rotary-export/references/reference_03_Member_app_2644x968.png` (actual image 5448x2096px).
- Shared foundations: `source/rotary-export/references/reference_04_Shared_foundations_1450x941.png`.
- Structure source: `source/rotary-export/design.json`.
- Tokens: `source/rotary-export/tokens.css`.
- Export note: no live Figma MCP inspection (prior plan limit). Analysis is based on export files/screenshots/structure and code inspection; visual parity not verified.

## Exported mobile frames (from `design.json`)
- `03 · Member app`
  - `Sign in` (Brand panel, Sign in form)
  - `Home` (Home hero, Your club action, Latest update)
  - `Club directory` (Directory rows)
  - `Club updates` (Announcement cards)

The export shows a smaller set of named mobile frames than the current app routes. Gaps below distinguish “present in app but no exported frame named” vs “present in export”.

## Route / implementation mapping

| Export area | Existing route(s) | Existing implementation (verified) | Status | Design/implementation gaps |
|---|---|---|---|---|
| Sign in / access | `index.tsx`, `login.tsx`, `status.tsx` | Magic-link sign-in, access-status handling, Supabase auth, branded UI components. | Implemented (functional) | Export “Sign in” has brand panel + form card composition. Current flow is functional but needs visual alignment (spacing/hierarchy/CTA/button styles) without changing auth behavior. |
| Home | `(tabs)/home.tsx` | Greeting, quick cards (directory/profile/club), latest announcements preview, sign-out. Uses `useAuth`/`useAnnouncements`. | Implemented | Align to export hero/action-card/update-card pattern. Keep real data and loading/error states. |
| Club directory | `directory.tsx` (also linked from home/more) | Member directory list with search/loading/error/empty states via `useProfilesDirectory`. | Implemented | Export shows directory rows; verify row density, avatar/name/meta treatment, touch targets, search affordance. |
| Club updates / announcements | `announcements.tsx`, `(tabs)/news.tsx`, `news/[slug].tsx` | Announcements list/detail-ish cards; news list/detail routes exist. | Implemented (split across routes) | Export names “Club updates/Announcement cards”. Map carefully: keep news and announcements data models distinct; avoid merging into fake unified content. |
| Events / event details | `(tabs)/events.tsx`, `event/[slug].tsx` | Event list/detail routes exist. | Implemented (no named export frame) | No explicit “Events” frame name found in top-level mobile export nodes; design treatment must follow shared foundations and existing app patterns, not guessed web layouts. |
| Profile | `profile.tsx` | Profile display, display-name update, role badge, sign out. | Implemented | Export structure does not name a dedicated profile frame at top level; current screen needs foundation alignment (form/card/touch targets) only. |
| Club information / leadership | `club.tsx`, `leadership.tsx` | Static/content screens exist. | Implemented (no named export frame) | Align typography/cards to foundations; no new content claims. |
| Projects | `(tabs)/projects.tsx`, `project/[slug].tsx` | Project list/detail routes exist. | Implemented (no named export frame) | Apply shared card/list/detail patterns; keep published/visibility behavior driven by existing data. |
| Navigation | `(tabs)/_layout.tsx`, `more.tsx` | Tabs: Home/Projects/News/Events/More; More screen links to announcements/directory/club/leadership/profile. | Implemented but IA differs | Export shows Home/Updates/Events/Profile-like pattern. Do not break existing routes/deep links; if aligning, remap carefully with explicit route audit. |
| Notifications | no dedicated route found | No notifications screen in `apps/mobile/src/app`. | Not implemented | Export does not show a dedicated notifications frame in inspected top nodes. Do not invent notification center; only plan if real data/push workflow exists. |

## Native considerations (must handle during implementation)
- Safe areas (`SafeAreaView` already used), keyboard avoidance on forms, touch target >= 44px.
- Bottom tab/nav ergonomics (thumb reach), scroll behavior, loading/empty/error states.
- Do not reuse desktop sidebar/table layouts; use native list/card/detail patterns.
- Keep auth gating (`AuthProvider`/route guards) and Supabase data hooks unchanged.
- Image loading/perf: current mobile UI uses RN components; any media previews must handle missing/slow images safely.

## Priority gaps
1. **Design tokens/foundation usage**: mobile already imports shared colors/spacing but has local styles; align semantic/status and typography scale to shared foundations.
2. **Sign-in flow visual alignment** (high confidence frame exists).
3. **Home + directory + updates visual alignment** (frames exist).
4. **Navigation IA reconciliation** (export vs current tabs) — requires product-safe decision; default to preserving current routes.
5. **Profile/club/leadership/projects/events polish** using shared foundations (no export frame evidence for some).

## Out of scope / do not invent
- Public website.
- New notification system, RSVP/attendance, chat, payments, or member-only features not backed by existing backend.
- Desktop-admin components in mobile.
