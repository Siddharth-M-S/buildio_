# Games Convex backend

Shared Convex functions for Poker Planner, Housie, Scribble, Secret Santa, and Billezy.

- Apps import the generated API from `@workspace/games-convex-backend/convex/_generated/api`.
- Use object-form functions with argument and return validators; return `v.null()` for null results.
- Generated files in `_generated/` are committed. To sync backend changes to the development deployment and watch for changes, run `pnpm --filter @workspace/games-convex-backend dev` from `buildio_pro/`. After setup, point each local app's `NEXT_PUBLIC_CONVEX_URL` at that deployment.
- Read the [shared Convex rules](../convex_rules.txt) before changing functions.

For backend releases, follow the [production Convex deployment steps](../../../AGENTS.md#deploying-convex-changes-manually). The [Netlify guide](../../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md) covers manual frontend publishes and lists the builds that also deploy Convex. The workspace Railway configs document the separate Railway build paths.

The daily legacy stroke sweep removes Scribble strokes older than 24 hours that have no `created_at` timestamp. It preserves recently updated strokes, strokes still referenced by a match, and strokes in rooms that may still use the legacy canvas.

After deploying, these one-time maintenance mutations can be run from the Convex dashboard with `{}`. Each schedules its own continuation when there are more rows to process.

- `cleanup:deleteOrphanedStoryPoints` removes Poker Planner votes whose parent story is missing.
- `cleanup:purgeLegacyScribbleGameState` empties the unused `scribble_game_state` table. Run it after confirming that the deployed release and its rollback target have no readers or writers for the table.
