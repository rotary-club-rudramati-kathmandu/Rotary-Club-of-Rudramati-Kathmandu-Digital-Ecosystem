# Design system — web foundation

**Status:** Implemented for the Phase 1 public homepage. Content and the club logo lockup remain unapproved.

This document records the design system used by `apps/web` and the tokens that `apps/mobile` will consume later. The Figma export in `ui-wireframe/` is the visual reference; the shared token file is the implementation source of truth.

## Source of truth

| Layer | Location |
|---|---|
| Framework-independent tokens | `packages/shared/src/design/tokens.ts` |
| Web CSS custom properties / Tailwind theme | `apps/web/app/globals.css` |
| Homepage copy and sample content | `apps/web/content/homepage.ts` |
| Visual reference export | `ui-wireframe/` |
| Web components | `apps/web/components/` |

`packages/shared` must stay free of React and React Native code. It exports plain objects, types and helpers only.

## Verified brand tokens

| Token | Value | Use |
|---|---|---|
| Royal Blue | `#17458F` (`#123A78` hover) | Primary actions, links, focus areas, brand blue band |
| Gold | `#F7A81B` (`#E59A12` hover) | Accent words, eyebrow rules, primary hero CTA, hover/focus ring |
| Navy | `#082447` (`#0D2D55` soft surface) | Hero, impact, footer backgrounds and primary text |
| Warm paper | `#F7F6F2` | Alternate section backgrounds |
| Azure surface | `#EEF3FA` (`#DCE7F5` strong) | Icon chips, date tiles, featured-news body |
| Border | `#E2E5EA` (`#CBD2DC` strong, `#26456B` on dark) | Card and rule borders |
| Body text | `#4A5568` | Paragraph copy |
| Muted text | `#5C6675` (`#C9D6E6` on dark) | Captions and secondary notes |

Royal Blue and Gold match the official Rotary palette and the wireframe. Navy and the warm neutral are supporting values taken from the wireframe. The token file also carries Azure (`#0067A0`) and Sky Blue (`#00A2E0`) as published Rotary secondary colours, but they are **not used** on the homepage: the Rotary Brand Center could not be reached from the build environment, so re-verify them before using them in brand-critical artwork.

Do not substitute a different dark blue for Royal Blue. Do not add gradients, glass effects or unrelated accent colours.

## Typography

- **Primary:** Open Sans, loaded with `next/font/google` and self-hosted by Next.js (`--font-open-sans`). Used for headings, navigation, buttons and body copy.
- **Secondary:** Georgia, available through the `font-serif` token for editorial passages. Not used on the Phase 1 homepage.
- **Fallback:** Arial, Helvetica, sans-serif.

Weights in use: 400, 600, 700. Headings use 700 with tight tracking (`-0.02em`). Eyebrows use 700 uppercase at `0.14em` tracking.

## Shared tokens

`packages/shared/src/design/tokens.ts` exports:

- `colors` — brand, neutral, text, semantic and overlay values.
- `typography` — families, weights, sizes, line heights, letter spacing.
- `spacing` — 4px base scale (`0`–`32`).
- `radii` — `none` through `full`.
- `shadows` — elevation objects with `offsetX`, `offsetY`, `blurRadius`, `spreadRadius`, `color`, portable to React Native shadow props.
- `breakpoints` — `xs` 420, `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1440.
- `layout` — 1248px content width, 1296px shell width with 24px gutters, 84px desktop header, 570px desktop hero, section spacing.
- `components` — button height 48, button radius 4, icon chip 44, avatar 48, date tile 52, card radius 8.
- `cssVariables` — the exact CSS custom property names declared in `apps/web/app/globals.css`.

### Using the tokens in Expo

```ts
import {
  colors,
  spacing,
  radii,
  typography,
  shadows,
} from "@rotary/shared";

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.neutral.white,
    borderColor: colors.neutral.border,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing[6],
  },
  title: {
    color: colors.text.primary,
    fontFamily: "OpenSans_700Bold", // map to the loaded Expo font
    fontSize: typography.sizes.md,
    lineHeight: typography.sizes.md * typography.lineHeights.snug,
  },
});
```

React Native cannot consume CSS box shadows directly. Map `shadows.card` to `shadowOffset`, `shadowRadius`, `shadowOpacity`, `shadowColor` on iOS and `elevation` on Android. Spacing and radii are unitless numbers; treat them as logical pixels, exactly as the web scale does.

The mobile app must rebuild visual primitives with React Native components. Do not import `apps/web` components, Tailwind classes or DOM elements.

## Component conventions

| Pattern | Convention |
|---|---|
| Eyebrow | Gold 26px rule + 12px uppercase Royal Blue text; gold text variant on dark |
| Section heading | Open Sans 700, `clamp(2rem, 4.5vw, 2.5rem)`, tight tracking, optional lede |
| Primary button | Gold fill, navy label, 48px height, 4px radius, 24px side padding |
| Secondary button | White outline on dark sections; navy outline on light sections |
| Card | White surface, 1px `#E2E5EA` border, 8px radius, 24px padding, soft card shadow |
| Focus-area item | 44px azure icon chip, 18px title, 15px body |
| Image container | Fixed aspect ratio before load; `object-cover`; explicit `sizes` |
| Sample label | Muted text plus a `SAMPLE` chip. Never an interactive control. |
| Arrow link | Royal Blue 600 text with a chevron; gold variant on navy |

### Layout

- Content width is 1248px at 1440px. The `.shell` helper uses `max-width: 1296px` plus 24px gutters, which produces the 96px outer margin from the reference.
- Section rhythm is 56px on small screens and 96px from `lg` upward.
- The hero is stacked below `xl` and becomes a 46.5 / 53.5 split at `xl` and above, matching the wireframe's desktop composition.
- Areas of Focus use one column on mobile, two from `sm`, three from `lg`. The seventh area (Environment) becomes a full-width horizontal card from `md`, so the grid stays balanced.

## Assets

### Photography

| Web asset | Source in `ui-wireframe/images/` | Used in |
|---|---|---|
| `public/images/hero-book-distribution.webp` | `book-distribution-ca486c10.png` | Hero |
| `public/images/impact-classroom-reading.webp` | `classroom-reading-e032258d.png` | Impact |
| `public/images/project-education.webp` | `children-reading-15159fd5.png` | Featured project |
| `public/images/project-health.webp` | `health-checkup-de76db70.png` | Featured project |
| `public/images/project-environment.webp` | `river-cleanup-fe26a3fe.png` | Featured project |
| `public/images/news-fellowship.webp` | `community-meeting-f009ba85.png` | Featured news |

The originals remain untouched in `ui-wireframe/`. Web derivatives are WebP at quality 82 and capped at 900–1600px wide. Each render has an accessible description measuring what the photograph actually shows.

**Permission caveat:** the licence, consent and model releases for these photographs have not been verified. They are reference assets only and must not be published as final club photography until the club confirms permission.

### Icons

`apps/web/public/icons/` contains the six line icons from the wireframe plus the chevron, avatar placeholder and a stand-in for Maternal and Child Health.

- `area-peace.svg`
- `area-disease.svg`
- `area-water.svg`
- `area-education.svg`
- `area-economy.svg`
- `area-environment.svg`
- `area-maternal-child-placeholder.svg`
- `avatar-placeholder.svg`
- `chevron-right.svg`

`area-maternal-child-placeholder.svg` is a dashed, plus-marked slot. It is intentionally not an imitation of the official Rotary graphic. Replace it with the official Rotary Areas of Focus icon when the asset is available. The seventh focus area is otherwise complete and reads correctly.

### Logo

- Supplied file: `ui-wireframe/images/rotary club of rudramati logo.jpg` (JPEG, 1022 × 1024).
- Web copy: `apps/web/public/brand/rotary-club-logo.jpg`, copied without recolouring, cropping or redrawing.
- Display: circular crop of the square JPEG so the white corners do not show on navy; the artwork itself is unchanged.
- Slot: `apps/web/components/ui/brand-mark.tsx`, used in the header and footer.

When the club supplies an official horizontal lockup, replace the image and adjust `BrandMark` only. Do not recreate the Rotary wheel, and do not treat the Mark of Excellence as the full club logo.

## Seven Areas of Focus

The homepage shows all seven official areas:

1. Peacebuilding and Conflict Prevention
2. Disease Prevention and Treatment
3. Water, Sanitation, and Hygiene
4. Maternal and Child Health
5. Basic Education and Literacy
6. Community Economic Development
7. Environment

The wireframe showed six. The seventh uses the same card treatment and does not invent club activity.

## Placeholder content

All copy and sample records are in `apps/web/content/homepage.ts` and flagged with `placeholder: true` or an explicit section note:

- **Projects** — three illustrative profiles; the section says “Illustrative project profiles for the club to confirm.” Detail links are deliberately non-interactive `SAMPLE` labels because no project pages exist yet.
- **Events** — three example listings with the wireframe's illustrative dates and a `SAMPLE` chip on every row; the section says dates and venues are to be confirmed.
- **News** — three sample stories; the section says “Sample stories for the club newsroom.” Story links are non-interactive `SAMPLE` labels.
- **Leadership** — role cards only (Club President, Club Secretary, Service Projects Chair). No names, portraits or claims are invented.
- **Get Involved** — four path statements and a working same-page CTA. No registration, donation or contact submission is implemented.
- **Footer** — states that contact details, social links and the official lockup will be added once supplied.

Replace this content with verified club material before launch. Keep the `SAMPLE` labels until each item is verified.

## Accessibility and responsive behaviour

- Semantic landmarks, one `h1`, ordered `h2`/`h3` hierarchy.
- Skip link to `#main`.
- Keyboard-accessible mobile menu with `aria-expanded`, `aria-controls`, Escape to close and focus return.
- Visible gold focus ring on every interactive element.
- All decorative icons use empty `alt`; informative photographs describe their content.
- Verified at 1440, 768 and 390px with no horizontal overflow.
- All homepage links resolve to in-page sections; the only non-working affordances are clearly marked `SAMPLE` text, not buttons.

## Outstanding design work

- Official club logo lockup and brand approval.
- Official Rotary Areas of Focus icon for Maternal and Child Health.
- Verified photography, consent and licensing.
- Verified project, event, news and leadership content.
- Verified contact details and social URLs.
- Confirmation of Azure/Sky Blue values once the Rotary Brand Center is reachable.
