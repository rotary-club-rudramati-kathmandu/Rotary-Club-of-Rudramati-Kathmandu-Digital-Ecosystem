# Member Portal Implementation Report

Date: 21 December 2026
Branch: `feat/portal-platform`

## Implemented

- Member dashboard at `/member`.
- Member profile at `/member/profile`.
- Member news list and article detail.
- Member events list and detail.
- Member projects list and detail.
- Member announcements.
- Member directory.
- Shared content loaders for member-visible parent-level content.
- Access checks through `getMembershipAccess`.

## Tests

- `pnpm --filter web typecheck`: passed.
- `pnpm --filter web test`: 91 passed.
- `pnpm --filter web build` (webpack): passed.

## Notes

- RSVP, attendance and member publishing are intentionally not implemented.
