---
model: gpt-6.2-sol
last-updated: 07-12-2026
user: varunteja
---

# Schedule the Secret Santa draw before Christmas

Give each room one optional automatic draw. The host picks a future date and time before Christmas in their local time zone. An example for this season is December 15, 2026 at 7:00 p.m., leaving ten days to shop. Convex runs the draw even when everyone has closed the app.

## Release order

Build against the app-specific room APIs and enable scheduling after the shared room migration is verified. Secret Santa now uses `santa_rooms`, `santa_room_members`, and `santa_room_games`. Shared room and guest calls use `app: "santa"`. Migrated rooms get a schedule when their current host creates one. [Room migration runbook](../../../../../packages/games-convex-backend/convex/README.md#migrate-shared-room-data)

## Implementation

- [x] Add **Schedule draw**, **Change time**, and **Cancel schedule** to Host corner in the lobby. Use `getGameState` to show the date, time and time zone to room members. Keep job IDs and revisions server-side. Keep **Run the draw** available and tell the host that running it early cancels the schedule.
- [x] Store the schedule as optional fields on `santa_room_games`, including the UTC timestamp, time zone, Christmas cutoff, job ID and revision. Validate that the timestamp is after now and before the start of the upcoming December 25 in the host’s time zone. Extend the existing 45-day game cleanup to retain pending schedules and keep skipped results available for 45 days after the attempt, even for older lobbies. Existing wishlist and assignment retention still applies. [Santa schema](../../../../../packages/games-convex-backend/convex/lib/santa.schema.ts) · [Cleanup](../../../../../packages/games-convex-backend/convex/cleanup.ts)
- [x] Reuse `requireHost` for saving and canceling. Save the schedule and queue one internal mutation with `ctx.scheduler.runAt` in the same transaction. Pass the game ID and revision to the job. Cancel the old job on replacement. Preserve the revision counter when a schedule is cleared so booking the same time again cannot reactivate a stale job. A host transfer gives the incoming host control of the room’s schedule. [Convex scheduled functions](https://docs.convex.dev/scheduling/scheduled-functions)
- [x] In the scheduled mutation, check the maintenance flag explicitly since the job bypasses the guest-token path. Verify that the room still exists, the game is in the lobby, and the revision matches. Reuse the assignment logic and read the current roster with a 501st-row check. Leave the game in the lobby if the roster is outside the supported 2–500 participants or the stored Christmas cutoff has passed. Record why and allow the host to draw manually or reschedule. Show a failed or missing scheduled job as missed to the host so a job stopped by maintenance can be recovered after reopening. [Draw logic](../../../../../packages/games-convex-backend/convex/secretSanta.ts) · [Token lookup and maintenance guard](../../../../../packages/games-convex-backend/convex/utils.ts)
- [x] Commit assignments, drawn status, and schedule removal in one transaction. Cancel any pending job after a successful early manual draw within that same transaction. Send explicit initial-draw or redraw intent from the UI and verify it against the game status on the server so an initial-draw click cannot become a redraw after the scheduled job wins. Keep the existing late-joiner redraw and pairing-reveal rules. [Host controls](../../../components/draw-control.tsx)

## Verification

- [x] On a disposable Convex deployment, test new and migrated rooms using `app: "santa"` for shared setup calls. In a migrated lobby older than 45 days, run cleanup before a near-term schedule fires. Close the room and reopen it after the scheduled time. Verify that each member present at draw time received one unique recipient and nobody drew themselves.
- [x] Cover host transfer, cancellation, and same-time rescheduling. Verify that a manual draw racing the scheduled job produces one set of assignments, even if someone joins before the stale request reaches the server. Also cover the 1- and 501-participant cases, the Christmas cutoff across time zones, and a job due during maintenance.
- [x] Regenerate the Convex API and run the shared backend typecheck. Run Secret Santa typecheck, lint, build, and integration tests against the disposable deployment. Confirm automatic draws preserve recipient privacy and unanimous consent for the full pairing reveal.
