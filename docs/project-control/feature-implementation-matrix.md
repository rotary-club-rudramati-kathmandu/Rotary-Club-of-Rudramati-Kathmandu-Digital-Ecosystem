# Feature Implementation Matrix

**Evidence snapshot:** 19 December 2026, 03:06 NPT
**Status labels:** Verified (tested and observed) · Implemented (code exists, not fully verified) · Partial · Not started · Blocked
**Legend:** B = backend/Supabase; A = admin web; W = public web; M = mobile; T = tests/checks

## A. Core ecosystem features

| Feature | B | A | W | M | T | Status | Evidence / gaps |
|---|---|---|---|---|---|---|---|
| Invite-only authentication | Verified | Verified | Verified | Verified (web) | Implemented | Verified locally | Login, logout, pending/active routing verified in browser; Expo web sign-in/out verified. Physical device pending. |
| Sign-up/self-registration | Blocked by design | — | — | — | Verified | Verified | No public registration; invite only. |
| Password recovery / reset | Implemented | Verified (route builds) | Verified (route builds) | Not started | Partial | Implemented | `forgot-password`/`reset-password` exist; live email link flow not exercised. |
| Invitation acceptance | Verified | Verified | Implemented | Not started | Implemented | Partial | Acceptance route converted to direct dynamic rendering; live token flow not exercised in this phase. Supabase Auth emails gated by `EMAIL_DELIVERY_ENABLED`. |
| Membership approval / rejection / revoke | Verified | Implemented | — | — | DB tests exist | Approved flow verified; other actions inherited | Browser approval verified; demo account restored to pending. Reject/revoke/grant/revoke/transfer UI not re-tested this cycle. |
| Member directory | Verified (RPC) | — | — | Verified (web) | Partial | Verified locally | RPC `list_member_directory()` hides pending/rejected; RLS smoke + Expo web verified. |
| Member profile edit | Verified | Verified | Implemented | Verified (display) | Partial | Partial | Display name update action exists; mobile profile edit submit not tested this cycle. |
| Roles: member / admin / super_admin | Verified | Verified | — | — | DB + unit tests | Verified locally | `/admin` super-admin only; admin redirected to `/admin/members`; member `/admin` → `/access-denied`; pending `/admin` → `/pending-approval`. |

## B. Content modules

| Feature | B | A | W | M | T | Status | Evidence / gaps |
|---|---|---|---|---|---|---|---|
| Projects | Verified | Verified create/publish | Verified | Verified (web) | Partial | Verified create-to-display | Admin-created "Teacher training follow-up" appeared on `/projects`, detail page and mobile home/projects. Edit/unpublish/delete UI not tested. |
| News / articles | Verified | Implemented | Verified | Verified list | Partial | Partial | List/detail pages DB-backed with fallback; editor exists. Create in browser not verified. |
| Announcements (public + members-only) | Verified | Implemented | Verified public page | Verified (web) | Partial | Verified read visibility | `/announcements` returned public pinned notice; members-only notice absent publicly. Mobile directory/announcements screen verified. Admin create UI not verified. |
| Events / meetings | Verified | Implemented | Verified | Verified (web) | Partial | Partial | List/detail pages DB-backed; mobile events list verified with seeded event. Admin create UI not re-tested. |
| Media upload | Verified | Implemented | Public bucket read | — | API smoke | Partial | REST storage upload 200, media row 201, public GET 200, delete 204/200. Admin form not submitted in browser. |
| Public website static pages | — | — | Verified earlier | — | Build checks | Verified | Home, about, leadership, areas of focus, membership, contact preserved. |
| Public website fallback | Verified | — | Verified | — | Unit/site tests | Verified | Public projects/news/events fall back to static register when DB has no rows. |

## C. Mobile and notifications

| Feature | Implementation | Device verification | Status | Gap |
|---|---|---|---|---|
| Login / logout / session persistence | Implemented | Expo web verified | Verified web | Physical device pending; SecureStore on native not yet exercised. |
| Home dashboard | Implemented, live Supabase data | Expo web verified | Verified web | Native layout/pull-to-refresh not device-tested. |
| Projects / news / events | Lists + detail screens | Lists verified on Expo web | Partial | Detail screens not all exercised; native pending. |
| Announcements | Implemented | Expo web verified | Verified web | Members-only filtering depends on RLS; no push notification. |
| Directory / club / leadership / more | Implemented | Directory, more verified; club/leadership not exercised | Partial | Native pending. |
| Push notifications | Not started | — | Not started | No Expo push token registration or server sender. In-app notices/events only. |
| Offline / loading / error / empty states | Implemented | Some loading/empty seen | Partial | No full offline test or disconnected-network UX check. |

## D. Administration and governance

| Feature | Status | Note |
|---|---|---|
| Super Admin overview | Verified | Live counts: 38 members, 33 active, 1 pending, 2 pending invitations, 4 projects, 1 upcoming event, 1 news, 1 public announcement. |
| Club Admin members workspace | Verified | Redirect target for `/admin`; member approval tested. |
| Role-aware navigation | Verified | Planned items shown disabled, not broken links. |
| Email previews | Verified (dev route) | Browser rendered after Suspense fix; production requires flag + active admin. |
| Settings and dedicated roles/permissions screens | Not started (planned) | Existing role controls on Members page; settings via env. |
| System health indicators | Not started | Dashboard shows invitation delivery failure count only. |
| Content audit trail | Not started | Audit table covers membership actions; content changes not audited. |

## E. Automated verification matrix

| Check | Latest evidence |
|---|---|
| Web unit tests | 51 pass, 0 fail (`node --test tests/*.test.mjs`) |
| Web typecheck / lint / build | Passed at Checkpoint 10 (19 Dec 2026) |
| Mobile typecheck / lint / expo export | Passed earlier (Checkpoint 6); no mobile code changed after except none |
| Shared typecheck | Passed earlier |
| DB regression tests | 4 SQL test files exist (`supabase test db` not rerun by this oversight layer) |
| Local Supabase RLS smoke | Passed for anon, pending, member, admin (Checkpoint 5) |
| Browser E2E | Manual browser flows passed for auth roles, project create, member approval, announcements, mobile web tabs |
| Physical device | Not run |

**Do not treat this matrix as proof of production readiness.** Hosted migrations, production email/SMTP, device runs, and deployment checks are separate open items.
