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

export async function copySanta(
  ctx: MutationCtx,
  migration: Migration,
): Promise<Progress> {
  const room_id = requireTableId(ctx, "santa_rooms", migration.roomId);
  const pageArgs = { cursor: migration.cursor, numItems: ROOM_MIGRATION_BATCH };

  if (migration.phase === 1) {
    const game = await ctx.db
      .query("santa_games")
      .withIndex("by_room", (q) => q.eq("room_id", migration.legacyRoomId))
      .unique();
    if (game) {
      await ctx.db.insert("santa_room_games", {
        ...sourceFields(game),
        room_id,
      });
    }
    return { phase: 2 };
  }

  if (migration.phase === 2) {
    const page = await ctx.db
      .query("santa_assignments")
      .withIndex("by_room", (q) => q.eq("room_id", migration.legacyRoomId))
      .paginate(pageArgs);
    for (const row of page.page) {
      await ctx.db.insert("santa_room_assignments", {
        ...sourceFields(row),
        room_id,
        santa_user_id: await copyGuest(ctx, "santa", row.santa_user_id),
        recipient_user_id: await copyGuest(ctx, "santa", row.recipient_user_id),
      });
    }
    return moveToNextPage(migration, page);
  }

  const page = await ctx.db
    .query("santa_wishlist_items")
    .withIndex("by_room", (q) => q.eq("room_id", migration.legacyRoomId))
    .paginate(pageArgs);
  for (const row of page.page) {
    await ctx.db.insert("santa_room_wishlist_items", {
      ...sourceFields(row),
      room_id,
      owner_user_id: await copyGuest(ctx, "santa", row.owner_user_id),
    });
  }
  return { cursor: page.continueCursor, done: page.isDone };
}
