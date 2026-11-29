# E2E PMS

Sourcing demo with 800 seeded requests for quotes, plus supplier and contract registers.

From `buildio_pro/`, use Node.js 22.13 or newer. Install workspace dependencies
with `pnpm install`, then run `pnpm dev:e2e-pms`. Open
[http://localhost:3026](http://localhost:3026) and sign in with the demo
credentials shown on the page.

## Database and sign-in

The app seeds SQLite at startup. Local development uses
`apps/e2e-pms/.data/pms.sqlite` by default. Set `E2E_PMS_DATABASE_PATH` to use
another file or set it to `:memory:` for a fresh dataset per process.
`BETTER_AUTH_URL` defaults to `http://localhost:3026`. Set it to the app's origin
when serving from another URL.

The Netlify demo uses in-memory SQLite. Configure `BETTER_AUTH_URL` for the
deployed origin and set a shared `BETTER_AUTH_SECRET` in the runtime environment
so demo sign-in works across serverless instances. Follow the
[manual Netlify guide](../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md).

## Checks

Use Node.js 22.18 or newer for the checks that import TypeScript directly.

```sh
pnpm --filter e2e-pms lint
pnpm --filter e2e-pms typecheck
node --test apps/e2e-pms/lib/*.check.mjs apps/e2e-pms/hooks/*.check.mjs
```

For the microphone check, follow the
[RFQ voice command plan](docs/plans/voice-command-navigation-28-11-2026.md).
