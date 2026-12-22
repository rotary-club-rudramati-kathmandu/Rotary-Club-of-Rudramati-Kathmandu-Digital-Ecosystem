# Design Token Comparison (Export vs Existing)

## Sources compared
- Official export: `docs/design-reference/source/rotary-export/tokens.css` (+ `design.json` styles)
- Existing shared tokens: `packages/shared/src/design/tokens.ts`
- Existing web mapping: `apps/web/app/globals.css`
- Existing mobile mapping: `apps/mobile/src/constants/theme.ts`, `apps/mobile/src/components/ui.tsx`

## Summary
The existing system already uses the same Rotary core (navy/royal/gold/white + Open Sans) and is structurally compatible. The export adds a few **semantic/status/background tokens** and a clearer **text-style scale** that the current implementation only partially represents. The small semantic-token alignment was already applied earlier in this session (see "Already applied"); remaining differences are mostly naming/coverage/layout tokens, not a conflicting palette.

## Verified token matches (aligned)
| Area | Export (`tokens.css`) | Existing |
|---|---|---|
| Navy | `--colour-rotary-navy: #082447` | `colors.brand.navy` / `--color-navy` = `#082447` |
| Royal | `--colour-rotary-royal: #17458f` | `colors.brand.royalBlue` / `--color-royal` = `#17458F` |
| Gold | `--colour-rotary-gold: #f7a81b` | `colors.brand.gold` / `--color-gold` = `#F7A81B` |
| White/Paper | `#ffffff` / `#f7f6f2` | `neutral.white` / `neutral.paper` |
| Surface/lines | `azure/silver/slate/soft-navy` values present | represented as `surface/surfaceStrong/line/lineStrong/lineOnDark` (same intent) |
| Font | Open Sans 400/600/700 | web/mobile use Open Sans |
| Radii | 4 / 8 | `radius.button=4`, `radius.card=8` |
| Success | `#16634a` on `#e9f5ef` | **aligned** in shared/web/mobile |
| Warning | `#825100` on `#fff2d7` | **aligned** in shared/web/mobile |
| Error | `#b42318` (bg `#fdf0ef` present in export semantics) | `#B42318` + `errorBg` added |

## Differences / gaps (not changed in this task)
| Gap | Export evidence | Existing state | Recommendation |
|---|---|---|---|
| Status background tokens naming/coverage | `--colour-success-bg`, `--colour-warning-bg`; error bg used in export | Shared/web/mobile now have `successBg/warningBg/errorBg` (aligned values) but some components still had hard-coded admin danger bg before this pass; now tokenized | Keep token names as-is (already wired); avoid churn. |
| Text-style token model | Export defines classes (`rotary-text-hero-title`, `section-heading`, `card-title`, `body-text`, etc.) | Web uses utility classes (`.eyebrow`, `.section-title`, `.section-lede`, `.card-title` etc.) with similar values; mobile uses JS styles in `ui.tsx` | Map existing classes/styles to export scale during redesign; do not rename globally without need. |
| Spacing/radius/shadow scale completeness | Export exposes `--space-*`, `--radius-*`, `--shadow-*` variables | Shared has spacing/radii/shadow tokens but web/mobile consume a subset | Reuse shared tokens; add missing semantic aliases only when a real component needs them. |
| Neutral naming | Export uses `azure/silver/cloud/slate` | Existing uses `surface/line/muted/body` semantic names | Keep semantic names; they map cleanly and are already used across app. |
| Azure/Sky Blue secondary brand | Present in shared tokens (with verification note) and in export palette context | Present but not primary UI | Preserve as secondary-only; do not introduce into admin/mobile core surfaces without design need. |

## Already applied (earlier this session; verified, not repeated)
- `packages/shared/src/design/tokens.ts`: success `#16634A`, warning `#825100`, added `successBg`/`warningBg`/`errorBg`; CSS var names exported.
- `apps/web/app/globals.css`: matching `--color-success/warning` + bg vars.
- `apps/mobile/src/constants/theme.ts`: exposes `successBg/warningBg/errorBg`.
- `apps/web/components/admin/admin-status-badge.tsx` and `admin-alert.tsx` use tokenized bg classes.
- Checks reported/passing after that pass: shared/web/mobile typecheck + mobile lint, web lint (0 errors / 3 pre-existing `no-img-element` warnings), web tests 56/56.

## Figma/export verification note
- This comparison is based on exported `tokens.css` and code inspection (verified). It is **not** a pixel-accurate Figma measurement audit (MCP frame inspection was previously blocked by plan limit; no Figma runtime inspection performed now).
