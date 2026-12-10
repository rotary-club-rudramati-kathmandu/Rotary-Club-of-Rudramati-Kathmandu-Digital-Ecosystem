# Rotary web app

The Next.js app will serve the public club website and protected administration dashboard. Routes live in `app/`; the current home page is still the Next.js starter.

Follow the [root setup](../../README.md#start-here), then run `pnpm dev:web` from the repo root and open [localhost:3000](http://localhost:3000).

```sh
pnpm --filter web typecheck  # generates Next.js route types before checking
pnpm --filter web build
```

The starter build fetches Geist fonts from Google Fonts. Production hosting is pending validation of the admin authentication and rendering requirements; see the [deployment plan](../../rotary-monorepo-v1-docs/docs/08-deployment-and-operations/README.md).

## Production metadata

Set `NEXT_PUBLIC_SITE_URL` to the canonical public HTTPS origin for production builds. Do not use a localhost or placeholder URL. When the variable is unset, the app omits absolute social-image metadata instead of resolving it to localhost. No production origin is configured in this repository yet.
