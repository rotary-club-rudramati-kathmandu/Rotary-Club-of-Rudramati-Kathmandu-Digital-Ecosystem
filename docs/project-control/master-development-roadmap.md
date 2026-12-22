# Master Development Roadmap — Release 1 and Beyond

**Prepared by:** Fourth-layer project control (oversight)
**Evidence snapshot:** 19 December 2026, 03:06 NPT (deadline: 20 December 2026, 08:00 NPT)
**Status:** Authoritative control roadmap for current work. Supersedes stale status notes in `README.md` and the draft roadmap in `rotary-monorepo-v1-docs/docs/04-development-roadmap/README.md` for implementation tracking. Architecture decisions remain in the original ADRs and `rotary-monorepo-v1-docs/docs/02-architecture/architecture-overview.md`.

## 1. Product vision

One connected digital ecosystem for Rotary Club of Rudramati Kathmandu:

- A public website for club information, projects, events, news and public announcements.
- An invite-only member application (Expo) using the same identity and data.
- An administration dashboard for membership, roles, content and media.
- One Supabase backend: Auth, PostgreSQL with RLS, Storage and a shared generated schema.

Core rule: enter information once and reuse it across authorized surfaces. Public and member-only data stays separated by database policies, not only UI.

## 2. Architecture (approved, preserved)

| Layer | Technology | Location |
|---|---|---|
| Monorepo | pnpm workspaces, Node 24.x | root |
| Website + admin | Next.js 16 App Router + TypeScript + Tailwind | `apps/web` |
| Mobile | React Native + Expo Router + TypeScript | `apps/mobile` |
| Shared validation/types/design tokens | TypeScript + Zod | `packages/shared` |
| Generated database types | Supabase codegen | `packages/database` |
| Backend | Supabase Auth, PostgreSQL, Storage, RLS | `supabase` + local stack |
| Hosting target | Vercel for web (not configured by this work) | docs only |
| Email | Supabase Auth for identity emails; Resend adapter for app emails | `apps/web/lib/email` |

No separate backend, auth provider or mobile identity system. No multi-club tenancy, payments, chat or advanced attendance in Release 1.

## 3. Module status summary

| Module | Status | Evidence / note |
|---|---|---|
| Public website (Phase 1/2) | Verified | All public routes present; DB-backed projects, news, events, announcements with static project-register fallback. |
| Auth and membership (Phase 3) | Verified locally | Invite-only auth, invite acceptance/approval, role changes, AAL/session handling, membership RLS and DB tests. |
| Admin dashboard | Implemented + partially verified | Overview, members, email previews, projects, news, events, announcements, media. Create/publish project and member approval verified; edit/delete/role-change UI not all browser-tested. |
| Shared content backend | Implemented + verified locally | Two new migrations applied only to local Supabase; RLS smoke tests for anon/pending/member/admin passed. |
| Mobile application | Implemented + verified on Expo web | Auth, home, profile, directory, club, leadership, projects, news, announcements, events, more/sign out. No physical-device test; no push notifications. |
| Email | Implemented, delivery blocked by config | Templates, previews, Resend adapter, opt-in guard, failure alerts. No real email sent or allowed while `EMAIL_DELIVERY_ENABLED` is unset. |
| Media | Implemented + API-verified | Public `club-media` bucket, admin-only write/delete; upload/read/delete tested by API, not browser form. |
| Notifications | Partial | In-app notices + announcement/event screens. No push token, no notification preferences. |
| Security | Implemented + verified for tested paths | RLS on all public tables; server-side admin checks; no service-role key in client. Full audit not performed. |
| Testing | Implemented for core logic | 51 web unit tests, 4 DB test files, mobile typecheck/lint/export, web build. Content RLS lacks automated DB tests. |
| Deployment readiness | Blocked / not configured | Hosted Supabase lacks new migrations; Vercel/Linear integrations unavailable earlier; no production email domain/SMTP approval. |
| Documentation | In progress | Governance docs added in `docs/project-control/`; earlier guides exist. README was stale and updated in this cycle. |

## 4. Release 1 scope and completion criteria

Release 1 is one club with public website, admin dashboard, member mobile app and shared content backend.

Completion criteria (all required for production readiness):

1. Auth, invite-only membership, roles and RLS verified for anon, pending, member, admin, super admin. — Locally verified; production config not verified.
2. Admin can create, edit, publish/unpublish and delete projects, news, events and announcements, with public/member visibility rules. — Create/publish verified; full edit/delete/unpublish UI verification remains.
3. Public website shows published public content only. — Verified.
4. Mobile app signs in with same Supabase identity and shows content/tabs with loading/error/empty states. — Expo web verified; physical iOS/Android pending.
5. Media upload through the admin form and reuse of its URL in content. — Storage/RLS path verified by API; form workflow pending.
6. Member management: invitations gated by delivery flag, approval/rejection/revocation, role changes, audit trail. — Approval verified; other UI actions inherited from Phase 3 with DB tests.
7. Migration applied to hosted Supabase with approval; production env/secrets, domain/SMTP, Vercel deployment, backups and rollback verified. — Not started/blocked by boundary.
8. Device demo instructions verified on physical iPhone and Android. — Not verified.

## 5. Release 2 (planned, not started)

- Push notifications (Expo push tokens, preferences, delivery log).
- Public/member content search, filtering and pagination.
- Admin activity audit for content publish/delete and role changes beyond existing membership audit.
- Media library deletion from UI and safe handling of member-only media.
- Contact form or other approved public input workflow.
- Production monitoring (Sentry), privacy-safe product analytics (PostHog) and backup verification.

## 6. Future roadmap (deferred, out of current scope)

- Event registration/attendance, financial management, payments, chat/messaging, multi-club SaaS, advanced analytics, full mobile admin. Do not build without an approved requirement and a security model.

## 7. Dependencies and order

`Supabase local schema/RLS` → `shared schemas/types` → `server actions + admin UI` → `public/mobile reads` → `role/RLS verification` → `hosted migration + env` → `device and production checks`.

## 8. Priority rule for remaining work

P0 security/data/auth first; then P1 broken core workflows; then P2 incomplete workflows and test gaps; P3 polish/docs. Never trade RLS or role enforcement for UI convenience. Never report a screen as complete without data, permission, error and test evidence.
