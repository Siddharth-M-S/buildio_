---
model: gpt-6.2-sol
last-updated: 29-11-2026
user: varunteja
---

# Manual Netlify deploys

Netlify hosted builds are stopped on all eight Git-linked projects to conserve the team's build minutes. `buildio-e2e-pms` already uses manual deploys and has no Git repository linked. Git pushes, branch deploys, deploy previews, and build hooks no longer start a hosted build. The dashboard's **Trigger deploy** button is unavailable while builds are stopped. [Netlify build settings](https://docs.netlify.com/build/configure-builds/stop-or-activate-builds/)

## Publish from the workspace

1. Work from `buildio_pro/` with the source revision you intend to publish. Run `pnpm install --frozen-lockfile` if dependencies need to be installed and `netlify login` if the CLI needs authentication.
2. Find the project's Netlify name and pnpm package below. Check the build command and publish directory under **Project configuration → Developer settings → Continuous deployment → Build settings** and in any local `netlify.toml` that overrides them. Use the project's ID with `netlify build --dry` to confirm which config the CLI loads without running a build.

   ```sh
   NETLIFY_SITE_ID=your-project-id netlify build --dry --context production --filter scribble
   ```

3. Run the CLI with the project and package selected explicitly. This example publishes Scribble to production after building it locally. [Netlify CLI guide](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/#work-with-monorepos)

   ```sh
   netlify deploy --prod --context production --site buildio-scribble --filter scribble
   ```

4. Open the production URL printed by the CLI and check the deployed app. To upload a draft for review, omit `--prod` and use `--context deploy-preview` if that context is configured for the app.

## Projects

| Netlify project            | pnpm package       | Hosted builds |
| -------------------------- | ------------------ | ------------- |
| `buildiopro`               | `web`              | Stopped       |
| `varunteja007006`          | `portfolio`        | Stopped       |
| `billezy`                  | `billezy`          | Stopped       |
| `pkrplnr`                  | `poker-planner`    | Stopped       |
| `housie-picker`            | `housie-game`      | Stopped       |
| `buildio-scribble`         | `scribble`         | Stopped       |
| `secret-santa-0`           | `secret-santa`     | Stopped       |
| `buildio-meal-card-finder` | `meal-card-finder` | Stopped       |
| `buildio-e2e-pms`          | `e2e-pms`          | No Git link   |

## Shared Convex backend

The saved Netlify build commands for `billezy`, `pkrplnr`, and `secret-santa-0` include `npx convex deploy`. The CLI can execute those commands during a local build, including a draft deploy. For a frontend-only release, use a frontend-only build command in the effective Netlify configuration, such as `pnpm build:billezy`, `pnpm build:poker-planner`, or `pnpm build:secret-santa`. If the release changes the backend, follow the [production Convex deployment steps](../../AGENTS.md#deploying-convex-changes-manually) before publishing the frontend.
