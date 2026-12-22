# Integration and Dependency Register

**Evidence snapshot:** 19 December 2026, 03:06 NPT

| Integration | Direction / purpose | Config location (names only) | Verified status | Limitations / next step |
|---|---|---|---|---|
| Next.js web (`apps/web`) | Public site, member area, admin dashboard, server actions | `apps/web/.env.local` (ignored), `.env.example` | Running `http://localhost:3000`; routes return 200; build passes | No deployment performed. |
| Expo mobile (`apps/mobile`) | Member app using Expo Router | `apps/mobile/.env.local` (ignored), `.env.example`, `app.json` | Expo dev server `http://localhost:8081`; Expo web login/tabs verified; export all platforms passed earlier | Physical iPhone/Android untested; LAN URL uses Mac IP; native SecureStore not exercised. |
| Supabase Auth | Shared identity for web and mobile; invite, magic link, recovery | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`; server service role key | Local Auth token/login works; role redirects verified; email delivery gated | Hosted Auth redirect/SMTP/template config not re-verified; no real emails sent. |
| PostgreSQL + RLS | Single source of truth; policies for content and membership | `supabase/migrations/` (9 files), `supabase/seed.sql`, `seed-local-demo.sh` | Local DB running; 10 public tables RLS enabled; content RLS smoke passed | Two new content migrations not applied to hosted project; no destructive reset run. |
| Supabase Storage | Media files in `club-media` bucket | Storage policies in `20261219000000_release1_content.sql` | Bucket public; upload 200, public GET 200, delete 200 tested via API; admin-only writes via policy | Bucket readable by URL; media upload form not submitted in browser; no delete UI. |
| `packages/shared` | Types, Zod schemas, design tokens, slugify | workspace package | Typecheck passed; imported by web and mobile | Keep free of React/React Native code. |
| `packages/database` | Generated Supabase types | regenerated from local schema | Types include content tables | Regenerate after every hosted/local migration; types are local-schema bound. |
| Supabase admin client | Server-side invitations/lookup; service-role secret | `SUPABASE_SERVICE_ROLE_KEY` server-only | Invitation actions import admin client; never exposed to client bundles | Ensure production env secret handling and rotation; do not log values. |
| Email — Supabase Auth templates | Identity invite/magic link/recovery | `supabase/templates/*.html`, hosted SMTP | Templates exist; invitation delivery guarded by `EMAIL_DELIVERY_ENABLED` | Requires hosted SMTP/domain approval before real sends. |
| Email — Resend adapter | Application notifications (membership decisions, invitation failure alerts) | `EMAIL_DELIVERY_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO_ADDRESS`, `EMAIL_ADMIN_NOTIFICATION_ADDRESSES` | Provider abstraction, 10s timeout, skipped logging verified by tests/logs; skipped in local member approval | Real delivery blocked/untested by boundary; production sender/domain not verified. |
| Email previews | Template browser with desktop/mobile/plain text | `EMAIL_PREVIEWS_ENABLED` in production | Rendered in local browser | Dev-only open mode; production route requires flag + admin. |
| Notifications (mobile) | In-app notices via announcements/events | none yet | Announcements/events appear in Expo web | Push notification registration/sender not implemented; out of current verified scope. |
| Figma | Design source of truth | `https://www.figma.com/design/9dnVNgPDRUo8njYZaaTm4Z/...` | **Not inspected by this layer or prior cycles — integration unavailable** | Implementation uses `packages/shared` tokens + `ui-wireframe/`; design deviations must be treated as unverified until Figma access works. |
| GitHub | Source repository / branches | local repo `feat/phase-2-public-website` | Local git inspected; HEAD `695c341`; no commit/push/PR | GitHub remote/PRs not inspected in this cycle; earlier layers did not push. |
| Linear | Task tracking | connected account previously found | **No task read/update verified in this cycle; earlier search attempt was inconclusive** | Do not assume Linear reflects local progress; sync tasks manually only with permission. |
| Sentry | Error monitoring | none in repo | **Not integrated / not inspected** | Add SDK and environment DSN in a later approved cycle; avoid member PII. |
| PostHog | Product analytics | none in repo | **Not integrated / not inspected** | Add privacy-safe events later; do not send member data or fabricated events. |
| Vercel | Hosting target | `docs/deployment/vercel-deployment.md` exists | **Not configured or inspected successfully; earlier call returned 403** | No deploy. Hosted build needs env variables, Supabase migrations, domain/SMTP, and Vercel project settings. |
| Local Docker/Supabase CLI | Local backend runtime | `supabase/config.jsonc` | Local API 54321, DB 54322, Studio 54323, Mailpit 54324 running | Keep local only; stop cleanly at end of session. |

## Data-flow check

1. Admin writes content via Next server action → Supabase session/RLS → PostgreSQL tables.
2. Public web reads via anon client filtered by RLS `published + public`.
3. Active member reads all published rows permitted by RLS (including member-only) through anonymous/authenticated client in mobile.
4. Media metadata in `media_assets` and object in `club-media`; deletion must stay admin-only.
5. Membership decisions persist first, then optional application email runs without rolling back the decision.

No disconnected mock backend was found for Release 1 modules. Static Phase 1/2 content remains as public fallback by design.
