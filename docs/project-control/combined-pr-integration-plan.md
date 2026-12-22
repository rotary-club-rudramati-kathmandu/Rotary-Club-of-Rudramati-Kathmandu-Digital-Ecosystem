# Combined PR Integration Plan — Rotary Digital Ecosystem

**Status:** Draft integration plan (read-only reconciliation; no publishing/actions taken)  
**Date:** 2026-12-20  
**Prepared by:** OpenCode (integration/release coordinator role)  
**Repo:** `<repo-root>`

## 1. Executive summary

- The two audit inputs were reconciled where evidence exists. **OpenCode audit/report is available in-session and verified against live repo state. The requested CodeBuddy report file (`*codebuddy*work-recovery*` / `combined-pr-integration-plan`) was not found in `docs/` or the repository**; CodeBuddy-owned worktree state was verified directly from Git instead.
- **Authoritative state (verified):** main worktree is on `feat/phase-2-public-website` @ `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`, same as `origin/feat/phase-2-public-website`. Worktree is dirty: **45 tracked changes (44 modified, 1 deleted) + 724 untracked paths**. No commits ahead of origin.
- **PR #3 is the existing baseline draft** (`feat/phase-2-public-website` -> `main`, OPEN/DRAFT, 100 files, 8 commits through `695c341`, checks `workspace` SUCCESS / `database` SUCCESS / legacy Cloudflare Workers Builds FAILURE). **All current local dirty/untracked work is NOT in PR #3.** Pushing current local commits/changes to `feat/phase-2-public-website` would widen PR #3.
- **CodeBuddy worktrees are clean** (no recoverable uncommitted implementation found there): `kind-lark-cf9b`, `safe-rose-81a9`, `wise-elk-9dbf`. OpenCode preview worktree has only `M .gitignore`.
- **Critical divergence resolved:** `feat/phase-3-auth-membership` has unique commit `9dc45aa` (approved club photographs). PR #3 already contains equivalent/superseding photography commit `1608836` on the Phase 2 branch plus 14 image assets; current worktree still contains those files. `9dc45aa` is **not** on the Phase 2/PR3 line; do not cherry-pick blindly (file overlap differs).
- **Final recommended PR count/order:** **6 PRs (plus PR #3 preserved as baseline)**
  1. PR-1 Schema & shared contracts (DB/content types)
  2. PR-2 Admin foundation + A6 Batch 1–2 (no Batch 3)
  3. PR-3 Content admin CRUD + media + public DB-backed content
  4. PR-4 Auth/membership/email hardening
  5. PR-5 Mobile member app
  6. PR-6 Docs/evidence/project-control (or split into owning PRs)
  - **PR-X (exclude/hold):** `.agents/**`, `.codebuddy/**`, `ui-wireframe/**`, `package-lock.json`, root `package.json` hunk unless justified.
- **No implementation/publishing started.** Next safe action is an approval decision (exclusions + extraction base/worktree strategy), then extraction in a clean dedicated worktree.

## 2. Source reports and reconciliation methodology

| Source | Availability | How used |
|---|---|---|
| OpenCode: “Rotary GitHub PR Integration and Release Preparation” | Available (produced in this session) | Used as primary candidate inventory/grouping; re-verified against live git/gh state |
| CodeBuddy: “CodeBuddy Work Recovery and PR Preparation” | **Not found in repository/docs** (`find docs`/`rg` no match) | Could not be read. Reconciled by verifying actual CodeBuddy worktree/branch state directly; any CodeBuddy-only claims remain unknown unless repo evidence confirms them |

**Method (read-only):** `git status`, `git worktree list`, `git branch -vv`, `git log --left-right`, `git show --name-only`, `git diff --name-status`, `gh pr list/view`, `gh repo view`, file inventory comparison (`PR #3 files` vs local modified/untracked), inspection of `docs/project-control/*`, `supabase/migrations`, app routes/tests. No tests/builds rerun; no destructive commands.

## 3. Authoritative repository and worktree inventory

### Repository / PR state (verified)

- **Main repo:** `<repo-root>`
- **Remote:** `origin https://github.com/rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem.git`
- **GitHub:** public, default branch `main`, admin access confirmed (`gh repo view`).
- **Current main worktree:** `feat/phase-2-public-website` @ `695c341` tracking `origin/feat/phase-2-public-website` (no ahead/behind).
- **Local branches:** `main` (`be98293`, behind 8), `chore/developer-handoff`, `feat/phase-1-public-website`, `feat/phase-2-public-website` (current), `feat/phase-3-auth-membership` (`9dc45aa`), `worktree-safe-rose-81a9` (`e27df08`), `worktree-wise-elk-9dbf` (`e27df08`).
- **PRs:** #1 merged (handoff), #2 merged (Phase 1), #5 merged (Phase 3 into Phase 2), **#3 OPEN DRAFT** `feat/phase-2-public-website` -> `main`.
- **PR #3 head checks (latest):** `workspace` SUCCESS, `database` SUCCESS; Cloudflare Workers Builds FAILURE (legacy/external). No review decision; merge state UNSTABLE.

### Worktrees (verified)

| Worktree | HEAD | Branch | Dirty | Notes |
|---|---|---|---|---|
| `<repo-root>` | `695c341` | `feat/phase-2-public-website` | **Yes** (45 tracked + 724 untracked) | Primary accumulated work; **preserve** |
| `/private/var/folders/41/w6g3srgn125cq8dvmxblpxjc0000gn/T/opencode/rotary-preview-deploy` | `695c341` | detached HEAD | Yes (`M .gitignore` only) | OpenCode preview worktree; do not touch |
| `.codebuddy/worktrees/kind-lark-cf9b` | (clean) | `worktree-kind-lark-cf9b` | No | CodeBuddy worktree; no recoverable local changes |
| `.codebuddy/worktrees/safe-rose-81a9` | `e27df08` | `worktree-safe-rose-81a9` | No | Clean; old base |
| `.codebuddy/worktrees/wise-elk-9dbf` | `e27df08` | `worktree-wise-elk-9dbf` | No | Clean; old base |

### Accumulated change counts (verified)

- Tracked: **44 modified + 1 deleted = 45**.
- Untracked: **724 paths**.
- Modified files already in PR #3: **23**. Modified files not in PR #3: **22**.
- Untracked files are not in PR #3 (PR #3 is commit-only baseline).

## 4. Differences and resolutions between the reports

| Topic | OpenCode finding (verified) | CodeBuddy report | Resolution / evidence |
|---|---|---|---|
| Report availability | OpenCode report available in-session | Not found in repo | **Unresolved document gap.** Reconciliation uses live repo evidence. |
| Worktree count | Initially 2 CodeBuddy + 1 preview noted; live shows 3 CodeBuddy + preview | Unknown | **Resolved by live git:** 3 CodeBuddy worktrees exist now; all clean. |
| Dirty main worktree | 45 tracked + 724 untracked | Unknown | **Verified by `git status --porcelain` / `git diff --stat` / untracked count.** |
| PR #3 overlap | 23 modified files overlap PR #3; 22 do not; 724 untracked new | Unknown | **Verified by comparing PR #3 file list to local modified list.** |
| CodeBuddy “lost work” claim risk | No uncommitted CodeBuddy worktree changes found | Common recovery concern | **Resolved:** CodeBuddy worktrees are clean. Any “recovery” must be by commit/branch tracing, not from dirty CodeBuddy worktrees. |
| `9dc45aa` photography divergence | Phase 3 branch has unique `9dc45aa`; Phase 2/PR3 has `1608836` | Unknown | **Verified.** Both are photography commits with overlapping assets; `1608836` is already in PR #3/Phase 2 line. `9dc45aa` is only on `feat/phase-3-auth-membership`. Do not duplicate/cherry-pick without file-level review. |
| `package-lock.json` | Untracked, npm lock in pnpm repo (74K) | Unknown | **Verified.** Treat as excluded unless intentional migration approved. |
| Root `package.json` | Modified; adds `@mrgray17/opentoken` dep | Unknown | **Verified by diff.** Needs owner decision; suspicious/unrelated to current product scope. |

## 5. File ownership and overlap matrix

*Attribution is evidence-limited. “Owner” = best-evidence source; many files are “unknown/mixed” because no per-file authorship metadata was recorded in repo.*

| File/group | Owner (best evidence) | Worktree/branch | State | Other agent overlap risk | Integration owner (proposed) | Coordination |
|---|---|---|---|---|---|---|
| PR #3 baseline commits/files on `feat/phase-2-public-website` | Historical (Sudip/Phase2/3) | main worktree / origin | committed | Low | Release coordinator | Preserve PR #3 boundary |
| 23 modified files overlapping PR #3 (auth/membership/public pages/email/invitations) | Mixed/OpenCode+prior | main worktree | modified | High (shared auth/membership paths) | OpenCode integration | Extract only intended deltas; do not push to PR #3 branch |
| 22 modified files not in PR #3 (mobile/admin/tokens/db types/lock/docs/templates) | Mixed (OpenCode/A6/overnight) | main worktree | modified | High | OpenCode integration | Split by PR group |
| `apps/web/app/admin/*`, `apps/web/components/admin/*`, `apps/web/lib/admin-*`, `apps/web/lib/club-calendar.ts` | OpenCode/A6/overnight (per logs) | main worktree | untracked/modified | High (CodeBuddy should not touch) | OpenCode | Freeze during CodeBuddy frontend tasks |
| `apps/web/app/actions/content.ts`, `apps/web/lib/content*.ts`, `apps/web/app/api/admin/media/route.ts` | OpenCode/overnight | main worktree | untracked | High | OpenCode | Full-stack owner only |
| `supabase/migrations/2026121900*`, `packages/database/src/database.types.ts`, shared content schemas | OpenCode/overnight | main worktree | untracked/modified | **Very high** | OpenCode | Schema freeze; review before any PR |
| `apps/mobile/src/**`, mobile config | OpenCode/overnight | main worktree | untracked/modified/deleted | Medium (CodeBuddy may do mobile polish) | OpenCode now; CodeBuddy only by explicit file handoff | No parallel edits on same files |
| `supabase/templates/*`, `apps/web/lib/email/*`, email preview routes | OpenCode/overnight | main worktree | untracked/modified | Medium | OpenCode | Keep with auth/email PR |
| `.agents/**` | Tooling-generated (unknown) | main worktree | untracked | Low product / high noise | Owner decision | Exclude from product PRs |
| `.codebuddy/**` | CodeBuddy tooling | main worktree | untracked metadata | Medium confusion | Exclude | Never commit |
| `ui-wireframe/**` | Design/reference export | main worktree | untracked | Low | Owner decision | Exclude or separate assets decision |
| `package-lock.json` | Unknown (likely accidental) | main worktree | untracked | High tooling risk | Exclude | Do not commit unless npm migration approved |
| root `package.json`, `pnpm-lock.yaml` | Mixed/unknown | main worktree | modified | **Very high** | Release coordinator | Manual hunk review; lock travels only with justified deps |
| OpenCode preview worktree `.gitignore` | OpenCode | preview worktree | modified | Low | Separate | Leave alone |

## 6. Complete accumulated-change inventory

### A. Tracked modified/deleted (45) — authoritative

**Overlaps PR #3 (23):** `apps/web/.env.example`, `apps/web/app/accept-invitation/page.tsx`, `apps/web/app/actions/auth.ts`, `apps/web/app/actions/membership.ts`, `apps/web/app/admin/members/page.tsx`, `apps/web/app/events/[slug]/page.tsx`, `apps/web/app/events/page.tsx`, `apps/web/app/login/page.tsx`, `apps/web/app/member/page.tsx`, `apps/web/app/membership-unavailable/page.tsx`, `apps/web/app/news/[slug]/page.tsx`, `apps/web/app/news/page.tsx`, `apps/web/app/pending-approval/page.tsx`, `apps/web/app/projects/[slug]/page.tsx`, `apps/web/app/projects/page.tsx`, `apps/web/app/reset-password/page.tsx`, `apps/web/app/sitemap.ts`, `apps/web/components/admin/membership-actions.tsx`, `apps/web/content/phase-two-content.ts`, `apps/web/lib/invitation-email.ts`, `apps/web/lib/invitations.ts`, `apps/web/package.json`, `apps/web/tests/invitation-email-flow.test.mjs`.

**Not in PR #3 (22):** `README.md`, `apps/mobile/app.json`, `apps/mobile/package.json`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/explore.tsx` (D), `apps/mobile/src/app/index.tsx`, `apps/mobile/src/constants/theme.ts`, `apps/mobile/tsconfig.json`, `apps/web/app/globals.css`, `apps/web/components/ui/icons.tsx`, `apps/web/eslint.config.mjs`, `docs/phase-3-auth-membership.md`, `package.json`, `packages/database/src/database.types.ts`, `packages/shared/src/design/tokens.ts`, `packages/shared/src/index.ts`, `pnpm-lock.yaml`, `supabase/README.md`, `supabase/config.jsonc`, `supabase/templates/invite.html`, `supabase/templates/magic_link.html`, `supabase/tests/database/phase3_membership.test.sql`.

### B. Untracked (724 paths) — grouped (complete by group)

| Group | Paths (key) | PR candidate |
|---|---|---|
| Tooling/skills | `.agents/skills/**` (large) | PR-X exclude |
| CodeBuddy metadata | `.codebuddy/**` | PR-X exclude |
| Accidental npm lock | `package-lock.json` | PR-X exclude |
| Mobile app | `apps/mobile/.env.example`, `apps/mobile/src/app/(tabs)/*`, `apps/mobile/src/app/{announcements,club,directory,leadership,login,profile,status}.tsx`, `apps/mobile/src/app/{event,news,project}/[slug].tsx`, `apps/mobile/src/components/ui.tsx`, `apps/mobile/src/content/club.ts`, `apps/mobile/src/hooks/use-async.ts`, `apps/mobile/src/lib/{env,format,supabase,types}.ts`, `apps/mobile/src/providers/auth-provider.tsx` | PR-5 |
| Web content actions/API | `apps/web/app/actions/content.ts`, `apps/web/app/api/admin/media/route.ts` | PR-3 |
| Admin routes/pages | `apps/web/app/admin/{announcements,events,news,projects,media,email-previews}/**`, `apps/web/app/admin/{layout,page}.tsx` | PR-2/3/4 split |
| Public announcements | `apps/web/app/announcements/page.tsx` | PR-3 |
| Admin components | `apps/web/components/admin/{admin-alert,admin-empty-state,admin-header,admin-page-header,admin-section,admin-sidebar,admin-stat-card,admin-status-badge,club-calendar,content-forms,media-library,media-picker}.tsx` | PR-2/3 |
| Admin/content libs | `apps/web/content/admin-navigation.ts`, `apps/web/lib/{admin-access,admin-dashboard-format,admin-dashboard,club-calendar,content-metadata,content}.ts` | PR-2/3 |
| Email service | `apps/web/lib/email/{config,format,index,previews,render,send,service,templates,types}.ts` | PR-4 |
| Web tests | `apps/web/tests/{admin-dashboard,club-calendar,content-metadata,email-templates}.test.mjs` | owning PRs |
| Docs/evidence | `docs/a6-evidence/**`, `docs/design-reference/**`, `docs/email-system-and-smtp-setup.md`, `docs/overnight-final-report.md`, `docs/overnight-implementation-log.md`, `docs/project-control/**`, `docs/proposals/**` | PR-6 / owning PRs |
| Shared content contracts | `packages/shared/src/schemas/content.ts`, `packages/shared/src/types/content.ts` | PR-1 |
| Supabase migrations/templates/seed | `supabase/migrations/20261219000000_release1_content.sql`, `supabase/migrations/20261219001000_fix_content_read_policies.sql`, `supabase/seed-local-demo.sh`, `supabase/templates/recovery.html` | PR-1 / PR-4 |
| Design wireframe export | `ui-wireframe/**` (bulk) | PR-X exclude/separate |

## 7. Final proposed PR architecture

| PR | Title (proposed) | Purpose/scope | Included files/dirs | Explicit exclusions | Deps / merge order | Base | PR #3 overlap | Required checks | Risks / decisions | Readiness |
|---|---|---|---|---|---|---|---|---|---|---|
| PR-1 | `feat(content): add content schema and shared contracts` | DB migrations + shared content types/schemas + generated DB types | 2 content migrations; `packages/shared/src/{schemas/content.ts,types/content.ts,index.ts}`; `packages/database/src/database.types.ts`; `supabase/README.md`; `supabase/config.jsonc` (if schema-related only); `supabase/seed-local-demo.sh`; minimal lockfile delta if required | no UI, no mobile, no `.agents`/`ui-wireframe`/`package-lock.json` | First. None (after base) | `main` after PR #3 merge, or stacked on PR #3 (see §9) | none directly | `pnpm --filter @rotary/shared typecheck`; web typecheck; `supabase test db`; migration review | hosted migration approval; lockfile drift; config hunk review | Needs verification |
| PR-2 | `feat(admin): admin foundation and A6 calendar batches 1-2` | Admin shell/nav/dashboard and Nepali calendar (A6 batch 1-2 only) | `apps/web/app/admin/layout.tsx`, `apps/web/app/admin/page.tsx`, admin shell components, `admin-navigation.ts`, `admin-dashboard*.ts`, `club-calendar.ts(x)`, `apps/web/components/ui/icons.tsx`, `apps/web/app/globals.css` (shell-only), `apps/web/tests/admin-dashboard.test.mjs`, `apps/web/tests/club-calendar.test.mjs`, `apps/web/package.json` + lock delta for `patrojs` | No Batch 3; no content CRUD actions; no mobile; no public landing redesign | After PR-1 preferred (types) / can parallel if no contract dep | same strategy as PR-1 | touches `package.json/lockfile` areas shared | `pnpm check`; `pnpm --filter web test`; `pnpm --filter web build`; manual admin/calendar smoke | A6 batch 3 paused; calendar edge cases unverified | Needs verification |
| PR-3 | `feat(content): admin content CRUD, media, public content reads` | Content actions/libs, admin content/media pages, public announcements + DB-backed project/news/event pages | `apps/web/app/actions/content.ts`, `apps/web/lib/{content,content-metadata,admin-access}.ts`, admin content/media components+routes, `api/admin/media/route.ts`, public content routes + sitemap/content updates, `tests/content-metadata.test.mjs` | no auth/membership/email hardening except required imports; no mobile | Depends on PR-1, PR-2 | stacked after PR-2 | overlaps PR #3 files: `projects/news/events` pages, `sitemap.ts`, `phase-two-content.ts` | web check/test/build; content RLS DB tests (missing, add before/with PR); manual CRUD/media/public visibility smoke | missing RLS tests; edit/delete/media form unverified; public media bucket risk | Needs verification |
| PR-4 | `fix(auth): membership and email hardening` | Auth/membership action fixes, email service/previews/templates, member-state UI rendering fixes | auth/membership actions/libs, membership UI, email lib/templates/previews, env example, related tests, `docs/email-system-and-smtp-setup.md`, `docs/phase-3-auth-membership.md` (if scoped) | no content schema, no mobile, no A6 batch 3 | Depends on baseline PR #3; can follow PR-2 shell for preview routes | stacked or based on PR #3/base per §9 | **high overlap with PR #3 files** | web tests/check/build; `supabase test db`; local Mailpit auth/email flow smoke (no real sends) | real email/provider unverified; M2 unresolved; careful extraction from PR3-overlapping files | Needs verification |
| PR-5 | `feat(mobile): member app MVP screens` | Expo member app replacing starter, read-only member flows | `apps/mobile/**` (all listed), mobile env example, lockfile delta | no Member Portal expansion; no push notifications; no web/server changes | Depends on PR-1 contracts and stable auth/content APIs | after PR-1 (and preferably PR-3) | none in PR #3 | mobile typecheck/lint; `expo export --platform all`; Expo web smoke; physical device smoke later | device unverified; LAN Supabase env; no push | Needs verification |
| PR-6 | `docs: project control, evidence, and release notes` | Audit/control/evidence docs | `README.md` (or owning PR), `docs/overnight-*`, `docs/project-control/*`, `docs/proposals/*`, selected A6 evidence | no runtime code; exclude large wireframe unless decided | Last / parallel | `main` | none | doc review only | may include stale claims; keep evidence labels | Ready (doc PR) with review |
| PR-X | (hold/exclude) | Non-product/accidental/large assets | `.agents/**`, `.codebuddy/**`, `ui-wireframe/**`, `package-lock.json`, unjustified root `package.json` dep | n/a | none | n/a | n/a | owner decision | accidental dependency/lockfile confusion; repo bloat | Blocked pending decision |

## 8. Dependency and merge-order diagram

```text
PR #3 (existing baseline draft: Phase 2+3 -> main)
   |
   +--> merge PR #3 to main (recommended first gate)
            |
            +--> PR-1 schema/contracts (migrations + shared types + DB types)
            |       |
            |       +--> PR-2 admin foundation + A6 1-2
            |       |       |
            |       |       +--> PR-3 content CRUD + media + public reads
            |       |
            |       +---------------------------> PR-5 mobile app (after PR-1; safer after PR-3)
            |
            +--> PR-4 auth/membership/email hardening (can branch after PR #3/base; rebase after PR-2 if preview routes depend)
            |
            +--> PR-6 docs/evidence (anytime, but best after facts stabilized)

PR-X excluded/held: .agents, .codebuddy, ui-wireframe, package-lock.json, suspicious root dep
```

## 9. Branch strategy and PR #3 handling

- **Preserve PR #3.** Do not push accumulated local changes to `feat/phase-2-public-website`. Do not widen PR #3 scope.
- **Divergence (`9dc45aa`):** `feat/phase-3-auth-membership` contains unique `9dc45aa` (photography) plus older Phase 3 commits; `feat/phase-2-public-website` contains `1608836` (photography, already in PR #3) and later commits. `9dc45aa` is **not** in Phase 2. File-level diff shows overlap but not identical commit lineage. **Recommendation:** do not cherry-pick `9dc45aa` into PR #3. Treat `1608836`/PR #3 as the authoritative photography integration unless a visual/file diff proves `9dc45aa` has missing approved assets; if needed, extract only specific missing files after manual diff review.
- **Extraction approach (safe):** use a clean dedicated worktree/clone from the chosen base (`main` after PR #3 merge preferred). For each PR, copy/apply only the exact file set from the dirty main worktree as a reviewed patch; run checks; commit there. Never destructive-clean the main worktree.
- **Base recommendation:** **preferred = merge PR #3 to `main` first, then PR-1..PR-6 as small PRs based on `main`.** This removes PR #3 overlap ambiguity.  
  **If PR #3 cannot merge yet:** stack PR-1 on PR #3 head (or base on `feat/phase-2-public-website`) but keep as separate PRs with explicit “depends on #3”; avoid mixing PR-4 files that already overlap PR #3 without careful diff-splitting. Do not retarget by force-push.
- **No worktrees/branches created now.**

## 10. Verification and release-readiness matrix

| Item | Status | Evidence |
|---|---|---|
| Git/PR/worktree state | **Verified (this session)** | git status/worktree/branch/log, gh pr/repo commands |
| PR #3 checks | **Verified (GitHub metadata)** | workspace+database SUCCESS; Workers Builds FAILURE (legacy) |
| Dirty worktree inventory | **Verified (this session)** | 45 tracked + 724 untracked; PR3 overlap 23/22 |
| CodeBuddy worktrees clean | **Verified** | all 3 clean |
| 9dc45aa divergence | **Verified** | branch contains/log/show/diff |
| Web tests/typecheck/lint/build on current dirty state | **Reported previously, not rerun** | overnight/project-control logs |
| Mobile typecheck/lint/export | **Reported previously, not rerun** | overnight log |
| Supabase DB tests on current dirty state | **Reported previously for earlier state; not rerun** | CI history + logs |
| Content RLS/storage automated tests | **Not verified / missing** | no content SQL test file |
| Admin content edit/delete/unpublish/media form | **Partially verified / not verified** | logs: create/publish/API path; no full CRUD/form |
| Auth invite/reset live flows | **Partially verified** | build-checked; live link flow not evidenced |
| Mobile physical device | **Not verified** | Expo web only |
| Email real delivery | **Blocked** | safety policy; no secrets/domain/use |
| Hosted Supabase migration of 2 content migrations | **Blocked / not done** | local migrations untracked; no hosted action |
| Vercel project/env/preview/production | **Blocked/unverified from here** | no CLI/auth; docs pending |
| Security M2 | **Unresolved** | prior logs note open/unknown |

**Minimum checks per PR (before publish/merge):** PR-1: shared typecheck + web typecheck + `supabase test db` + migration review. PR-2/3/4: `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm --filter web test`, `pnpm --filter web build`, relevant DB tests/manual smoke. PR-5: mobile typecheck/lint/expo export + web smoke. PR-6: doc review. All: GitHub Actions `workspace` + `database` green.

## 11. Exclusions and decisions requiring approval

**Exclusions (must not include/publish now):** `.codebuddy/`, `package-lock.json` (unless intentional npm migration), `.agents/**` and `ui-wireframe/**` unless explicitly approved, secrets/env values, hosted DB changes, real email config/use, deploy config changes.

**Decisions needing owner approval:**
1. Exclude `package-lock.json` and investigate/remove accidental root dep `@mrgray17/opentoken` from `package.json`/lock strategy? (evidence: root package.json modified, npm lock untracked).
2. Confirm extraction base: merge PR #3 first then branch from `main` (recommended) vs stack on PR #3/Phase 2.
3. Confirm handling of `9dc45aa` vs `1608836` photography (recommended: keep PR #3 `1608836`, no cherry-pick).
4. Confirm whether `.agents/**`, `ui-wireframe/**`, `docs/a6-evidence/**` belong in git PRs or external artifacts.
5. Approve PR-1 migration review path and later hosted migration window (no auto-apply).
6. Assign CodeBuddy a file-owned task only after PR/file freeze (recommended: mobile polish, no shared schema/actions).

## 12. Exact recommended next action

**Next safe action (no code/publish):** Owner approves (a) PR-X exclusions (`package-lock.json`, `.agents`, `.codebuddy`, `ui-wireframe`, root opentoken dep), (b) “merge PR #3 first, then extract PR-1..PR-6 from `main` in a clean worktree” strategy, and (c) confirm `9dc45aa` is superseded by PR #3 `1608836`. After approval, create a **clean dedicated worktree** for PR-1 extraction only and produce a file-exact patch/commit plan (still no push) for review.
