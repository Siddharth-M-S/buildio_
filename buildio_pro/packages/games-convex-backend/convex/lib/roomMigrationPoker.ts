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

export async function copyPoker(
  ctx: MutationCtx,
  migration: Migration,
): Promise<Progress> {
  const roomId = requireTableId(ctx, "poker_rooms", migration.roomId);

  if (migration.phase === 1) {
    const page = await ctx.db
      .query("team_reactions")
      .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
      .paginate({ cursor: migration.cursor, numItems: ROOM_MIGRATION_BATCH });
    for (const reaction of page.page) {
      await ctx.db.insert("poker_reactions", {
        ...sourceFields(reaction),
        roomId,
        userId: await copyGuest(ctx, "poker", reaction.userId),
      });
    }
    return moveToNextPage(migration, page);
  }

  const { story } = migration;
  if (story) {
    const page = await ctx.db
      .query("storyPoints")
      .withIndex("by_story", (q) => q.eq("storyId", story.legacyStoryId))
      .paginate({ cursor: story.cursor, numItems: ROOM_MIGRATION_BATCH });
    for (const point of page.page) {
      await ctx.db.insert("poker_story_points", {
        ...sourceFields(point),
        storyId: story.storyId,
        userId: await copyGuest(ctx, "poker", point.userId),
      });
    }
    return page.isDone
      ? { story: undefined, done: story.last }
      : { story: { ...story, cursor: page.continueCursor } };
  }

  const page = await ctx.db
    .query("stories")
    .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
    .paginate({ cursor: migration.cursor, numItems: 1 });
  const [source] = page.page;
  if (!source) return { cursor: page.continueCursor, done: page.isDone };

  const storyId = await ctx.db.insert("poker_stories", {
    ...sourceFields(source),
    roomId,
    created_by: await copyGuest(ctx, "poker", source.created_by),
  });
  return {
    cursor: page.continueCursor,
    story: {
      legacyStoryId: source._id,
      storyId,
      cursor: null,
      last: page.isDone,
    },
  };
}
