# Test and Quality Register

Date: 21 December 2026

| Check | Result |
|---|---|
| `pnpm --filter web typecheck` | Passed |
| `pnpm --filter web test` | 91 passed |
| `pnpm --filter web build` (webpack) | Passed |
| `supabase test db` | 112 passed |
| Mobile `npm run typecheck` | Passed |
| Mobile `npm run lint` | Passed |
| Mobile Expo export | Passed (web, iOS and Android) |
| Browser E2E | Not run |
| PR CI database | Passed |
| PR CI workspace | Passed |
| Cloudflare Workers Builds | Failed externally |
