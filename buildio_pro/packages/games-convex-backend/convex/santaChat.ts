import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";

import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireRoomMember } from "./secretSanta";

const chatArgs = {
  roomCode: v.string(),
  userToken: v.string(),
  drawnAt: v.number(),
  role: v.union(v.literal("santa"), v.literal("recipient")),
};
const legacyMessageLimit = 100;
const maxPageSize = 30;
const burstLimit = 20;
const burstWindowMs = 10_000;
const activityIntervalMs = 60 * 60 * 1000;
const message = v.object({
  id: v.id("santa_chat"),
  text: v.string(),
  mine: v.boolean(),
  createdAt: v.number(),
});

function messageForViewer(row: Doc<"santa_chat">, role: "santa" | "recipient") {
  return {
    id: row._id,
    text: row.text,
    mine: row.senderRole === role,
    createdAt: row.created_at,
  };
}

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
  return other ? { assignment, game } : null;
}

export const list = query({
  args: chatArgs,
  returns: v.array(message),
  handler: async (ctx, args) => {
    const conversation = await getConversation(ctx, args).catch(() => null);
    if (!conversation) return [];

    const rows = await ctx.db
      .query("santa_chat")
      .withIndex("by_assignment", (q) =>
        q.eq("assignmentId", conversation.assignment._id),
      )
      .order("desc")
      .take(legacyMessageLimit);
    return rows.reverse().map((row) => messageForViewer(row, args.role));
  },
});

export const history = query({
  args: { ...chatArgs, paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(message),
  handler: async (ctx, args) => {
    const conversation = await getConversation(ctx, args).catch(() => null);
    if (!conversation) return { page: [], isDone: true, continueCursor: "" };

    const result = await ctx.db
      .query("santa_chat")
      .withIndex("by_assignment", (q) =>
        q.eq("assignmentId", conversation.assignment._id),
      )
      .order("desc")
      .paginate({
        ...args.paginationOpts,
        numItems: Math.min(
          maxPageSize,
          Math.max(1, args.paginationOpts.numItems),
        ),
      });
    return {
      ...result,
      page: result.page.map((row) => messageForViewer(row, args.role)),
    };
  },
});

export const send = mutation({
  args: { ...chatArgs, text: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const text = args.text.trim();
    if (!text || text.length > 1000)
      throw new ConvexError("Enter a message up to 1,000 characters.");
    const conversation = await getConversation(ctx, args);
    if (!conversation)
      throw new ConvexError("This conversation is no longer available.");

    const { assignment, game } = conversation;
    const now = Date.now();
    const recent = await ctx.db
      .query("santa_chat")
      .withIndex("by_assignment", (q) =>
        q
          .eq("assignmentId", assignment._id)
          .gte("_creationTime", now - burstWindowMs),
      )
      .filter((q) => q.eq(q.field("senderRole"), args.role))
      .take(burstLimit);
    if (recent.length === burstLimit) {
      throw new ConvexError(
        "Messages are being sent too quickly. Wait a few seconds and try again.",
      );
    }

    await ctx.db.insert("santa_chat", {
      assignmentId: assignment._id,
      senderRole: args.role,
      text,
      created_at: now,
    });
    if ((game.last_chat_at ?? 0) + activityIntervalMs <= now) {
      await ctx.db.patch(game._id, { last_chat_at: now });
    }
    return null;
  },
});
