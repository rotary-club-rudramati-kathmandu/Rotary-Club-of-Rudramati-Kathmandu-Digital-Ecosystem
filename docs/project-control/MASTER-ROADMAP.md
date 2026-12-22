# Master Roadmap — Rotary Digital Ecosystem

Date: 21 December 2026
Worktree: `/tmp/rotary-portal-platform`
Branch: `feat/portal-platform`
PR: #7

## Current priority

Complete review and integration of the portal platform PR without merging or deploying.

## Phases

| Phase | Status | Notes |
|---|---|---|
| Public website | In progress on other branches | Preserve existing work |
| Auth and membership | In progress on other branches | Existing functionality must not regress |
| Main Member Portal | Implemented in PR #7 | Typecheck, tests, build passed |
| Child Club Portal | Implemented in PR #7 | Club-scoped RLS and server checks |
| Club administration | Implemented in PR #7 | Membership and club-scoped content |
| Mobile application | Integrated in PR #7 | Typecheck and lint passed; native export not verified |
| Database and RLS | Implemented locally | Hosted migrations unapplied |
| Testing and QA | Partial | Browser E2E not run |
| Release and deployment | Blocked on approvals | No merge, deploy, or production migration |

## Immediate next actions

1. Review PR #7.
2. Resolve or accept the external Workers Builds failure.
3. Complete browser QA and mobile export verification.
4. Obtain approval for hosted migration and release steps.
