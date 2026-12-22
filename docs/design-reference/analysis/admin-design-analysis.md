# Administration Portal Design Analysis

## Reference sources (official export)
- Primary screenshot: `source/rotary-export/references/reference_02_Administration_portal_5624x1840.png` (actual image 5704x1920px; filename size differs).
- Shared foundations: `source/rotary-export/references/reference_04_Shared_foundations_1450x941.png`.
- Structure source: `source/rotary-export/design.json`.
- Tokens: `source/rotary-export/tokens.css`.
- Export note: the Figma MCP live inspection was previously blocked by plan limit; this analysis is based on the exported files/screenshots/structure and code inspection. Pixel-perfect Figma parity is **not verified**.

## Exported admin frames (from `design.json`)
- `02 · Administration portal`
  - `Club overview` (Admin navigation; Workspace with title/stats/panels; profile action)
  - `Member management` (Admin navigation; Member register; invite/action area)
  - `Content editor` (Admin navigation; Editor fields; publishing panel; media panel)
  - `Media library` (Admin navigation; Upload panel; Library)

## Route / implementation mapping

| Export area | Existing route(s) | Existing implementation (verified) | Status | Design/implementation gaps (to verify during implementation) |
|---|---|---|---|---|
| Club overview / Super Admin dashboard | `/admin` (`apps/web/app/admin/page.tsx`) | Real-data overview: membership/invitation/content stats, membership breakdown, invitation status, quick actions, audit list, published register links. Role-gated server-side (`getMembershipAccess`, super_admin only; admin redirected to `/admin/members`). | Implemented (functional) | Visual alignment to reference not verified. Check header density, stat-card layout, panel/table styling, spacing, iconography, and responsive stacking against reference screenshot. |
| Club Admin dashboard | `/admin/members` for admin role (redirect from `/admin`); no separate `/admin/club` route | Admin lands on members workspace; dashboard quick actions include content modules. | Partial by role-routing | Export shows “Club overview” frame; current app uses role-based landing rather than a separate club-admin dashboard. Decide whether to align visually within existing `/admin` role behavior or add a club-admin overview only if it maps to real data/permissions. No new fake metrics. |
| Member management | `/admin/members` | Real profiles/invitations lists, invite form, review/reissue/revoke/role actions, counts, empty/error states, server actions + DB/RPC/RLS enforcement. | Implemented (functional) | Export “Member register” likely has stronger table/list layout and action hierarchy. Verify columns, row density, status badges, invite/action panel placement, mobile overflow, and confirmation affordances. |
| Member details/actions | within `/admin/members` (actions/components) | `components/admin/membership-actions.tsx` action blocks (approve/reject/revoke/reinvite/role transfer/reissue). | Partial (no dedicated detail route) | Export may imply richer member detail/editor UI. Only add a detail route if needed for real existing data; do not invent fields. |
| Navigation/sidebar | admin layout | `components/admin/admin-sidebar.tsx`, `content/admin-navigation.ts`, `admin/layout.tsx` | Implemented | Compare with export sidebar (identity, section labels, active item, account area, icons/spacing). Keep disabled planned items honest. |
| Header/account controls | admin layout | `components/admin/admin-header.tsx` (breadcrumb, title, date, role label, user, sign out) | Implemented | Compare profile/action placement and visual treatment. Preserve sign-out/session behavior. |
| Projects | `/admin/projects`, `/admin/projects/[id]` | List/create/edit/delete, status/visibility/featured, image URL/media picker, live link for published+public. | Implemented (functional) | Needs visual alignment to content editor/list patterns; confirm table/list density and editor panel composition. |
| News | `/admin/news`, `/admin/news/[id]` | List/create/edit/delete, status/visibility/category/cover image, metadata preserved server-side. | Implemented (functional) | Same as projects; verify editor fields and publishing panel parity. |
| Events | `/admin/events`, `/admin/events/[id]` | List/create/edit/delete, start/end/location, status/visibility, upcoming/past display. | Implemented (functional) | Same; confirm schedule fields and status presentation. |
| Announcements | `/admin/announcements`, `/admin/announcements/[id]` | List/create/edit/delete, pinned/status/visibility/body. | Implemented (functional) | Same; confirm pinned/visibility treatment. |
| Media Library | `/admin/media` | Supabase Storage `club-media` upload/list/search/copy URL/open image; admin-only upload; public-bucket warning. | Implemented (functional) | Export shows Upload panel + Library grid. Current UI close functionally; verify thumbnail grid, metadata density, empty/loading states, and safe no-delete policy. |
| Email previews | `/admin/email-previews`, `/admin/email-previews/[template]` | Template catalog, detail preview, desktop/mobile iframe sandbox, plain text. Guarded in prod. | Implemented (functional/preview) | Align list/detail cards and preview frames to admin shell; no send/test-send controls. |
| Tables/data presentation | members/lists | Card/list rows (members/content) rather than dense data tables. | Partial | Reference appears table/panel oriented. Introduce shared table pattern only where it improves real data scanning without breaking responsiveness. |
| Forms/inputs | content/members/media | Shared form classes in `content-forms.tsx`, member action forms. | Partial | Inputs/buttons are consistent but not fully componentized; align with foundations (labels, help text, errors, focus, disabled). |
| Dialogs/confirmations | member revoke/delete content | Native `confirm()` for destructive actions; role transfer has explicit input. | Partial | Export may imply modal dialogs. If added, use accessible dialog pattern and keep destructive confirmations real. |
| Status indicators | all admin | `AdminStatusBadge`, alerts, action feedback. | Implemented | Tokens aligned; verify badge shapes/colors/labels against reference. |
| Responsive layouts | all admin | Uses responsive Tailwind layouts (`sm/xl` grids). | Partial / unverified | Manual QA needed at mobile/tablet/desktop widths for sidebar, tables, forms, media grid, previews. |

## Key preservation constraints
- Keep server-side authorization (`requireActiveAdmin` / `getMembershipAccess`) and Supabase RLS/RPC authoritative.
- Do not alter membership/content/media server action contracts for visual-only changes.
- Preserve content metadata invariant (`created_by`/`author_id`, first `published_at`) and public media boundary.
- Do not expose unsafe media deletion or hosted storage/DB changes.

## Evidence-backed gaps to prioritize
1. **Dashboard visual parity** (Super Admin overview): align panel rhythm/typography/stat presentation to reference while keeping real data only.
2. **Members register presentation**: improve scanability (table/list structure), action grouping, status clarity, responsive behavior.
3. **Content editor layout**: align editor + publishing/media side panels pattern (without changing save/publish behavior).
4. **Media library polish**: align upload/library panels and card metadata; keep safe constraints.
5. **Email previews**: minor shell/preview framing consistency only.

## Explicitly out of scope
- Public homepage/landing redesign.
- New admin features not backed by existing routes/data/actions.
- Hosted Supabase schema/RLS/storage policy changes.
- Email delivery/provider/config changes.
