import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { roomApp, roomMigrationInProgress, type RoomApp } from "./lib/roomApp";
import { copyMemberships, createDestinationRoom } from "./lib/roomMigration";
import { copyPoker } from "./lib/roomMigrationPoker";
import { copySanta } from "./lib/roomMigrationSanta";
import { copyScribble } from "./lib/roomMigrationScribble";

function requireMaintenance() {
  if (!roomMigrationInProgress()) {
    throw new Error(
      "Set GAMES_ROOM_MIGRATION_IN_PROGRESS=1 before copying rooms.",
    );
  }
}

async function identifyApps(ctx: QueryCtx, room: Doc<"rooms">) {
  const [
    story,
    reaction,
    settings,
    match,
    strokes,
    santaGame,
    assignments,
    wishlist,
  ] = await Promise.all([
    ctx.db
      .query("stories")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .first(),
    ctx.db
      .query("team_reactions")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .first(),
    ctx.db
      .query("scribble_games")
      .withIndex("by_room_code", (q) => q.eq("room_code", room.room_code))
      .first(),
    ctx.db
      .query("scribble_matches")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .first(),
    ctx.db
      .query("scribble_lines")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .first(),
    ctx.db
      .query("santa_games")
      .withIndex("by_room", (q) => q.eq("room_id", room._id))
      .first(),
    ctx.db
      .query("santa_assignments")
      .withIndex("by_room", (q) => q.eq("room_id", room._id))
      .first(),
    ctx.db
      .query("santa_wishlist_items")
      .withIndex("by_room", (q) => q.eq("room_id", room._id))
      .first(),
  ]);

  const apps: RoomApp[] = [];
  if (story || reaction || room.startCooldownUntil !== undefined)
    apps.push("poker");
  if (
    room.game === "scribble" ||
    room.scribbleHostId ||
    settings ||
    match ||
    strokes
  )
    apps.push("scribble");
  if (
    room.santaHostId ||
    room.santaRevealVersion !== undefined ||
    santaGame ||
    assignments ||
    wishlist
  )
    apps.push("santa");
  return apps;
}

export const inspect = internalQuery({
  args: { paginationOpts: paginationOptsValidator },
  returns: v.object({
    cursor: v.string(),
    done: v.boolean(),
    rooms: v.array(
      v.object({
        id: v.id("rooms"),
        code: v.string(),
        name: v.string(),
        evidence: v.array(roomApp),
        copies: v.array(v.object({ app: roomApp, done: v.boolean() })),
      }),
    ),
  }),
  handler: async (ctx, { paginationOpts }) => {
    const page = await ctx.db.query("rooms").paginate({
      ...paginationOpts,
      numItems: Math.min(paginationOpts.numItems, 50),
    });
    const rooms = await Promise.all(
      page.page.map(async (room) => {
        const [evidence, copies] = await Promise.all([
          identifyApps(ctx, room),
          ctx.db
            .query("room_migrations")
            .withIndex("by_legacy_room_and_app", (q) =>
              q.eq("legacyRoomId", room._id),
            )
            .take(3),
        ]);
        return {
          id: room._id,
          code: room.room_code,
          name: room.room_name,
          evidence,
          copies: copies.map(({ app, done }) => ({ app, done })),
        };
      }),
    );
    return { cursor: page.continueCursor, done: page.isDone, rooms };
  },
});

async function startCopy(ctx: MutationCtx, room: Doc<"rooms">, app: RoomApp) {
  const existing = await ctx.db
    .query("room_migrations")
    .withIndex("by_legacy_room_and_app", (q) =>
      q.eq("legacyRoomId", room._id).eq("app", app),
    )
    .unique();
  if (existing?.done) return;
  const migrationId =
    existing?._id ??
    (await ctx.db.insert("room_migrations", {
      legacyRoomId: room._id,
      app,
      roomId: await createDestinationRoom(ctx, room, app),
      phase: 0,
      cursor: null,
      done: false,
    }));
  await ctx.scheduler.runAfter(0, internal.roomMigration.copyNextPage, {
    migrationId,
  });
}

export const migrateIdentifiedRooms = internalMutation({
  args: { cursor: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { cursor }): Promise<null> => {
    requireMaintenance();
    const page = await ctx.db
      .query("rooms")
      .paginate({ cursor: cursor ?? null, numItems: 20 });
    for (const room of page.page) {
      const [app, secondApp] = await identifyApps(ctx, room);
      if (app && !secondApp) {
        await ctx.scheduler.runAfter(0, internal.roomMigration.migrateRoom, {
          legacyRoomId: room._id,
          app,
        });
      }
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.roomMigration.migrateIdentifiedRooms,
        {
          cursor: page.continueCursor,
        },
      );
    }
    return null;
  },
});

export const migrateRoom = internalMutation({
  args: { legacyRoomId: v.id("rooms"), app: roomApp },
  returns: v.null(),
  handler: async (ctx, args) => {
    requireMaintenance();
    const room = await ctx.db.get(args.legacyRoomId);
    if (!room) throw new Error("Legacy room is missing.");
    await startCopy(ctx, room, args.app);
    return null;
  },
});

export const copyNextPage = internalMutation({
  args: { migrationId: v.id("room_migrations") },
  returns: v.null(),
  handler: async (ctx, { migrationId }): Promise<null> => {
    requireMaintenance();
    const migration = await ctx.db.get(migrationId);
    if (!migration || migration.done) return null;

    const copy = { poker: copyPoker, scribble: copyScribble, santa: copySanta }[
      migration.app
    ];
    const progress = await (migration.phase === 0 ? copyMemberships : copy)(
      ctx,
      migration,
    );
    await ctx.db.patch(migrationId, progress);
    if (!progress.done) {
      await ctx.scheduler.runAfter(0, internal.roomMigration.copyNextPage, {
        migrationId,
      });
    }
    return null;
  },
});
