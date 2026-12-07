import { ConvexError, v } from "convex/values";

import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireRoomMember } from "./secretSanta";

const chatArgs = {
  roomCode: v.string(),
  userToken: v.string(),
  drawnAt: v.number(),
  role: v.union(v.literal("santa"), v.literal("recipient")),
};
const messageLimit = 100;

async function getConversation(
  ctx: QueryCtx,
  args: {
    roomCode: string;
    userToken: string;
    drawnAt: number;
    role: "santa" | "recipient";
  },
) {
  const { room, userId } = await requireRoomMember(
    ctx,
    args.roomCode,
    args.userToken,
  );
  const game = await ctx.db
    .query("santa_games")
    .withIndex("by_room", (q) => q.eq("room_id", room._id))
    .unique();
  if (game?.status !== "drawn" || game.drawn_at !== args.drawnAt) return null;

  const assignment =
    args.role === "santa"
      ? await ctx.db
          .query("santa_assignments")
          .withIndex("by_room_and_santa", (q) =>
            q.eq("room_id", room._id).eq("santa_user_id", userId),
          )
          .unique()
      : await ctx.db
          .query("santa_assignments")
          .withIndex("by_room_and_recipient", (q) =>
            q.eq("room_id", room._id).eq("recipient_user_id", userId),
          )
          .unique();
  if (!assignment || assignment.created_at !== args.drawnAt) return null;

  const otherId =
    args.role === "santa"
      ? assignment.recipient_user_id
      : assignment.santa_user_id;
  const other = await ctx.db
    .query("teams")
    .withIndex("by_room_and_user", (q) =>
      q.eq("roomId", room._id).eq("userId", otherId),
    )
    .unique();
  return other ? assignment : null;
}

export const list = query({
  args: chatArgs,
  returns: v.array(
    v.object({
      id: v.id("santa_chat"),
      text: v.string(),
      mine: v.boolean(),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const assignment = await getConversation(ctx, args).catch(() => null);
    if (!assignment) return [];

    const rows = await ctx.db
      .query("santa_chat")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", assignment._id))
      .order("desc")
      .take(messageLimit);
    return rows.reverse().map((row) => ({
      id: row._id,
      text: row.text,
      mine: row.senderRole === args.role,
      createdAt: row.created_at,
    }));
  },
});

export const send = mutation({
  args: { ...chatArgs, text: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const text = args.text.trim();
    if (!text || text.length > 1000)
      throw new ConvexError("Enter a message up to 1,000 characters.");
    const assignment = await getConversation(ctx, args);
    if (!assignment)
      throw new ConvexError("This conversation is no longer available.");

    const oldest = await ctx.db
      .query("santa_chat")
      .withIndex("by_assignment", (q) => q.eq("assignmentId", assignment._id))
      .take(messageLimit);
    if (oldest.length === messageLimit) await ctx.db.delete(oldest[0]!._id);
    await ctx.db.insert("santa_chat", {
      assignmentId: assignment._id,
      senderRole: args.role,
      text,
      created_at: Date.now(),
    });
    return null;
  },
});
