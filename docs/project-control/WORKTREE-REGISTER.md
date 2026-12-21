# Worktree Register

Date: 21 December 2026

| Worktree | Branch | Purpose | Status |
|---|---|---|---|
| `/tmp/rotary-portal-platform` | `feat/portal-platform` | Integrated portal platform | PR #7 open |
| `/Users/.../Rotary-...` | `feat/phase-2-public-website` | Original checkout with unrelated local changes | Do not use for portal commits |
| `/private/tmp/rotary-member-portal` | `feat/main-member-portal` | Source for member portal | Integrated |
| `/private/tmp/rotary-kilo-child-club` | `feat/child-club-portal` | Source for child club portal | Integrated |
| `/private/tmp/rotary-kilo-mobile` | `feat/mobile-app` | Source for mobile app | Integrated |
| `/private/tmp/rotary-kilo-web-auth` | `feat/web-auth-membership-quality` | Auth and membership source | Integrated where needed |
| `/private/tmp/rotary-cline-web-admin` | `feat/web-admin-content` | Admin content source | Integrated where needed |

Local-only symlinks under `node_modules` must not be committed.
