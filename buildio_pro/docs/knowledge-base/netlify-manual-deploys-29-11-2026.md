---
model: gpt-6.2-sol
last-updated: 06-12-2026
user: varunteja
---

# Manual Netlify deploys

Keep hosted builds stopped for Git-linked sites. The Netlify CLI builds Next.js apps locally and uploads their output and server functions. Dead Signal uploads its static directory directly. [Netlify build settings](https://docs.netlify.com/build/configure-builds/stop-or-activate-builds/)

## Release an existing app

Run commands from `buildio_pro/` at the revision you want to publish. Install dependencies with `pnpm install --frozen-lockfile`. Use Node.js 22.13 or newer and Node.js 24 for E2E PMS and Meal Card Finder. Install the CLI with `pnpm add -g netlify-cli` and authenticate with `netlify login` if needed.

```sh
pnpm deploy:poker-planner --dry-run
pnpm deploy:poker-planner
```

Use the shortcut from the table below. `--dry-run` shows the production build plan for Next.js or the upload directory and site ID for Dead Signal. The deploy command uses the site ID in [the shared script](../../scripts/deploy-netlify.sh), the app's `netlify.toml`, and the production environment from that project. It publishes to the site's live URL. [Netlify CLI guide](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/#work-with-monorepos)

After publishing, open the production URL printed by Netlify and exercise the app's main flow. In Poker Planner, create a room and join it from a second tab.

| Shortcut                       | Netlify project            | Hosted builds |
| ------------------------------ | -------------------------- | ------------- |
| `pnpm deploy:web`              | `buildiopro`               | Stopped       |
| `pnpm deploy:portfolio`        | `varunteja007006`          | Stopped       |
| `pnpm deploy:poker-planner`    | `pkrplnr`                  | Stopped       |
| `pnpm deploy:housie-game`      | `housie-picker`            | Stopped       |
| `pnpm deploy:scribble`         | `buildio-scribble`         | Stopped       |
| `pnpm deploy:secret-santa`     | `secret-santa-0`           | Stopped       |
| `pnpm deploy:billezy`          | `billezy`                  | Stopped       |
| `pnpm deploy:meal-card-finder` | `buildio-meal-card-finder` | Stopped       |
| `pnpm deploy:e2e-pms`          | `buildio-e2e-pms`          | No Git link   |
| `pnpm deploy:jumpscare`        | `buildio-dead-signal`      | No Git link   |

To run a full build without uploading, set `NETLIFY_SITE_ID` to the app's project ID and run `netlify build --context production --filter <package-name>` for a Next.js app. To upload a draft, run `netlify deploy --context production --site <site-name-or-id> --filter <package-name>`. The draft uses production build variables, including the production Convex URL for the shared-backend apps.

## Release shared Convex changes

Add `--with-convex` to the shortcut for Poker Planner, Housie Game, Scribble, Secret Santa, or Billezy when the release needs shared backend changes. It deploys the code in `packages/games-convex-backend` to production `next-condor-138`, then publishes the selected frontend. Changes to that backend can affect all its clients.

```sh
pnpm deploy:poker-planner --with-convex
```

If needed, sign in with `pnpm --filter=@workspace/games-convex-backend exec convex login`. The shared [production config](../../scripts/games-convex-production.env) selects the target and contains no credentials. The production build commands in app TOMLs build only the frontend. Those files override saved dashboard build commands that still call `convex deploy` for Poker Planner, Secret Santa, and Billezy.

If Convex fails, the script stops before Netlify. If Convex succeeds and Netlify fails, fix the Netlify error and rerun the frontend-only shortcut. Review `git status` after a Convex release because the CLI can regenerate tracked API files. For a backend-only release, see [the Convex instructions](../../AGENTS.md#deploying-convex-changes-manually).

## Add a new Netlify app

1. Create the Netlify project under the team. For a Git-linked project, set the base directory to `buildio_pro`, select the app's package directory, and stop hosted builds. Copy the **Project ID** from Netlify's project configuration. [Netlify monorepo setup](https://docs.netlify.com/build/configure-builds/monorepos/)
2. For a Next.js app, add `apps/<app>/netlify.toml`. Use the package name from the app's `package.json` in the build command and the real app directory in `publish`.

   ```toml
   [build]
   base = "buildio_pro"
   command = "pnpm --filter=my-app build"
   publish = "apps/my-app/.next"

   [[plugins]]
   package = "@netlify/plugin-nextjs"
   ```

3. Set production environment variables in Netlify with the appropriate build or function scope. Keep credentials out of the repository. For a client that uses the shared Convex backend, set `NEXT_PUBLIC_CONVEX_URL` to `https://next-condor-138.convex.cloud` and keep the Netlify build command frontend-only. [Netlify environment variables](https://docs.netlify.com/build/configure-builds/environment-variables/)
4. Add the app and project ID to [the shared script](../../scripts/deploy-netlify.sh). Add `"deploy:my-app": "bash scripts/deploy-netlify.sh my-app"` to the root [package.json](../../package.json). Add the shortcut and project name to the table above. If the app needs the shared backend, add its name to the script's `--with-convex` list.
5. Run `pnpm deploy:my-app --dry-run` and verify the site, config file, and build steps. Run a local build or draft deploy to verify the output. Then run `pnpm deploy:my-app` and check the live URL.

For a plain HTML app, set `static_site=true` in its script entry and omit `command` and the Next.js plugin from its TOML. Set `publish` to `apps/<app>` and place `index.html` there. The script uploads that directory with `--no-build --dir`. Keep it limited to files intended for public access.
