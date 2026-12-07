import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { type QueryCtx, mutation, query } from "./_generated/server";
import {
  SANTA_CHAT_MESSAGE_LIMIT,
  santaChatReaction,
} from "./lib/santaChatReaction";
import { getGame, getMembership, requireRoomMember } from "./secretSanta";

const PAGE_LIMIT = 30;
const SEND_BURST = 5;
const SEND_WINDOW_MS = 10_000;

const chatArgs = {
  roomCode: v.string(),
  userToken: v.string(),
  assignmentId: v.id("santa_room_assignments"),
};

type ChatArgs = {
  roomCode: string;
  userToken: string;
  assignmentId: Id<"santa_room_assignments">;
};
type ChatView = "mySanta" | "myMatch";

async function getThread(ctx: QueryCtx, args: ChatArgs, view: ChatView) {
  const { room, userId } = await requireRoomMember(
    ctx,
    args.roomCode,
    args.userToken,
  );
  const [game, own] = await Promise.all([
    getGame(ctx, room._id),
    ctx.db.get(args.assignmentId),
  ]);
  if (
    game?.status !== "drawn" ||
    own?.room_id !== room._id ||
    own.santa_user_id !== userId ||
    own.created_at !== game.drawn_at
  ) {
    return null;
  }

  const thread =
    view === "myMatch"
      ? own
      : await ctx.db
          .query("santa_room_assignments")
          .withIndex("by_room_and_recipient", (q) =>
            q.eq("room_id", room._id).eq("recipient_user_id", userId),
          )
          .unique();
  if (!thread || thread.created_at !== game.drawn_at) return null;

  const otherUserId =
    view === "myMatch" ? thread.recipient_user_id : thread.santa_user_id;
  if (!(await getMembership(ctx, room._id, otherUserId))) return null;
  return thread._id;
}

export const listMessages = query({
  args: {
    ...chatArgs,
    view: v.union(v.literal("mySanta"), v.literal("myMatch")),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(
    v.object({
      id: v.id("santa_room_messages"),
      text: v.string(),
      createdAt: v.number(),
      reaction: v.optional(santaChatReaction),
    }),
  ),
  handler: async (ctx, args) => {
    const assignmentId = await getThread(ctx, args, args.view);
    if (!assignmentId) return { page: [], isDone: true, continueCursor: "" };

    const { cursor, endCursor, numItems } = args.paginationOpts;
    const result = await ctx.db
      .query("santa_room_messages")
      .withIndex("by_assignment_and_created_at", (q) =>
        q.eq("assignment_id", assignmentId),
      )
      .order("desc")
      .paginate({
        cursor,
        endCursor,
        numItems: Number.isFinite(numItems)
          ? Math.max(1, Math.min(PAGE_LIMIT, Math.floor(numItems)))
          : PAGE_LIMIT,
        maximumRowsRead: PAGE_LIMIT,
      });

    return {
      ...result,
      page: result.page.map((message) => ({
        id: message._id,
        text: message.message,
        createdAt: message.created_at,
        reaction: message.reaction,
      })),
    };
  },
});

export const sendMessage = mutation({
  args: { ...chatArgs, message: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const assignmentId = await getThread(ctx, args, "mySanta");
    if (!assignmentId) throw new ConvexError("This Santa chat is unavailable");

    const message = args.message.trim();
    if (!message || message.length > SANTA_CHAT_MESSAGE_LIMIT) {
      throw new ConvexError(
        `Enter a message of 1 to ${SANTA_CHAT_MESSAGE_LIMIT} characters`,
      );
    }

    const now = Date.now();
    const recent = await ctx.db
      .query("santa_room_messages")
      .withIndex("by_assignment_and_created_at", (q) =>
        q
          .eq("assignment_id", assignmentId)
          .gt("created_at", now - SEND_WINDOW_MS),
      )
      .take(SEND_BURST);
    if (recent.length >= SEND_BURST) {
      throw new ConvexError("Give your Santa a moment before sending again");
    }

    await ctx.db.insert("santa_room_messages", {
      assignment_id: assignmentId,
      message,
      created_at: now,
    });
    return null;
  },
});

export const setReaction = mutation({
  args: {
    ...chatArgs,
    messageId: v.id("santa_room_messages"),
    reaction: v.union(santaChatReaction, v.null()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const assignmentId = await getThread(ctx, args, "myMatch");
    if (!assignmentId) throw new ConvexError("This Santa chat is unavailable");

    const message = await ctx.db.get(args.messageId);
    if (message?.assignment_id !== assignmentId) {
      throw new ConvexError("This message is unavailable");
    }

    await ctx.db.patch(message._id, { reaction: args.reaction ?? undefined });
    return null;
  },
});
