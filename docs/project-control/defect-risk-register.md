# Defect and Risk Register

**Evidence snapshot:** 19 December 2026, 03:06 NPT
**Severity:** P0 critical · P1 high · P2 medium · P3 low
**Implementation status values:** Open · Fixed · Partially verified · Accepted risk · Blocked

## A. Defect register

| ID | Sev | Module | Description | Evidence / affected files | Root cause / fix | Status / test |
|---|---|---|---|---|---|---|
| DEF-001 | P2 | Mobile device demo | Physical iPhone/Android not tested; LAN Supabase URL may be blocked by firewall or Wi-Fi isolation | `apps/mobile/.env.local` uses `http://192.168.1.84:54321`; terminal curl to LAN IP timed out in sandbox while browser reached it | Allow Node/Docker ports 8081/54321 on Mac firewall or use hosted Supabase after migration | Open / Blocked; Expo web verified only |
| DEF-002 | P2 | Backend/hosting | Content migrations exist only in local Supabase; hosted project lacks new tables | `supabase/migrations/20261219000000_release1_content.sql`, `20261219001000_fix_content_read_policies.sql`; hosted untouched by boundary | Apply reviewed migrations to hosted project with approval, regenerate types, verify RLS | Open / Blocked by production boundary |
| DEF-003 | P2 | Admin media | Media upload form not submitted in browser; media delete UI missing | `apps/web/components/admin/content-forms.tsx`, `apps/web/app/admin/media/page.tsx`; storage + `media_assets` RLS passed via REST | Submit form in browser with a small image; add delete UI/action with confirmation | Open / Partially verified (API path only) |
| DEF-004 | P2 | Admin content | Edit, unpublish, delete and role-change workflows not re-tested end to end in browser | `apps/web/app/admin/{projects,news,events,announcements}/[id]/page.tsx`, `apps/web/app/actions/content.ts`, `membership.ts` | Run browser QA for each action and unauthorized attempts; add tests where practical | Open / Not verified this cycle |
| DEF-005 | P2 | Tests | Content module RLS has runtime smoke evidence but no committed automated DB test file | `supabase/tests/database/` has Phase 3 tests only; migrations define policies | Add pgTAP/SQL tests for anon/pending/member/admin reads/writes and members-only visibility | Open |
| DEF-006 | P2 | Auth | Invitation acceptance and password reset live-link flows not exercised after dynamic-rendering conversion | `accept-invitation/page.tsx`, `reset-password/page.tsx`, `forgot-password/page.tsx` | Use Mailpit/local captured emails to complete flows; keep delivery flag off for real addresses | Open / Build-checked only |
| DEF-007 | P2 | Notifications | Push notifications absent; only in-app announcements/events | `apps/mobile/src/app/announcements.tsx`, `(tabs)/events.tsx`; no push token/sender code | Scope decision: add Expo push foundation in Release 2 if approved | Open / Not started (scope gap) |
| DEF-008 | P2 | Email | Real email delivery unverified; invitation/membership notifications intentionally skip while flag is off | `apps/web/lib/email/send.ts`, `invitations.ts`; approval log showed `skipped` | Configure approved provider/domain and test with test inbox after approval | Open / Blocked by boundary |
| DEF-009 | P2 | Content admin | Publishing updates reset `published_at` to now and overwrite `created_by`/`author_id` with current user | `apps/web/app/actions/content.ts` payload construction | Preserve original creator and first published timestamp on update; set timestamp only on draft→published | Open |
| DEF-010 | P2 | Security | `club-media` bucket is public-read, so member-only images are not file-level access controlled | Migration `20261219000000`, bucket `public=true` | Keep member-only sensitive files out of public bucket or add private bucket/signed URLs if required | Open / Accepted for Release 1 with warning |
| DEF-011 | P2 | DB/RLS | Earlier review item M2 remains unconfirmed; its exact scope was not preserved in project logs | `docs/overnight-final-report.md` notes M2 open if applicable | Re-run focused security review of membership functions/policies to confirm or close | Open / Unknown |
| DEF-012 | P2 | Admin lists | Members/invitations lists cap at 100 rows; no search/filter/pagination | `apps/web/app/admin/members/page.tsx` `.range(0, 99)`; content lists unbounded | Add pagination/search when data grows; 38 local members now | Open / Low impact today |
| DEF-013 | P3 | Admin overview | Content changes are not recorded in an audit trail; only membership actions are audited | `membership_audit_events`; content actions call `revalidatePath` only | Add content audit table/log if required by governance | Open / Not started |
| DEF-014 | P3 | Admin overview | No system health card beyond invitation delivery failure count | `apps/web/app/admin/page.tsx` | Add safe read-only configuration/reachability indicators later | Open / Not started |
| DEF-015 | P3 | Documentation | `README.md` still described mobile as a starter and omitted new content modules | root `README.md` | Updated status section in this oversight cycle | Fixed (documentation) |
| DEF-016 | P3 | Design governance | Figma designs not inspectable; implementation follows tokens + wireframe export | Figma integration unavailable in prior logs; `ui-wireframe/` | Obtain Figma access and perform visual diff/accessibility review | Open / Blocked |
| DEF-017 | P3 | Tooling | Sentry/PostHog not integrated; Vercel/Linear status not confirmed | No SDK/config in repo; earlier integration calls failed/inconclusive | Configure in an approved ops cycle; keep PII out of analytics | Open / Not verified |
| DEF-018 | P3 | Mobile UX | Tab bar uses text symbols instead of an icon set; phone layout/typography not checked on device | `apps/mobile/src/app/(tabs)/_layout.tsx` | Use approved icons/fonts if design requires; verify on devices | Open |

## B. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Local demo works but hosted backend is stale → mobile/web failures after deploy | High if deployed without migrations | High | Apply both content migrations to hosted Supabase with approval; re-run RLS smoke; update env. Never deploy before migration. |
| Demo phone cannot reach local Supabase | Medium | High for demo | Allow firewall ports or pre-apply migrations to hosted and switch mobile `.env.local` on demo day. Test on real phones early. |
| Real email sent accidentally during demo | Low (guarded) | High | Keep `EMAIL_DELIVERY_ENABLED` unset/false; demo uses seeded accounts, no invitations. Reviewer should verify env before demo. |
| Service-role key exposure or leaked `.env.local` | Low | Critical | `.env.local` is gitignored; never paste values into docs/chat; rotate before production if exposed. |
| Public media bucket exposes member-only images | Medium | Medium | Do not upload member-only/sensitive images; plan private bucket + signed URLs if needed. |
| Uncommitted work lost on machine/session failure | Medium | High | 93 changed/untracked entries local only; human should review and commit locally. No agent is authorized to commit. |
| Free-tier Supabase lacks backups/uptime guarantee | Medium | High | Plan independent backup/restore verification before production. |
| Unattended execution stops before deadline | High | Medium | Work is checkpointed in logs and docs; next human/agent can resume from Checkpoints 9–10 and this control folder. |
| Figma mismatch or brand/photo permission issues | Medium | Medium | Resolve Figma/brand/photo licences before public launch; keep placeholder warnings until verified. |
| Un-reviewed content actions (edit/delete) fail in UI | Medium | Medium | Browser QA and focused server-action tests before considering admin complete. |
