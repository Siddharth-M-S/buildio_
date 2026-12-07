# Games Convex backend

Poker Planner, Scribble, Secret Santa, and Billezy use one Convex deployment. Poker Planner stores game data in `poker_*` tables, Scribble in `scribble_*`, Secret Santa in `santa_*`, and Billezy in `bill_*`. Housie's number draw runs in the browser.

The shared room and guest APIs require `app: "poker" | "scribble" | "santa"`. Each frontend supplies its app through the shared providers. The backend resolves guest tokens, room codes, and memberships within that app's tables.

- Apps import the generated API from `@workspace/games-convex-backend/convex/_generated/api`.
- Use object-form functions with argument and return validators; return `v.null()` for null results.
- Generated files in `_generated/` are committed. To sync backend changes to the development deployment and watch for changes, run `pnpm --filter @workspace/games-convex-backend dev` from `buildio_pro/`. After setup, point each local app's `NEXT_PUBLIC_CONVEX_URL` at that deployment.
- Read the [shared Convex rules](../convex_rules.txt) before changing functions.

For backend releases, follow the [production Convex deployment steps](../../../AGENTS.md#deploying-convex-changes-manually). The [Netlify guide](../../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md) covers manual frontend publishes and lists the builds that also deploy Convex. The workspace Railway configs document the separate Railway build paths.

The daily stroke sweep also removes Scribble strokes older than 24 hours that have no `created_at` timestamp. It preserves recently updated strokes and strokes still referenced by a match.

After deploying, these one-time maintenance mutations can be run from the Convex dashboard with `{}`. Each schedules its own continuation when there are more rows to process.

- `cleanup:deleteOrphanedStoryPoints` removes Poker Planner votes whose parent story is missing.
- `cleanup:purgeLegacyScribbleGameState` empties the unused `scribble_game_state` table. Run it after confirming that the deployed release and its rollback target have no readers or writers for the table.

## Migrate shared room data

Schedule a maintenance window for Poker Planner, Scribble, and Secret Santa. The backend and the three frontends must move together because the room APIs now require an app and return IDs from its tables.

1. On the shared deployment, set `GAMES_ROOM_MIGRATION_IN_PROGRESS=1`. Deploy this backend, which pauses room APIs and game retention jobs. Export a snapshot of the frozen legacy room data before running the copy.
2. Run the internal dashboard mutation `roomMigration:migrateIdentifiedRooms` with `{}`. The job copies rooms with evidence for exactly one app. The copy preserves invite codes, guest tokens for profiles connected to migrated records, memberships, and app data. It keeps the source tables intact.
3. Run `roomMigration:inspect` with `{"paginationOpts":{"cursor":null,"numItems":50}}` and follow each returned cursor. Review rooms with zero or multiple entries in `evidence`. Choose the app from known invite links or room ownership records, then run `roomMigration:migrateRoom` with `{"legacyRoomId":"<id from inspect>","app":"santa"}`, substituting the confirmed app. For a room confirmed to have been used in multiple apps, run it once per confirmed app. A retained legacy token for a guest who participated in several migrated apps can identify that guest in each of those apps.
4. Check that all intended copies report `done: true`. If a scheduled copy fails, check its error and rerun `migrateRoom` for that room and app. Each batch saves progress in the same transaction as its inserts, so retries resume the copy. Compare legacy and destination counts and spot-check rooms with actual invites, votes, settings, and Santa assignments. Legacy Scribble matches show saved results as finished after the cutover. Guests with no records linked to a migrated room will need to register again.
5. Publish Poker Planner, Scribble, and Secret Santa with their frontend-only deploy commands. Remove `GAMES_ROOM_MIGRATION_IN_PROGRESS` and verify an existing invite and a new room in each app. Before reopening the apps, rollback can use the previous backend and frontends with the source tables. Once the new apps accept writes, reconcile those changes before rolling back.

Keep both the old tables and the deployment snapshot until migration verification and the rollback window are complete.
