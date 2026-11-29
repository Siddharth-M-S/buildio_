# Buildio.pro

Monorepo for buildio.pro, with Next.js 16 apps, an Expo app, and shared packages.

## Structure

```text
apps/
  web                  Landing page (buildio.pro)
  portfolio            Personal portfolio site
  book                 Notes organized by topic and folder (Convex, BlockNote)
  expense-tracker      Expense and income tracking (tRPC, Better Auth, Drizzle/Postgres)
  cortex-ai            AI chat, document ingestion, and agent builder (AI SDK, Drizzle/Postgres)
  billezy              Shared expenses and repayments (Convex)
  poker-planner        Realtime poker planning (Convex)
  housie-game          Realtime housie/bingo (Convex)
  scribble             Realtime drawing game (Convex)
  secret-santa         Secret Santa draws and wishlists (Convex)
  eggsy                Expo/React Native app with its own Convex backend
  e2e-pms              Sourcing demo with RFQ navigation (SQLite)
  meal-card-finder     Meal-card outlet search
packages/
  ui                   Shared shadcn/ui components and Tailwind v4 setup
  theme                Theme CSS files
  game-ui              Shared components and client hooks for realtime games
  games-convex-backend  Shared Convex backend for the games and Billezy
  book-convex-backend  Convex functions and Better Auth for Book
  eslint-config        Shared ESLint config
  typescript-config    Shared tsconfig files
```

## Commands

Run commands from `buildio_pro/` with Node.js 22.13+ and pnpm 11.4.0.

```bash
pnpm install          # install deps
pnpm dev:web          # run the landing page locally
pnpm build            # build all Next.js apps
pnpm build:web        # build only the landing page
pnpm start:web        # serve the production build
pnpm format           # format TypeScript and Markdown with Prettier
```

See `AGENTS.md` for conventions: adding shadcn components, theme wiring, env setup, and deploy notes.

### Local development ports

| App | Port | Command |
| --- | ---: | --- |
| Buildio landing page | 3015 | `pnpm dev:web` |
| Portfolio | 3016 | `pnpm dev:portfolio` |
| Book | 3017 | `pnpm dev:book` |
| Expense Tracker | 3018 | `pnpm dev:expense-tracker` |
| Cortex AI | 3019 | `pnpm dev:cortex-ai` |
| Billezy | 3020 | `pnpm dev:billezy` |
| Poker Planner | 3021 | `pnpm dev:poker-planner` |
| Housie | 3022 | `pnpm dev:housie-game` |
| Scribble | 3023 | `pnpm dev:scribble` |
| Secret Santa | 3024 | `pnpm dev:secret-santa` |
| Eggsy (Expo) | 3025 | `pnpm --filter eggsy start` |
| E2E PMS | 3026 | `pnpm dev:e2e-pms` |
| Meal Card Finder | 3027 | `pnpm --filter meal-card-finder exec next dev -p 3027` |

For local sign-in, match the app URL and OAuth callback origins to the ports
above. Book also needs its Convex
development deployment's `SITE_URL` to match the Book frontend origin.

## Netlify deployment

All nine Netlify projects deploy manually. See the [Netlify deployment guide](docs/knowledge-base/netlify-manual-deploys-29-11-2026.md) for project names, CLI commands, and the Convex build settings to check before deploying.

## Apps

### Shared Convex apps

Poker Planner, Housie, Scribble, Secret Santa, and Billezy use the same Convex backend. Set `NEXT_PUBLIC_CONVEX_URL` for the app to the intended deployment. When working on backend functions, use the [shared backend guide](packages/games-convex-backend/convex/README.md) for local development and deployment.

### Full-stack apps

Expense Tracker and Cortex AI each have an app-specific `.env.example` and Docker Compose file. Copy the example to the app's `.env` and configure the services for that app.

See the app setup guides for [Eggsy](apps/eggsy/README.md), [E2E PMS](apps/e2e-pms/README.md), and [Meal Card Finder](apps/meal-card-finder/README.md).

## Adding a shadcn/ui component

Components for the shared apps install into `packages/ui/src/components`:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

`cortex-ai` also uses the shared UI package. Add components with `-c apps/web`; do not target `apps/cortex-ai`.

## Packages

### `@workspace/ui`

Shared shadcn/ui components. Import them in apps as `@workspace/ui/components/<name>` — never with relative paths.

### `@workspace/theme`

Tailwind v4 theme CSS. Apps wire it up in their `app/globals.css` via a theme `@import`.

### `@workspace/games-convex-backend`

Shared Convex backend for the games apps. Import generated APIs as `@workspace/games-convex-backend/convex/_generated/api`.
