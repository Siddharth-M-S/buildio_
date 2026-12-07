import type { MutationCtx } from "../_generated/server";
import {
  copyGuest,
  moveToNextPage,
  requireTableId,
  ROOM_MIGRATION_BATCH,
  sourceFields,
  type Migration,
  type Progress,
} from "./roomMigration";

export async function copyScribble(
  ctx: MutationCtx,
  migration: Migration,
): Promise<Progress> {
  const roomId = requireTableId(ctx, "scribble_rooms", migration.roomId);
  const pageArgs = { cursor: migration.cursor, numItems: ROOM_MIGRATION_BATCH };

  if (migration.phase === 1) {
    const room = await ctx.db.get(migration.legacyRoomId);
    if (!room) throw new Error("Legacy room is missing");
    const settings = await ctx.db
      .query("scribble_games")
      .withIndex("by_room_code", (q) => q.eq("room_code", room.room_code))
      .unique();
    if (settings) {
      const { room_code: _code, ...fields } = sourceFields(settings);
      await ctx.db.insert("scribble_room_settings", { ...fields, roomId });
    }
    return { phase: 2 };
  }

  if (migration.phase === 2) {
    const page = await ctx.db
      .query("chats")
      .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
      .paginate(pageArgs);
    for (const message of page.page) {
      await ctx.db.insert("scribble_messages", {
        ...sourceFields(message),
        roomId,
        userId: await copyGuest(ctx, "scribble", message.userId),
      });
    }
    return moveToNextPage(migration, page);
  }

  if (migration.phase === 3) {
    const page = await ctx.db
      .query("scribble_lines")
      .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
      .paginate({ ...pageArgs, numItems: 10 });
    for (const line of page.page) {
      await ctx.db.insert("scribble_strokes", {
        ...sourceFields(line),
        roomId,
        playerId: await copyGuest(ctx, "scribble", line.playerId),
      });
    }
    return moveToNextPage(migration, page);
  }

  const match = await ctx.db
    .query("scribble_matches")
    .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
    .unique();
  if (match) {
    const players = await Promise.all(
      match.players.map(async ({ id, name }) => ({
        id: await copyGuest(ctx, "scribble", id),
        name,
      })),
    );
    const scores = Object.fromEntries(
      match.players.flatMap(({ id }, index) =>
        match.scores[id] === undefined
          ? []
          : [[players[index]!.id, match.scores[id]]],
      ),
    );
    const guessed = await Promise.all(
      match.guessed.map((id) => copyGuest(ctx, "scribble", id)),
    );
    await ctx.db.insert("scribble_room_matches", {
      ...sourceFields(match),
      roomId,
      players,
      scores,
      guessed,
      // The timers for the old match ID cannot be carried over.
      phase: "finished",
    });
  }

  return { done: true };
}
