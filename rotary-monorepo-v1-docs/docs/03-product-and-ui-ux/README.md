# Product and UI/UX

**Status:** Phase 1 public homepage implemented. Design reference and design system recorded. Remaining screens are still pending.

## Design reference

The project uses this Figma file as the UI reference:

- Wireframe UI Kit (Figma) by uxchunks (Community)
- https://www.figma.com/design/9dnVNgPDRUo8njYZaaTm4Z/Wireframe-UI-Kit--Figma----uxchunks--Community-?node-id=13-2038

It is a wireframe kit, so it sets layout and flow. Final colors, type, and branding must still be confirmed.

The exported reference used for implementation lives in `ui-wireframe/` at the repository root (`screens/`, `images/`, `icons/`, `README.md`, `MANIFEST.sha256`).

## Design system

See [design-system.md](./design-system.md) for the implemented tokens, typography, component conventions, asset paths, placeholder-content rules and Expo token usage.

## Homepage mapping

The single public homepage at `apps/web/app/page.tsx` maps to the wireframe export in this order:

| Section | Component | Anchor |
|---|---|---|
| Header | `components/site-header.tsx` | — |
| Hero | `components/home/hero.tsx` | `#top` |
| About | `components/home/about.tsx` | `#about` |
| Areas of Focus | `components/home/areas-of-focus.tsx` | `#our-work` |
| Impact | `components/home/impact.tsx` | — |
| Projects | `components/home/projects.tsx` | `#projects` |
| Events | `components/home/events.tsx` | `#events` |
| News | `components/home/news.tsx` | `#news` |
| Leadership | `components/home/leadership.tsx` | `#leadership` |
| Get Involved | `components/home/get-involved.tsx` | `#get-involved` |
| Footer | `components/site-footer.tsx` | `#contact` |

All homepage copy and sample records live in `apps/web/content/homepage.ts`. Placeholder records are flagged and visibly labelled `SAMPLE` in the UI.


## Ownership of the reference

- Web screens (`apps/web`) follow the kit for the public site and the admin dashboard.
- Mobile screens (`apps/mobile`) follow the kit's layout patterns, rebuilt with React Native primitives.
- No shared UI package: see [ADR-0003](../decisions/ADR-0003-separate-web-and-native-ui.md).

## Still to be written

- Screen list for the admin dashboard and member app (public homepage is mapped above).
- Which Figma node maps to each remaining route in `apps/web/app` and `apps/mobile/src/app`.
- ~~Design tokens (color, spacing, type) and where they live in code.~~ Done: see [design-system.md](./design-system.md).
- States for empty, loading, and error cases.
- Accessibility requirements (current homepage implementation is summarised in `design-system.md`).
- Approved club copy, photography permissions, contact details, social URLs and the official logo lockup.


Do not document credentials, private member data, or production secrets here.
