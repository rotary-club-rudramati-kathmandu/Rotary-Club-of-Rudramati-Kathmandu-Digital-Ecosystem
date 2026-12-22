# Component Inventory (Export → Existing App)

## Sources
- `source/rotary-export/design.json` (frame/component structure; inspected)
- `source/rotary-export/tokens.css` (tokens/text styles)
- Reference screenshots in `source/rotary-export/references/` (visual intent)
- Existing code: `apps/web/components/admin/*`, `apps/web/app/admin/*`, `apps/mobile/src/components/ui.tsx`, `apps/mobile/src/app/*`

## Export structure (verified from `design.json` root frames)
1. `01 · Public website` (Home, Projects and impact, News and updates, About the club, Contact) — **archived, out of active redesign scope**.
2. `02 · Administration portal` (Club overview, Member management, Content editor, Media library) — **active**.
3. `03 · Member app` (Sign in, Home, Club directory, Club updates) — **active**.
4. `04 · Shared foundations` (Color, Typography, Components, Layout and spacing) — **active reference**.

## Admin portal components/patterns seen in export
| Export pattern (from structure) | Intended use | Existing implementation | Gap / note |
|---|---|---|---|
| Admin navigation (identity, divider, page links, account) | Portal shell/sidebar | `components/admin/admin-sidebar.tsx`, `admin/layout.tsx`, `content/admin-navigation.ts` | Exists; visual spacing/iconography/active-state details need screenshot-level QA during redesign. No route/auth changes. |
| Workspace header (page title, subtitle, profile action) | Top header | `components/admin/admin-header.tsx` (`adminPageTitle`, breadcrumb/date/user) | Exists; compare typography density/actions to reference. |
| Overview cards / stat cards | Dashboard metrics | `components/admin/admin-stat-card.tsx` | Exists and reused; verify sizes/labels against reference. |
| Content/workspace panels (panels, panel bodies) | Dashboard sections | `components/admin/admin-section.tsx` | Exists; may need variants (table container/header actions) but avoid duplicate systems. |
| Member list rows / actions | Member register | `admin/members/page.tsx`, `components/admin/membership-actions.tsx` | Core flows exist (invite/review/revoke/reissue/role actions); visual table/list treatment likely differs from reference. |
| Content editor (editor fields, publishing panel, media panel) | Projects/news/events/announcements edit | `components/admin/content-forms.tsx`, `admin/*/[id]/page.tsx` | Functional forms exist; export shows richer editor/publishing/media panel layout. Must preserve server actions/metadata invariant. |
| Media library (upload panel, library items) | Media management | `admin/media/page.tsx`, `media-library.tsx`, `media-picker.tsx`, `api/admin/media/route.ts` | Exists (upload/list/search/copy/select). Export may show grid/metadata/actions differences; deletion not safely exposed. |
| Status/feedback | Badges, alerts, empty states | `admin-status-badge.tsx`, `admin-alert.tsx`, `admin-empty-state.tsx`, `ActionFeedback` | Exists; semantic colors aligned. |
| Buttons/inputs/selects | Forms/actions | Tailwind classes in admin components + `button-link.tsx` | Functional but not centralized as a full admin component kit; refactor only where it reduces duplication safely. |

## Mobile app components/patterns seen in export
| Export pattern | Intended use | Existing implementation | Gap / note |
|---|---|---|---|
| Sign in screen (brand panel, form card) | Auth | `mobile/src/app/login.tsx`, `status.tsx`, `index.tsx` | Exists; visual treatment differs from export sign-in frame. |
| Tab/navigation bar (Home/Updates/Events/Profile) | Primary nav | `mobile/src/app/(tabs)/_layout.tsx` (Home/Projects/News/Events/More) | Navigation structure differs from export labels/IA; needs careful mapping (do not break routes). |
| Home hero/greeting + action cards | Home | `(tabs)/home.tsx` | Exists; card hierarchy differs. |
| Directory rows | Member directory | `mobile/src/app/directory.tsx` | Exists; visual row/card style differs. |
| Club updates/announcements cards | Updates | `(tabs)/news.tsx`, `announcements.tsx`, news detail | Exists across screens; export shows “Club updates” pattern. |
| Profile/settings rows | Profile | `profile.tsx` | Exists (edit name/sign out) but simpler than export profile/settings composition. |
| Club info/leadership | Info screens | `club.tsx`, `leadership.tsx` | Routes exist; visual parity unverified. |

## Shared foundations to carry into implementation
- Colors/semantic states: navy/royal/gold/paper/surface/line/muted + success/warning/error (+ bg).
- Typography: Open Sans scale (hero/section/card/body/small/micro/eyebrow).
- Surfaces: white cards on paper/surface backgrounds, subtle borders/shadow, 8px card radius, 4px controls.
- Controls: solid royal primary, gold CTA (public) / navy-gold admin accent where appropriate, outline secondary, clear disabled/focus states.
- Status patterns: badge + alert + empty-state, not color-only meaning.

## Missing/uncertain (needs design pass, not invented now)
- Exact admin table column layout, row density, icon set, and responsive breakpoints from reference screenshot.
- Exact mobile nav iconography/spacing/safe-area polish from reference.
- Any interactions shown visually but not backed by existing routes/APIs (must remain non-functional/hidden or explicitly scoped).
