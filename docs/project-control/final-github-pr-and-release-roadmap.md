# Final GitHub PR & Release Execution Roadmap

- **Date:** 2026-12-20
- **Mode:** READ-ONLY planning and verification. No fix, migration, deploy, hosted-setting change, PR mutation, commit, push, merge, or user/email action was performed.
- **Repository:** `rotary-club-rudramati-kathmandu/Rotary-Club-of-Rudramati-Kathmandu-Digital-Ecosystem`
- **Main worktree:** `<repo-root>`
- **Expected / verified PR #3 HEAD:** `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`
- **Hosted Supabase project (from source reports):** `rotary-digital-ecosystem` / `bgmekngdcyvgpryofxdx` (`ap-southeast-1`)
- **Vercel project supplied by owner:** `aura-ff3b/rotary-club-of-rudramati-kathmandu-digital-ecosystem`
- **Production URL supplied by owner:** `https://rotary-club-of-rudramati-kathmandu.vercel.app/`

## Source reports reconciled

| Report | Availability | Use in this roadmap |
| --- | --- | --- |
| `docs/project-control/opencode-deployment-infrastructure-audit.md` (current worktree) | **Present** (223 lines) | Verdict `READY AFTER SPECIFIC REMEDIATIONS`; Vercel/Cloudflare/production HTTP evidence; findings D1–D7. |
| `<worktree-path>` | **Present** (374 lines) | Qoder backend/hosted Supabase audit; findings R-01–R-13; exact hosted Auth/SMTP/migration/RLS evidence. |
| `<worktree-path>` | **Present** (371 lines) | Consolidated findings CR-01–CR-18, batches A–H, gates G0–G7, acceptance criteria. |
| `docs/project-control/final-github-pr-and-release-roadmap.md` (this deliverable) | **Absent immediately before creation** | Created by this task; no existing file was overwritten. |

No source report was unavailable, so none was substituted or reconstructed. All findings below are attributed to those reports plus fresh read-only checks performed in this task. No test is claimed as passed without recorded evidence.

---

## 1. Executive release decision

**Decision: `NOT RELEASE-READY TODAY — READY AFTER SPECIFIC REMEDIATIONS.`**

The code and database foundations are sound: PR #3 HEAD matches the expected SHA, its `workspace` and `database` CI checks pass, all 7 Phase 3 migrations match hosted history, all 16 repository functions match hosted bodies, RLS is enabled on all 5 hosted `public` tables, and hosted production has no members, test fixtures, or elevated users. Nothing in the backend audit requires a schema change to PR #3 before merge.

Production is nevertheless blocked by hosted configuration and verification gaps, not by PR #3 code:

- Hosted Supabase Auth has public sign-up enabled, a localhost `site_url`, an empty redirect allowlist, a 6-character password minimum, default email subjects, and custom SMTP disabled (Qoder R-01–R-05).
- Vercel authenticated settings and environment presence/scope are unverifiable from this machine; current production metadata still shows the `NEXT_PUBLIC_SITE_URL` defect (empty 110-byte sitemap, no canonical/`og:url`, no `Sitemap:` in `robots.txt`) — re-verified live in this task.
- The external Cloudflare `Workers Builds` check is failing with no verified root cause or disposition.
- GitHub `main` has no branch protection and no ruleset.
- Production is uninitialized (0 users, 0 bootstrap rows); a controlled one-time Super Admin bootstrap is a separate prerequisite.
- The main worktree carries substantial dirty work that must not contaminate PR #3.

**Merge readiness and launch readiness are deliberately separated:**

- **PR #3 merge readiness:** achievable earlier *only if* merging is confirmed not to auto-deploy to production, the scope freeze (G0) is verified, and the Cloudflare/governance disposition (CR-08/CR-14) is recorded. If `main` auto-deploys, treat every Critical/High hosted blocker as a merge blocker as well.
- **Production launch readiness:** requires all Critical/High blockers closed, Batch H verification evidence, G7 sign-off, and exactly one verified Super Admin bootstrap.

**This task did not start implementation. Awaiting your approval.**

---

## 2. Verified current repository and PR #3 state

All values below were read fresh in this task; historical counts from earlier reports were not assumed current.

### 2.1 Identity, status, and worktrees

| Item | Verified value |
| --- | --- |
| Branch | `feat/phase-2-public-website` |
| HEAD | `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075` — **matches expected** |
| `git status --short` | **115** lines (untracked directories collapsed) |
| Tracked changes | **45**: 44 modified (`M`), 1 deleted (`D`) |
| Untracked paths (`git ls-files --others --exclude-standard`) | **729** |
| Porcelain v1 SHA-256 | `35f9900a20d503ca400bcf8d921b8026ded377bb68405aaaf85ba2ec6386881c` |
| Tracked diff-stat SHA-256 | `41e87687de2c296263d71b74266732357442ac146e23f343e5b5ea5ee1758d7e` |
| Staged diff-stat SHA-256 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` (clean index) |
| Local `main` | `be98293` — behind `origin/main` by 8 |
| `origin/main` | `e27df08534c2d58ba99b1f9ed65f60f4e5bf54d52f17644500a68fa505812275` |
| `origin/feat/phase-2-public-website` | same SHA as HEAD |

Worktrees (6 registered; **none modified or reused by this task**):

| Worktree | HEAD | Branch / state |
| --- | --- | --- |
| main worktree (above) | `695c341` | `feat/phase-2-public-website` (dirty) |
| `<worktree-path>` | `695c341` | detached (Qoder audit worktree; reports read only) |
| `/private/var/folders/41/w6g3srgn125cq8dvmxblpxjc0000gn/T/opencode/rotary-preview-deploy` | `695c341` | detached |
| `…/.codebuddy/worktrees/kind-lark-cf9b` | `e27df08` | `worktree-kind-lark-cf9b` |
| `…/.codebuddy/worktrees/safe-rose-81a9` | `e27df08` | `worktree-safe-rose-81a9` |
| `…/.codebuddy/worktrees/wise-elk-9dbf` | `e27df08` | `worktree-wise-elk-9dbf` |

Dirty-worktree facts relevant to scope: **23 tracked files modified in the main worktree are also files changed in PR #3** (e.g. `apps/web/.env.example`, `apps/web/app/actions/auth.ts`, `apps/web/app/login/page.tsx`, `apps/web/lib/invitations.ts`, `apps/web/sitemap.ts`, `apps/web/package.json`, test files). Untracked work includes `supabase/migrations/20261219000000_release1_content.sql`, `supabase/migrations/20261219001000_fix_content_read_policies.sql`, `supabase/templates/recovery.html`, `apps/web/lib/email/**`, admin/content UI, `package-lock.json`, root `package.json` dependency `@mrgray17/opentoken`, `apps/web/package.json` dependency `patrojs`, plus `.agents/`, `.codebuddy/`, `.qoder/`, `ui-wireframe/`. None of this is in PR #3 HEAD; the two untracked migrations are not on the hosted database (Qoder §4).

### 2.2 PR #3 state (live GitHub)

| Item | Verified value |
| --- | --- |
| State / draft | **OPEN, DRAFT** |
| Head / base | `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075` → `main` |
| Mergeable / merge state | `MERGEABLE` / `UNSTABLE` |
| Reviews | none; `reviewDecision` empty; no requested changes |
| Commits | 8 |
| Changed files | **153** (100 + 53 via REST pagination) |
| Diff size | +10,468 / −520 |
| `workspace` check | **PASS** — run `50078483159`, job `154392453722` |
| `database` check | **PASS** — run `50078483159`, job `154392453116` |
| Cloudflare check | **FAIL** — `Workers Builds: rotary-club-of-rudramati-kathmandu-digital-ecosystem`, app `cloudflare-workers-and-pages`, completed `2026-12-17T14:41:18Z`, build `7ac0b2a1-b974-4440-a014-981fc962e1ed`; output contains only build/script links; bot comment records `Failed` / `Not deployed`. Dashboard log inaccessible; **root cause unverified**. |
| Changed-file scope | Phase 2 public pages/components/content/images; Phase 3 auth/membership pages/lib/tests; `apps/web/proxy.ts`, `next.config.ts`, `package.json`; `pnpm-lock.yaml`, `pnpm-workspace.yaml`; `packages/database`/`packages/shared` types/schemas; `supabase/config.jsonc`, 7 Phase 3 migrations, `invite.html`, `magic_link.html`, 4 pgTAP test files; deployment/phase docs and phase-2 research assets. |

### 2.3 Does merging PR #3 trigger a production deployment?

**Not verifiable from this machine; treat as YES until a human proves otherwise.**

Evidence: the repository has exactly one workflow, `.github/workflows/checks.yml`, triggered by `pull_request` and `push` to `main`, performing checks only — **no deploy job**. GitHub Deployments API returns `0` records; there are no repository webhooks listed; no Vercel check runs appear on PR #3 head or on `origin/main` head. The production URL is served by Vercel, and both source reports and the Vercel runbook designate `main` as the intended production branch, so a Vercel Git integration would normally auto-deploy on merge to `main` without publishing GitHub Deployment records.

Consequence: **do not merge PR #3 while Critical/High hosted blockers remain open** unless G2 explicitly confirms production auto-deploy is disabled/frozen for the merge window.

### 2.4 GitHub governance

- `GET /branches/main/protection` → `404 Branch not protected`.
- `GET /rulesets` → empty list.
- No required checks or required reviews are enforced; the failing Cloudflare check is visible but non-gating.

### 2.5 Live production smoke (re-run in this task, read-only)

| Check | Result |
| --- | --- |
| `https://rotary-club-of-rudramati-kathmandu.vercel.app/` | `200` |
| `http://…/` | `308` to HTTPS |
| `/sitemap.xml` | `200`, **110 bytes** (empty `<urlset>`) |
| `/robots.txt` | `200`; no `Sitemap:` line |
| Homepage canonical / `og:url` | **absent** |
| `/member`, `/admin/members` | `200` prerendered shells (not proof of authorization correctness) |

This confirms reachability and the same metadata defect recorded in the deployment audit; it does **not** prove functional, auth, or database correctness.

### 2.6 Reconciliation notes

- Status-count differences across reports (114/115 short lines; 726→728→729 untracked paths) are counting-method/snapshot differences (short status collapses untracked directories; `git ls-files --others` expands them) plus files created between snapshots. Fresh values are in §2.1.
- "Site reachable" and "Vercel config unverified" are both true and non-contradictory.
- `/member` and `/admin/members` returning 200 shells plus backend RLS being correct is an unresolved runtime-verification gap, not proof of a leak or of safety.
- SMTP disabled was verified in the original Qoder audit via a read-only sentinel config diff; it was not re-probed by later turns and must be re-checked in the dashboard before sign-off.

---

## 3. Remediation classification matrix (A–F)

**Placement rule:** dashboard/CLI configuration stays in Supabase/Vercel/GitHub; SQL migrations contain only database-object changes; hosted configuration is never moved into a SQL migration merely for convenience. Each finding appears once under its primary owner; cross-category dependencies are stated explicitly. All CR-01–CR-18 are covered.

Columns: **Blocks merge?** = blocks merging PR #3; **Blocks prod?** = blocks production deployment/launch. "Approval" = named human sign-off required before execution.

### A — Application/code PR (repository code change)

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-07b (High, repo portion) | If repo reproducibility is desired, add a reviewed recovery template and its config **in a separate future PR**; never add it to PR #3. Hosted application itself is CR-07a (category C). | `supabase/templates/recovery.html`, `supabase/config.jsonc` in a new PR based on merged `main` | G0 scope freeze; PR #3 merged; hosted recovery template review (CR-07a); template wording approval | No | No | PR diff shows no recovery file in PR #3; future PR CI (`workspace`/`database`) pass; template links use `{{ .ConfirmationURL }}` | Revert the future PR; hosted template state unchanged | Repository maintainer + release owner |
| CR-10b (Medium, process portion) | Document a migration rule/checklist: explicit `REVOKE`/least-privilege `GRANT`, RLS policies and tests for every new `public`/`storage` object. | Repository contribution docs / `docs/project-control/` in a future docs PR | CR-09/CR-10a decision; maintainer review | No | No | Reviewed doc in PR; CI checks pass; future migrations demonstrably follow it | Revert doc PR | Repository maintainer |
| CR-17b (Low, test portion) | Keep/extend pgTAP membership regression tests alongside the enum-cast migration. | `supabase/tests/database/phase3_*test.sql` in the future migration PR | CR-17a; local/staging DB | No | No | `database` CI / `supabase test db` pass on approved environment | Revert test/migration PR | Backend reviewer |
| CR-18 (Low) | Remove or explicitly annotate the historical workerd/OpenNext cache-limit comment so docs reflect Vercel-only hosting; do not reintroduce Cloudflare config. | `apps/web/next.config.ts` (and related docs) in a future docs PR | CR-08 disposition; PR #3 merged | No | No | Diff shows no Wrangler/OpenNext config at HEAD; CI pass | Revert docs PR | Repository maintainer |

### B — Dedicated database migration PR (never applied directly to hosted)

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-09 (Medium) | Reconcile hosted-only `public.rls_auto_enable()` and event trigger `ensure_rls`: either drop them after dependency confirmation, or adopt them explicitly with `REVOKE EXECUTE` from `PUBLIC`, `anon`, `authenticated`. | **New reviewed migration** under `supabase/migrations/` in a post-PR-#3 PR; not PR #3; not manual hosted edit | Keep/remove decision; migration author + backend reviewer; staging/local test path; backup/PITR review | No | No (hardening recommended before G7 sign-off) | `supabase db advisors` shows no anon/authenticated `rls_auto_enable` finding; RLS still on 5 tables; 16 function bodies unchanged; pgTAP pass | Approved revert migration or restore captured function/trigger/ACL definitions; PITR if needed | Migration/backend reviewer + Supabase operator |
| CR-10a (Medium) | Ensure future migrations (notably the untracked content/media migrations) explicitly revoke default public/anon/authenticated privileges and grant/RLS-test least privilege before any application. | New migration(s) + tests in future PRs; review of `supabase/migrations/20261219000000_release1_content.sql` and `…01000_fix_content_read_policies.sql` | CR-09 decision; CR-10b checklist; PR #3 merged | No | No for PR #3; **yes for any future object-adding migration** | `pg_default_acl` review; migration diff shows explicit grants/revokes + RLS; ACL/pgTAP checks; no `anon` DML/EXECUTE | Revert future migration; restore prior ACLs | Migration/backend reviewer |
| CR-17a (Low) | Add explicit `'pending'::public.membership_status` cast in `accept_membership_invitation` when that function is next changed. | New reviewed migration in a future PR (with CR-17b tests) | Backend reviewer; no PR #3 change | No | No | `supabase db lint` warning resolved; function signature/behavior unchanged; hosted body parity preserved | Revert migration; restore prior function body | Migration/backend reviewer |
| Scope note (CR-13) | The two untracked release1 content migrations are **future PR-1 work**, are not in PR #3 and are not on hosted. Do not apply them manually to production. | Future content PR only | G0 scope freeze | No | Yes if accidentally applied | Hosted migration history still shows only the 7 Phase 3 versions until an approved future migration | Do not apply; no hosted change made | Release owner |

### C — Supabase Dashboard / approved CLI configuration

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-01 (Critical) | Disable hosted email sign-up (`auth.enable_signup=false`); keep anonymous sign-in and manual linking disabled; preserve invite-only flow. | Supabase Dashboard Auth settings (or approved scoped Management API) for `bgmekngdcyvgpryofxdx` | G0 freeze; named approver; current settings captured read-only (no secrets) | **Yes** | **Yes** | `/auth/v1/settings` shows `disable_signup:true` (publishable key used internally, never printed); `supabase config diff` clean; no public account creation | Restore prior toggle value from recorded non-secret baseline; re-run config diff | Supabase project owner + release/security owner (G1) |
| CR-02 (High) | Set hosted `site_url` to the canonical production HTTPS origin; set `additional_redirect_urls` to only exact callback URL(s), no localhost in production. | Supabase Dashboard Auth URL settings | **Depends on CR-03/CR-04 canonical origin decision (D) and G2** | **Yes** | **Yes** | `supabase config diff` + controlled invite/recovery link inspection; no wildcard redirect; Preview callback only if intentionally supported | Restore prior URLs from recorded baseline | Supabase owner + release owner (G2) |
| CR-06 (High) | Set hosted minimum password length to `12` and approved password requirements; do not weaken. | Supabase Dashboard Auth settings | Auth change window with CR-01/CR-02; G1 | **Yes** | **Yes** | Config diff shows 12; controlled negative test rejects <12 with an approved test account; zero real users unaffected | Restore prior value | Supabase owner + security owner (G1) |
| CR-07a (High) | Apply reviewed invite, magic-link, and recovery templates in hosted Auth; verify **bodies** in dashboard, subjects, `{{ .ConfirmationURL }}`, and production origin. | Supabase Dashboard Auth → Email Templates | CR-02 origin; CR-05 SMTP; reviewed wording; CR-07b repo work optional/separate | **Yes** | **Yes** | Dashboard body/subject inspection; controlled render/delivery to approved recipient; links target production origin | Restore prior templates from recorded baseline; pause invitations | Release/content owner + Supabase owner (G3) |
| CR-16 (Low) | Align minor drift (email max frequency, OTP length, TOTP MFA, SMS confirmations, pooler/storage-vector) to an intentional documented baseline. | Supabase Dashboard Auth / project settings | Auth batch with CR-01/CR-06 | No | No | `supabase config diff` shows intentional values only; provider states in `/auth/v1/settings` | Restore prior values | Supabase owner (G1) |
| CR-11a (Medium) | Enable DB SSL enforcement after client compatibility check; optionally restrict network CIDRs (hosted side). | Supabase Dashboard network/SSL settings | Vercel/pooler connectivity inventory from CR-04; G4 | No hard block | No hard block (recommended hardening) | `ssl-enforcement get` shows enforced; `network-restrictions get` matches approved scope or documented risk; app/admin connectivity healthy | Revert SSL/network settings from recorded baseline | Supabase operator + security owner (G4) |
| CR-12a (Medium) | Create/verify the initial administrator Auth account through a trusted administrative interface (sign-up disabled for public); verify email out of band. | Supabase Auth admin interface (not a public sign-up) | CR-01–CR-07 verified; G5; verified identity/email; no other users | No | **Yes** (pre-launch prerequisite) | `auth.users` count intentional; out-of-band identity confirmation recorded; no test fixtures | Stop if wrong account; approved corrective procedure only | Release owner + Supabase admin + second verifier (G5) |

### D — Vercel project settings / environment variables

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-03 (High) | Set `NEXT_PUBLIC_SITE_URL` to the exact canonical HTTPS origin in Production (and Preview if intended); redeploy; verify metadata. | Vercel project Environment Variables for `apps/web` | Canonical origin decision (custom domain vs current `vercel.app` URL); G2 | **Yes** | **Yes** | Authenticated env presence/scope check (no values printed); `sitemap.xml` non-empty, canonical/`og:url` present, `robots.txt` has `Sitemap:`; Auth callback origin matches | Restore prior env presence and redeploy prior known-good deployment | Vercel project owner + release owner (G2) |
| CR-04 (High) | Authenticated verification/correction of GitHub connection, Production Branch `main`, Root Directory `apps/web`, Next.js preset, Node `24.x`, install/build commands, Preview settings; confirm env names/scopes; scan for client-side secret leakage. | Vercel project Settings + Environment Variables | Authenticated Vercel access; CR-03 origin; G2 | **Yes** | **Yes** | Dashboard/API settings record; deployment history/commit mapping; Preview build of PR head; client bundle/env references inspected without printing values; service-role/bootstrap token absent from browser payloads/logs | Restore prior settings/env presence and redeploy prior known-good deployment | Vercel owner + security reviewer (G2) |
| CR-12b (Medium) | Temporarily set server-only `SUPER_ADMIN_BOOTSTRAP_TOKEN` for the one-time bootstrap, then **remove it and redeploy**. | Vercel Production Environment Variables | All P0 gates passed; G5; strong token generated in secret manager | No | **Yes** | Env present only during bootstrap window; absent after removal/redeploy; no value in repo/chat/logs/bundle | Remove token immediately; if route fails before insert, fix cause before any retry | Release owner + security owner (G5) |

### E — GitHub repository governance

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-08 (High) | Inspect Cloudflare build `7ac0b2a1-…` log, record actual cause and disposition; with approval, disable/remove the obsolete Cloudflare GitHub/Workers integration **or** document it explicitly as non-gating. Never disable/disconnect without evidence and approval. | Cloudflare dashboard + GitHub App/integration settings + project-control record | Human Cloudflare dashboard access; GitHub admin; G6 | **Yes** (governance gate; PR remains DRAFT until recorded) | **Yes** for launch sign-off; not a Vercel runtime blocker by itself | Check-run/build-log evidence recorded; PR check list reflects intended gating; production still served by Vercel afterward | Restore prior integration settings from recorded baseline; keep build history | Cloudflare admin + GitHub admin + release owner (G6) |
| CR-14 (Medium) | Configure `main` branch protection/ruleset requiring human review and required checks (`workspace`, `database`, plus the intentional Cloudflare policy from CR-08). | GitHub repository branch protection / rulesets | CR-08 disposition; GitHub admin; G6 | **Yes** (recommended mandatory before merge) | No runtime block | Ruleset/branch-protection API/UI shows required review/checks; PR #3 requirements align without force-merge | Restore prior ruleset/protection config | GitHub admin + release owner (G6) |

### F — Production operational tasks requiring explicit approval (not code PRs)

| ID / severity | Exact remediation | Correct location | Dependencies / prerequisites | Blocks merge? | Blocks prod? | Verification evidence | Rollback / recovery | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-05 (High) | Obtain/verify club sending domain; configure SPF/DKIM/DMARC; enable Supabase Auth custom SMTP with approved provider credentials, sender/admin/reply-to; send **one controlled test** to a named recipient. | DNS zone + email provider + Supabase Auth SMTP settings | CR-02 origin; approved domain/provider/credentials/recipient; G3 | **Yes** | **Yes** | Provider logs + approved inbox/headers; SMTP enabled with approved sender; no real member emailed; no secrets exposed | Revert SMTP/templates; follow provider DNS rollback; pause invitations | Domain/email admin + Supabase owner + release owner (G3) |
| CR-12c (Medium) | One-time HTTPS POST to `/api/admin/bootstrap` with bearer token and verified user UUID/email; verify exactly one bootstrap row/audit event/super_admin; remove token. | Production `/api/admin/bootstrap` route (operational invocation only; no code change) | CR-01–CR-07 + CR-04 verified; deployed PR-#3-ready build; G5; two-person verification | No | **Yes** | Exactly 1 `platform_bootstrap` row, 1 active `super_admin`, audit event `super_admin_bootstrapped`; admin reaches `/admin/members`; token absent; no fixtures | **No blind retry**; singleton blocks second bootstrap; stop and use approved corrective migration/service-role procedure with backup review | Release owner + Supabase admin + second verifier/security owner (G5) |
| CR-13 (Medium) | Enforce scope gate: PR #3 stays exactly at `695c341`; preserve dirty worktree; never reset/stash/clean/discard or push dirty local work to PR #3; never apply untracked SQL to production. | Git/repository operations and release process (no file change) | G0; G7 before merge/deploy | **Yes** | **Yes** if contamination would deploy unreviewed code | `git rev-parse HEAD`, `git status`, PR file list vs allowed scope; hosted migration history = 7 versions; dirty baseline fingerprints preserved | No destructive Git operation; work in approved isolated worktree/branch | Release owner + repository maintainer (G0) |
| CR-15 (Medium) | Runtime/protected-route QA: unauthenticated and authenticated states on Preview + production; protected shells, callback/session, cookies/cache, invitation/recovery/admin flows; controlled accounts only. | Testing/verification only; code change only if a defect is found (new approved batch) | CR-01/02/03/04/07/12 for meaningful states; G7; approved test accounts/recipient | **Yes** (verification gate) | **Yes** (verification gate) | Browser/HTTP evidence; no protected data in shell HTML; correct redirects/denials; no error markers; cookies secure; no-store/cache headers; tests pass | No config rollback; if fail, pause release and open targeted remediation | QA + backend/frontend + security owner (G7) |
| CR-11b (Medium) | Signed risk acceptance if broad CIDRs remain (with compensating controls and review date), or confirm restriction applied. | Release risk record / security sign-off | CR-11a connectivity evidence; G4 | No | No hard block | Signed acceptance or restriction evidence; review date recorded | Re-open decision if acceptance expires | Security/release owner (G4) |

---

## 4. Proposed GitHub PR breakdown (smallest safe set)

File lists below are grounded in the live repository/PR inspection; `<new>` denotes a proposed file, not an existing one. No file change is made by this roadmap.

### PR #3 — existing foundation PR (keep unchanged)

- **Title:** `Deliver Phase 2 public website and Phase 3 membership platform` (current).
- **Purpose / scope:** the 153 files already at head `695c341` — Phase 2 public pages/components/content/images/docs; Phase 3 auth/membership pages, `lib/`, tests; `proxy.ts`, `next.config.ts`, `package.json`, lockfiles, shared/database types, `supabase/config.jsonc`, 7 Phase 3 migrations, `invite.html`/`magic_link.html`, 4 pgTAP suites.
- **Dependencies:** none; it is the base for all later PRs.
- **Tests / CI:** `workspace` and `database` (currently PASS at head); pgTAP suites in CI; Cloudflare check disposition recorded (CR-08) before merge.
- **Acceptance:** head unchanged; scope clean (CR-13); no dirty-worktree files folded in; required checks enforced or explicitly documented.
- **Merge prerequisites:** G0 + G6 + G7; if `main` auto-deploys, also CR-01–CR-07, CR-04, CR-13, CR-15.
- **Can remain foundation?** Yes. **Independent?** Already developed; do not widen.

### PR-1 — Membership SQL hardening and lint follow-up (future)

- **Title (proposed):** `Harden membership SQL drift, privileges, and lint follow-ups`.
- **Scope:** CR-09, CR-10a/b, CR-17a/b, CR-18. Resolve `rls_auto_enable`/`ensure_rls`; least-privilege/RLS migration rules; explicit enum cast with pgTAP regression; Vercel-only comment cleanup.
- **Expected files:** `supabase/migrations/<new-hardening>.sql`, `supabase/tests/database/phase3_*test.sql` (existing, extended), `apps/web/next.config.ts`, repo contribution/project-control docs. **Not** the untracked release1 content migrations.
- **Dependencies:** PR #3 merged; keep/remove decision; migration reviewer; staging/local DB.
- **Tests / CI:** `workspace`, `database`, `supabase test db`, `supabase db advisors`, `supabase db lint`.
- **Acceptance:** advisors clean of anon/authenticated `rls_auto_enable` finding; lint warning resolved; 5 tables RLS-enabled; 16 function bodies/ACLs intact; no PR #3 file silently changed.
- **Merge prerequisites:** G4; PR #3 merged. **Independent?** Yes, after PR #3.

### PR-2 — Content foundation and read policies (future, not release-blocking)

- **Title (proposed):** `Add Release 1 content schema and read policies`.
- **Scope:** the two untracked migrations plus content lib/UI needed to use them.
- **Expected files:** `supabase/migrations/20261219000000_release1_content.sql`, `supabase/migrations/20261219001000_fix_content_read_policies.sql`, `apps/web/lib/content.ts`, `apps/web/lib/content-metadata.ts`, `apps/web/tests/content-metadata.test.mjs`, `apps/web/app/admin/**` (announcements/events/news/projects/media/layout), `apps/web/components/admin/{admin-*,club-calendar,content-forms,media-library,media-picker}.tsx`, `apps/web/app/api/admin/media/route.ts`, content types in `packages/database/src/database.types.ts` and `packages/shared/src/index.ts`.
- **Dependencies:** PR #3 merged; PR-1 privilege conventions; explicit review of RLS/`anon` exposure before any hosted application.
- **Tests / CI:** `workspace`, `database`, pgTAP/ACL checks; preview smoke.
- **Acceptance:** least-privilege grants, RLS tests, no default-grant exposure; no manual hosted application.
- **Merge prerequisites:** G4; separate review. **Independent?** Mostly yes after PR #3; overlap with PR #3-modified files requires rebasing onto merged `main`.

### PR-3 — Provider-independent application email (future, not required for PR #3 release)

- **Title (proposed):** `Add opt-in application email delivery with preview tooling`.
- **Scope:** uncommitted email system; **not** the PR #3 email dependency (PR #3 uses Supabase Auth email).
- **Expected files:** `apps/web/lib/email/{brand,delivery-log,provider,render,send,workflow-notifications}.ts`, `apps/web/lib/email/providers/resend.ts`, `apps/web/lib/email/templates/index.ts`, `docs/email-system-and-smtp-setup.md`, `apps/web/app/admin/email-previews/**`, `apps/web/.env.example` (email variable names), related tests `<new>`.
- **Dependencies:** PR #3 merged; PR-2 if workflow notifications consume content; credentials/sending domain from CR-05 (never in repo); `EMAIL_DELIVERY_ENABLED=true` opt-in guard.
- **Tests / CI:** `workspace`, unit tests for render/provider guard; no real email in CI.
- **Acceptance:** no secret values in repo; guarded opt-in; no effect on Supabase Auth email path.
- **Merge prerequisites:** separate review; G3 for any provider config. **Independent?** Yes after PR #3.

### PR-4 — Auth/membership refinements from the dirty worktree (future)

- **Title (proposed):** `Refine membership, auth, and public-page behavior after PR #3`.
- **Scope:** the 23 tracked files currently modified in the main worktree that overlap PR #3 (e.g. `apps/web/app/actions/auth.ts`, `apps/web/app/actions/membership.ts`, `apps/web/app/member/page.tsx`, `apps/web/app/sitemap.ts`, `apps/web/lib/invitations.ts`, `apps/web/lib/invitation-email.ts`, `apps/web/components/admin/membership-actions.tsx`, `apps/web/tests/invitation-email-flow.test.mjs`) plus related non-overlapping modified files.
- **Dependencies:** PR #3 must be merged first; these changes must be re-applied/rebased onto merged `main` from an approved clean worktree — **never pushed onto PR #3's source branch**.
- **Tests / CI:** `workspace`, `database`, invitation/recovery tests; browser smoke.
- **Acceptance:** no PR #3 scope contamination; dirty main worktree preserved until extraction is approved.
- **Merge prerequisites:** G0; separate review. **Independent?** No — depends on PR #3 merge.

### PR-5 — Mobile app adjustments (future)

- **Title (proposed):** `Align mobile app with updated shared tokens and navigation`.
- **Expected files:** `apps/mobile/app.json`, `apps/mobile/package.json`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/index.tsx`, `apps/mobile/src/app/(tabs)/home.tsx`, `apps/mobile/src/app/(tabs)/news.tsx`, `apps/mobile/src/app/(tabs)/projects.tsx`, `apps/mobile/src/components/ui.tsx`, `apps/mobile/src/constants/theme.ts`, `apps/mobile/tsconfig.json`, deletion `apps/mobile/src/app/explore.tsx`.
- **Dependencies:** PR #3 merged for shared token/type alignment; physical-device QA remains a separate operational verification (§7).
- **Tests / CI:** `workspace` (Expo export), mobile build/typecheck.
- **Acceptance:** Expo export passes; no Member Portal development started.
- **Merge prerequisites:** separate review. **Independent?** Mostly yes after PR #3.

### PR-6 — Dependency hygiene (future, needs justification)

- **Title (proposed):** `Resolve dependency source and lockfile consistency`.
- **Expected files:** root `package.json` (`@mrgray17/opentoken`), `apps/web/package.json` (`patrojs`), `pnpm-lock.yaml`, untracked `package-lock.json`.
- **Dependencies:** decision whether each dependency is required; prefer a single pnpm lockfile.
- **Tests / CI:** frozen-lockfile install, `workspace`, `database`.
- **Acceptance:** no unjustified root dependency; no stray npm lockfile; `pnpm install --frozen-lockfile` passes.
- **Merge prerequisites:** explicit dependency decision. **Independent?** Yes.

### Explicitly **not** PRs

All category C/D/E/F work: hosted Supabase Auth/SMTP/templates/network settings, Vercel settings/env, Cloudflare disposition, GitHub rulesets, DNS/email, bootstrap, and controlled production tests. These are operational changes with approval gates, not code PRs. `.agents/**`, `.codebuddy/**`, `.qoder/**`, `ui-wireframe/**` remain excluded/preserved.

---

## 5. Ordered execution roadmap

| # | Step (batch / gate) |Sequence| Parallel-safe? | Requirement |
| --- | --- | --- | --- |
| 1 | **G0 — scope freeze + baseline**; confirm PR #3 head `695c341`, record dirty baseline, freeze production deploy/invites, decide that no untracked work enters PR #3 | First task | — | Human approval; no code change. **This is the first safe task.** |
| 2 | **Canonical production origin decision** (part of Batch B/CR-03) | Sequential before CR-02/CR-07 links | No | Owner decision: current `vercel.app` URL vs approved custom domain |
| 3 | **Batch A — Supabase Auth policy** (CR-01, CR-06, CR-16; G1) | After 1 | **Yes**, in parallel with step 4 once origin is decided for CR-02 | Supabase owner approval |
| 4 | **Batch B — Vercel settings/env + Auth URLs** (CR-03, CR-04, CR-02; G2) | After 2 | **Yes**, with step 3 (CR-02 portion only after step 2) | Authenticated Vercel access; no secret values printed |
| 5 | **Batch G — Cloudflare disposition + GitHub governance** (CR-08, CR-14; G6) | After 1 | **Yes**, in parallel with 3/4 | Cloudflare dashboard + GitHub admin; independent of app/DB |
| 6 | **Batch C — SMTP/domain/templates** (CR-05, CR-07; G3) | Sequential after 2 + 4 (links/origin) | No | Domain/email admin; named test recipient; no real member emails |
| 7 | **PR #3 merge decision point** | After 1 + 5, and after 3/4/6 if `main` auto-deploys | — | G7; PR stays DRAFT until governance + P0 state is recorded |
| 8 | **Production deployment of the approved PR-#3-ready build** | Sequential after 6 + 7 | No | G7 sign-off; no out-of-scope commits in deployment |
| 9 | **Batch F — one-time Super Admin bootstrap** (CR-12a/b/c; G5) | Sequential after 8 | No | Two-person verification; token removed and redeployed |
| 10 | **Batch D — DB drift migration PR-1** (CR-09, CR-10, CR-17) | Any time after PR #3 merge; **before final sign-off** | **Yes**, with 3–6 (separate PR/hosted apply) | G4; never applied during PR #3 merge window |
| 11 | **Batch E — SSL/network hardening** (CR-11; G4) | After CR-04 connectivity inventory | **Yes** with C/D if disjoint systems | Security owner; signed risk acceptance if CIDRs stay broad |
| 12 | **Batch H — full integration/security verification** (CR-15; G7) | After 3–6, 8, 9 and D/E decisions | No | Final evidence bundle; no HTTP-200-only claims |
| 13 | **Production launch / member invitations open** | Sequential after 12 | No | G7 explicit sign-off; rollback contacts ready |

### Answers to the specific ordering questions

1. **First safe implementation task:** none until approval. The first safe task is the **read-only G0 scope/freeze confirmation** (step 1). No code, SQL, or hosted change is authorized by this roadmap.
2. **Parallel tasks:** Batch A (Auth policy) ∥ Batch B (Vercel/origin, with CR-02 awaiting the origin decision) ∥ Batch G (Cloudflare/GitHub) ∥ Batch D (DB migration PR preparation) ∥ Batch E (after connectivity inventory).
3. **Sequential tasks:** origin decision → Auth redirect URLs & email templates → SMTP test → PR #3 merge decision → production deploy → Super Admin bootstrap → Batch H verification → launch.
4. **Tasks requiring your approval before execution:** every G0–G7 gate; specifically all hosted Auth/Vercel/SMTP/DNS/DB/SSL changes, any Cloudflare or GitHub integration/ruleset change, any migration, any controlled test email/invitation, the bootstrap POST, and the final launch.
5. **Earliest PR #3 can be marked ready for review:** after step 1 (scope verified) **and** step 5 (Cloudflare disposition + governance decision recorded). If merging is confirmed not to auto-deploy, this can occur before hosted P0 remediation; if `main` auto-deploys, only after steps 3/4/6 are verified. Even then it stays DRAFT until G7.
6. **Earliest production deployment is safe:** after steps 1–6 and 7 (G7 sign-off), with scope-clean build and no out-of-scope commits. Not before CR-01–CR-07 and CR-04 are closed and Batch H evidence exists.
7. **First Super Admin bootstrap:** step 9 — only after Auth policy, redirects, Vercel env/origin, SMTP/templates are verified, the approved build is deployed, the admin identity is verified out of band, and the token lifecycle is approved with two-person verification. Never from browser JavaScript; never twice.

---

## 6. Dependencies and approval gates

| Gate | Timing | Approver(s) | Evidence required | Must not proceed if |
| --- | --- | --- | --- | --- |
| **G0 Scope & freeze** | Before any remediation/merge | Release owner + repository maintainer | PR #3 head `695c341`; dirty baseline recorded; deploy/invite freeze acknowledged; exclusion list confirmed | Any dirty work is about to enter PR #3, or head differs unexpectedly |
| **G1 Auth policy** | Before Supabase Auth edits | Supabase owner + security/release owner | Current/desired non-secret settings; invite-only and password rationale; rollback values | `disable_signup` target not approved, or unintended MFA/SMS/rate changes bundled |
| **G2 Origin/Vercel** | Before Vercel/env/redirect edits or redeploy | Vercel owner + release owner + security reviewer | Canonical origin decision; env names/scopes (no values); settings baseline; deployment window; rollback deployment | Vercel access unavailable, origin undecided, or deployment would include out-of-scope commits |
| **G3 Email/SMTP** | Before DNS/SMTP/template/test email | Domain/email admin + Supabase owner + release owner | Approved domain/provider; DNS plan; template review; named recipient; rollback plan | No approved domain/recipient, secrets would be exposed, or recovery template would enter PR #3 silently |
| **G4 DB hardening** | Before any future migration or SSL/network change | Migration/backend reviewer + Supabase operator + security owner | Advisor/ACL/default-privilege baseline; keep/remove decision; migration/connectivity plan | PR #3 head would change, untracked content migrations would be applied, or rollback unverified |
| **G5 Bootstrap** | Before token deploy, route POST, or admin creation | Release owner + Supabase admin + second verifier | All P0 checks passed; verified admin UUID/email; empty-state counts; token lifecycle; corrective procedure | Any P0 blocker open, identity unverified, token exposure, or multiple bootstrap scripts |
| **G6 Governance** | Before Cloudflare/GitHub changes and before merge | GitHub admin + Cloudflare admin + release owner | Build-log/root-cause record; integration/ruleset approval; baseline config | Root cause unknown but integration change proposed anyway, or checks would block release without policy |
| **G7 Final release** | Before merge to auto-deploy `main`, production deploy, controlled production test, or launch | Release owner + security reviewer + repository maintainer | Complete §7 evidence; controlled flow results; no open Critical/High; rollback contacts; signed risk acceptances | Any Critical/High open, verification gap, secret exposure, or PR #3 scope contaminated |

**Dependency chain:** `G0 → origin decision → {A ∥ B ∥ G ∥ D ∥ E} → C → G7 → deploy → F(G5) → H → launch`.

---

## 7. Final release acceptance checklist

Status values: **VERIFIED** = read-only evidence exists in the source audits/current checks; **PARTIAL** = some evidence, gap remains; **NOT VERIFIED** = no evidence, must not be claimed.

### Repository and PR scope
- [ ] **VERIFIED** — PR #3 head is `695c341…`, OPEN DRAFT, base `main`, no reviews, 153 files, 8 commits.
- [ ] **VERIFIED** — `workspace` and `database` checks PASS at head.
- [ ] **PARTIAL** — PR #3 contains no untracked content/email/recovery/admin/agent/wireframe work (verified at head; must be re-verified immediately before merge).
- [ ] **NOT VERIFIED** — Dirty worktree preserved with unchanged fingerprints at final sign-off; no reset/stash/clean/discard.
- [ ] **VERIFIED** — Member Portal not started; public landing page not redesigned by this task.

### Invite-only signup and Auth URLs
- [ ] **NOT VERIFIED** — Hosted `disable_signup:true` / `auth.enable_signup=false`; invite-only is the only account-creation path (currently the opposite per Qoder R-01).
- [ ] **NOT VERIFIED** — Email confirmations enabled, auto-confirm disabled, anonymous sign-in and manual linking disabled at launch time.
- [ ] **NOT VERIFIED** — Hosted `site_url` is the canonical production HTTPS origin; `additional_redirect_urls` contains only exact callback(s), no localhost (currently localhost/empty per R-02).
- [ ] **NOT VERIFIED** — Invitation, magic-link/reissue, and password-recovery links complete against production with a controlled account/recipient.

### Password policy
- [ ] **NOT VERIFIED** — Hosted Auth minimum password length 12 and approved requirements enforced server-side (currently 6/null per R-04); negative test with approved test account.

### SMTP and email templates
- [ ] **NOT VERIFIED** — Custom SMTP enabled with approved verified domain/provider, SPF/DKIM/DMARC, sender/admin/reply-to; controlled delivery evidenced in provider logs and approved inbox (currently disabled per R-03).
- [ ] **NOT VERIFIED** — Invite, magic-link, recovery template subjects **and bodies** reviewed/applied in hosted Auth; `{{ .ConfirmationURL }}` preserved; links target production origin (subjects currently defaults per R-05).
- [ ] **VERIFIED** — PR #3 HEAD has no application-level Resend code path; `apps/web/lib/email/**` is untracked/out of scope.

### Vercel environment and canonical metadata
- [ ] **NOT VERIFIED** — Authenticated Vercel settings confirmed (GitHub connection, Production Branch `main`, Root `apps/web`, Next.js, Node `24.x`, install/build, preview config).
- [ ] **NOT VERIFIED** — Required env names present in correct scopes; server-only secrets scoped server-side; no values printed or present in client bundle/logs.
- [ ] **NOT VERIFIED** — `NEXT_PUBLIC_SITE_URL` equals canonical production HTTPS origin. **PARTIAL negative evidence:** live sitemap is 110 bytes, no canonical/`og:url`, no `Sitemap:` line.
- [ ] **VERIFIED (reachability only)** — HTTPS 200, HTTP→HTTPS 308, Vercel headers, public routes/assets 200. **NOT VERIFIED** — functional smoke with metadata fixed.

### Invitation / approval / rejection / revocation / recovery flows
- [ ] **NOT VERIFIED** — Invite creation, reissue/cooldown, acceptance, approval, rejection, revocation, and transfer/authorization paths verified end-to-end in a controlled environment.
- [ ] **NOT VERIFIED** — Password recovery and reset complete with production origin, SMTP, and recovery template; cookies/session behavior safe.
- [ ] **PARTIAL** — Repository contains pgTAP suites and CI `database` check passes at head; suite execution results for these specific flows were not produced by this task.

### Super Admin / Club Admin authorization
- [ ] **NOT VERIFIED** — Exactly one verified Super Admin bootstrap row/audit event; admin reaches `/admin/members`; Club Admin grant/revoke paths verified with controlled accounts.
- [ ] **VERIFIED** — Hosted production currently has 0 users and 0 bootstrap rows; no stale administrators or fixtures.

### RLS and database function privileges
- [ ] **VERIFIED (read-only)** — 7/7 migrations aligned; 16/16 function bodies match; 5 tables RLS-enabled; ACLs constrain `token_hash` and `display_name`; `platform_bootstrap` has no anon/authenticated grants; no `anon` table access.
- [ ] **NOT VERIFIED at execution time** — Re-run advisors/lint/ACL checks after all hosted changes; `rls_auto_enable`/`ensure_rls` disposition recorded; 9 by-design SECURITY DEFINER notices accepted with written rationale; lint cast decision documented.
- [ ] **NOT VERIFIED** — DB SSL enforcement and network CIDR posture match an approved decision (currently restricted=no, SSL=off per Qoder §3/§8).

### Protected route behavior
- [ ] **PARTIAL negative evidence** — `/member` and `/admin/members` return 200 prerendered shells; content safety not yet inspected.
- [ ] **NOT VERIFIED** — Unauthenticated requests expose no protected data and redirect/deny per design; pending/active/member/admin/super_admin states behave correctly on Preview and production; cache headers do not leak per-user content.

### Mobile application compatibility
- [ ] **VERIFIED** — CI `workspace` job runs `expo export --platform all` and passes at head.
- [ ] **NOT VERIFIED** — Mobile behavior against the production backend on a physical device; mobile source changes in the dirty worktree remain out of PR #3.

### GitHub required checks and branch protection
- [ ] **VERIFIED negative evidence** — `main` has no branch protection (404) and no rulesets.
- [ ] **NOT VERIFIED** — Ruleset/branch protection requires review and intended checks; Cloudflare check disposition recorded and gating intentional.
- [ ] **PARTIAL** — PR #3 check list known (2 pass, 1 fail); required-check enforcement absent.

### Production deployment and smoke tests
- [ ] **NOT VERIFIED** — Approved build deployed from a scope-clean commit; deployment/commit mapping recorded.
- [ ] **NOT VERIFIED** — After redeploy: canonical URL, non-empty sitemap, `robots.txt` sitemap line, security headers, public/detail routes, static assets, no runtime error markers, no leaked secrets.
- [ ] **NOT VERIFIED** — Rollback deployment ID and contacts recorded before launch.

### Hard stops (any one blocks launch)
- Public sign-up enabled; localhost Auth URL; missing redirect allowlist; weak password minimum; disabled SMTP; missing/unverified production origin; unremoved bootstrap token.
- Any secret exposed in repo, logs, client bundle, chat, or report.
- Any untracked content/email/recovery migration included or applied without separate review.
- Any "ready" claim based only on HTTP 200 or unverified configuration names.

---

## 8. Outstanding unknowns and risks

| Unknown / risk | Impact | Owner / resolution |
| --- | --- | --- |
| Authenticated Vercel settings, env presence/scope, deployment history, preview config | Cannot sign off CR-03/CR-04; metadata defect may persist | Vercel project owner; G2 |
| Whether merging PR #3 auto-deploys production | Determines whether hosted P0 gates are merge blockers | Release owner + Vercel owner; G2 |
| Cloudflare build `7ac0b2a1-…` root cause and current integration state | Failing check, governance ambiguity; do not guess cause | Cloudflare admin + GitHub admin; G6 |
| Hosted Auth template **bodies** and current SMTP state (last verified disabled earlier) | Cannot confirm branded/reliable email | Supabase owner; G1/G3 dashboard check |
| Canonical production origin (current `vercel.app` default vs custom domain) | Blocks redirects, `NEXT_PUBLIC_SITE_URL`, DNS/email decisions | Release/domain owner; step 2 |
| Approved sending domain, provider, credentials, named test recipient | Blocks SMTP/templates and controlled email test | Domain/email admin; G3 |
| Browser/runtime behavior of protected shells, callback/session, invitation/recovery/admin flows | CR-15 verification gap; HTTP 200 is insufficient | QA/security owner; G7 |
| pgTAP/unit test execution for release candidate (CI pass at head known; suite results not produced here) | Cannot claim functional correctness from read-only audit | QA/release owner; Batch H |
| Dirty-worktree extraction mechanics (23 files overlap PR #3) | Risk of contaminating PR #3 or losing work | Repository maintainer; G0/PR-4 |
| Mobile physical-device verification | Mobile compatibility unconfirmed beyond Expo export | Mobile QA; §7 |
| Hosted `rls_auto_enable`/`ensure_rls` keep-vs-remove decision and default-privilege hardening | Unmanaged drift; future objects may be over-exposed | Migration reviewer + security owner; G4 |
| DB SSL/network posture (all IPs, SSL off) | Security hardening deferred or needs signed acceptance | Security owner; G4 |

---

## 9. Explicit next task recommendation

**Recommended next task (approval-gated, read-only/operational — no implementation):** obtain your sign-off for **G0 (scope freeze + PR #3 head verification)** and **step 2 (canonical production origin decision)**, and arrange authenticated access for the **Vercel project**, **Cloudflare dashboard**, and **Supabase Auth/SMTP dashboard**. Then, in this order and only with separate approvals: record the Cloudflare build root cause (CR-08/G6), run Batch A (Auth policy, CR-01/CR-06/G1) and Batch B (Vercel/origin, CR-03/CR-04/CR-02/G2) in parallel, then Batch C (SMTP/templates, G3).

**Do not** merge PR #3, deploy, bootstrap an admin, send any email/invitation, apply SQL, change hosted settings, or start PR-1/PR-2 extraction until the relevant gate above is explicitly approved. PR #3 remains OPEN DRAFT as the foundation; all remediation is either operational configuration or a separate reviewed PR.

---

## 10. Non-modification verification

Baseline recorded at the start of this task (fresh, not historical): branch `feat/phase-2-public-website`; HEAD `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075`; `git status --short` 115 lines; 45 tracked changes (44M/1D); 729 untracked paths; porcelain SHA-256 `35f9900a20d503ca400bcf8d921b8026ded377bb68405aaaf85ba2ec6386881c`; tracked diff-stat `41e87687de2c296263d71b74266732357442ac146e23f343e5b5ea5ee1758d7e`; staged diff-stat `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`. Six worktrees registered; PR #3 OPEN DRAFT with the three known checks; no branch protection/rulesets; 0 GitHub deployments.

### Final verification (recorded after creating this report)

| Item | Baseline | Final | Result |
| --- | --- | --- | --- |
| Branch / HEAD | `feat/phase-2-public-website` / `695c3410917a6ff72b6da417387c1643d0a12c3243c19bdad12897e70637b075` | identical | **Unchanged** |
| `git status --short` lines | 115 | 117 (at 17:04:26) | +2 from **external** untracked worktree directories `isolated-pr3/` and `isolated-pr3-pristine/` (see note); this report adds no short-status line because it is inside an already-untracked directory |
| Tracked changes | 45 (44M / 1D) | 45 (44M / 1D) | **Unchanged** |
| Untracked paths | 729 | **732** (at 17:04:26) | +3: this report plus the two externally created worktree directories |
| Porcelain v1 SHA-256 | `35f9900a20d503ca400bcf8d921b8026ded377bb68405aaaf85ba2ec6386881c` | changed by external worktree entries only | Tracked/staged diff fingerprints are identical; the porcelain change is attributable to external untracked worktree directories |
| Tracked diff-stat SHA-256 | `41e87687de2c296263d71b74266732357442ac146e23f343e5b5ea5ee1758d7e` | identical | **Unchanged** |
| Staged diff-stat SHA-256 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | identical | **Unchanged** (clean index) |
| Registered worktrees | 6, same HEADs/branches | 8 (at 17:04:26) | Original 6 **unchanged**; 2 more (`isolated-pr3/`, `isolated-pr3-pristine/`, detached/clean) were created by another process during this task — not created, modified, or reused by this audit |
| PR #3 | OPEN, DRAFT, head `695c341…`, base `main`, `UNSTABLE` | identical | **Unchanged** |
| Branch protection / rulesets / deployments | `404` / `[]` / `0` | `404` / `0` / `0` | **Unchanged** |
| Hosted Supabase / Vercel / Cloudflare / DNS / email settings | not touched | not touched | **Unchanged** |
| Commits / pushes / merges / PR updates / deploys | none | none | **None performed** |
| Users / invitations / emails / bootstrap / SQL writes | none | none | **None performed** |
| Secret values | not read or printed | not read or printed | **None exposed** |

**Only file created by this task:** `docs/project-control/final-github-pr-and-release-roadmap.md`. No repository file was edited, overwritten, renamed, formatted, or deleted. The three source reports were read only. All dirty work — including `.agents/`, `.codebuddy/`, `.qoder/`, `ui-wireframe/`, content/email work and untracked migrations — was preserved untouched.

**Externally observed change (not performed by this task):** during this read-only audit, another process created isolated worktrees under the main worktree — `isolated-pr3/` at 17:03:27 and `isolated-pr3-pristine/` shortly afterward — accounting for the short-status/untracked/porcelain changes above. External agents were still active at the final check (17:04:26), so those counts may continue to change independently of this task. These directories were neither created nor used by this audit and were left untouched; the original 6 worktrees, PR #3, tracked/staged diffs, hosted settings, and deployments remain unchanged. No implementation was started; execution awaits your approval.
