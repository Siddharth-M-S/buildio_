import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireRoomMember } from "./secretSanta";

const roomArgs = { roomCode: v.string(), userToken: v.string() };
const day = 24 * 60 * 60 * 1000;

function gameByRoom(ctx: QueryCtx, roomId: Id<"rooms">) {
  return ctx.db
    .query("santa_games")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .unique();
}

function wishlistByUser(
  ctx: QueryCtx,
  roomId: Id<"rooms">,
  userId: Id<"users">,
) {
  return ctx.db
    .query("santa_wishlist_items")
    .withIndex("by_room_and_owner", (q) =>
      q.eq("room_id", roomId).eq("owner_user_id", userId),
    )
    .first();
}

function assignmentByUser(
  ctx: QueryCtx,
  roomId: Id<"rooms">,
  userId: Id<"users">,
) {
  return ctx.db
    .query("santa_assignments")
    .withIndex("by_room_and_santa", (q) =>
      q.eq("room_id", roomId).eq("santa_user_id", userId),
    )
    .unique();
}

export const get = query({
  args: { ...roomArgs, today: v.optional(v.string()) },
  returns: v.object({
    date: v.optional(v.string()),
    reminder: v.optional(v.string()),
    progress: v.optional(
      v.array(
        v.object({
          id: v.id("users"),
          name: v.string(),
          wishlist: v.boolean(),
          viewed: v.boolean(),
        }),
      ),
    ),
  }),
  handler: async (ctx, args) => {
    const member = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    ).catch(() => null);
    if (!member) return {};
    const { room, userId } = member;
    const game = await gameByRoom(ctx, room._id);
    const date = game?.exchange_date;
    let reminder: string | undefined;
    if (date && args.today && /^\d{4}-\d{2}-\d{2}$/.test(args.today)) {
      const remaining = Date.parse(date) - Date.parse(args.today);
      if (remaining >= 0 && remaining <= 7 * day) {
        const [wish, assignment] = await Promise.all([
          wishlistByUser(ctx, room._id, userId),
          assignmentByUser(ctx, room._id, userId),
        ]);
        const todo = [];
        if (!wish) todo.push("add a wishlist item");
        if (assignment && !assignment.viewed_at) todo.push("view your match");
        if (todo.length) {
          reminder =
            remaining === 0
              ? `The exchange is today. Remember to ${todo.join(" and ")}.`
              : `The exchange is this week. Remember to ${todo.join(" and ")}.`;
        }
      }
    }

    if ((room.santaHostId ?? room.ownerId) !== userId)
      return { date, reminder };
    const members = await ctx.db
      .query("teams")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .take(500);
    const progress = await Promise.all(
      members.map(async (member) => {
        const [user, wish, assignment] = await Promise.all([
          ctx.db.get(member.userId),
          wishlistByUser(ctx, room._id, member.userId),
          assignmentByUser(ctx, room._id, member.userId),
        ]);
        return {
          id: member.userId,
          name: user?.username ?? "Guest",
          wishlist: Boolean(wish),
          viewed: Boolean(assignment?.viewed_at),
        };
      }),
    );
    return { date, reminder, progress };
  },
});

export const setDate = mutation({
  args: { ...roomArgs, date: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );
    if ((room.santaHostId ?? room.ownerId) !== userId)
      throw new ConvexError("Only the host can do that.");
    const game = await gameByRoom(ctx, room._id);
    if (!game) throw new ConvexError("The exchange is still loading.");
    const date = args.date;
    if (date !== undefined) {
      const timestamp = Date.parse(date);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(timestamp) ||
        new Date(timestamp).toISOString().slice(0, 10) !== date
      ) {
        throw new ConvexError("Enter a valid exchange date.");
      }
    }
    await ctx.db.patch(game._id, { exchange_date: date });
    return null;
  },
});

export const markViewed = mutation({
  args: { ...roomArgs, assignmentId: v.id("santa_assignments") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );
    const assignment = await ctx.db.get(args.assignmentId);
    if (
      assignment?.room_id === room._id &&
      assignment.santa_user_id === userId &&
      assignment.viewed_at === undefined
    ) {
      await ctx.db.patch(assignment._id, { viewed_at: Date.now() });
    }
    return null;
  },
});
