# Rotary Design Reference (Official Export)

## Status
- **Integration/planning only.** This folder documents the official Figma export and maps it to the existing codebase. No UI redesign was implemented as part of this task.
- Public website landing/homepage redesign is **explicitly out of active scope** (the public screenshot is archived only).

## Source (preserved, untouched)
- Original export (untouched): `<local-export-path>`
- Copied into repo for reference: `docs/design-reference/source/rotary-export/`

## Copied export contents (verified)
- `index.html` — generated HTML/CSS export (425,435 bytes)
- `tokens.css` — design tokens / CSS custom properties + text-style classes (8,866 bytes)
- `design.json` — Figma REST export (8,282,745 bytes)
- `ai_prompt.txt` — original export prompt
- `images/` — 42 image assets
- `vectors/` — 261 SVG assets
- `references/` — 4 reference screenshots

Reference screenshots:
- `references/reference_01_Public_website_4464x4440.png` (archived; out of active scope)
- `references/reference_02_Administration_portal_5624x1840.png` (**primary admin reference**)
- `references/reference_03_Member_app_2644x968.png` (**primary mobile reference**)
- `references/reference_04_Shared_foundations_1450x941.png` (**primary foundations reference**)

## HTML preview (local)
The copied export keeps the original relative structure (`images/`, `vectors/`, `references/`, `tokens.css`), and `index.html` asset references were checked (286 local refs, 0 missing).

To preview locally:
```bash
cd docs/design-reference/source/rotary-export
python3 -m http.server 4173
# open http://localhost:4173/index.html
```

## How future OpenCode tasks should use this
1. **Read this folder first** before UI work: `tokens.css` for foundations, `design.json` for frame/component structure, `references/` for intended layout.
2. **Do not claim Figma compliance** unless the relevant frame was inspected and the implementation was verified against it (screenshot/manual QA).
3. **Priorities (active):** Super Admin dashboard, Club Admin dashboard, Member Management, Content Management (Projects/News/Events/Announcements/Media/Email Previews), then Mobile app. **Exclude public homepage redesign.**
4. **Preserve behavior:** no auth/RLS/server-action/DB/schema/storage-policy changes for visual work; keep Supabase + metadata invariants intact.
5. **Reuse existing components/tokens** (`packages/shared/src/design/tokens.ts`, `apps/web/app/globals.css`, `apps/mobile/src/constants/theme.ts`, existing admin/mobile UI components). Do not create a competing design system.
6. **Responsive/native QA required:** web admin desktop/tablet/mobile widths; mobile native safe areas/touch targets/navigation (not desktop layout shrunk).

## Related analysis docs
- `analysis/admin-design-analysis.md`
- `analysis/mobile-design-analysis.md`
- `analysis/component-inventory.md`
- `analysis/design-token-comparison.md`
- `analysis/implementation-roadmap.md`

## Verification / boundaries
- Export copied by filesystem copy; source-vs-destination comparison: identical paths/sizes and matching `design.json` hash.
- No original Downloads files moved/deleted.
- No app layout/functionality redesign performed in this task.
- Small token alignment was already completed earlier (see token comparison doc); not repeated here except verification.
