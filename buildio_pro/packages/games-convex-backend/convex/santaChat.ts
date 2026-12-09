import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, type Infer, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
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
const chatView = v.union(v.literal("mySanta"), v.literal("myMatch"));
type ChatView = Infer<typeof chatView>;

const activityField = {
  mySanta: "chat_reactions",
  myMatch: "chat_messages",
} as const;
const noActivity = { latest: 0, seen: 0 };
const unreadState = v.object({ count: v.number(), latest: v.number() });

async function getChatAccess(ctx: QueryCtx, args: ChatArgs) {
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

  return { roomId: room._id, userId, own };
}

async function getThread(
  ctx: QueryCtx,
  access: Awaited<ReturnType<typeof getChatAccess>>,
  view: ChatView,
) {
  if (!access) return null;
  const { roomId, userId, own } = access;

  const thread =
    view === "myMatch"
      ? own
      : await ctx.db
          .query("santa_room_assignments")
          .withIndex("by_room_and_recipient", (q) =>
            q.eq("room_id", roomId).eq("recipient_user_id", userId),
          )
          .unique();
  if (!thread || thread.created_at !== own.created_at) return null;

  const otherUserId =
    view === "myMatch" ? thread.recipient_user_id : thread.santa_user_id;
  return (await getMembership(ctx, roomId, otherUserId)) ? thread : null;
}

function getUnreadState(
  thread: Doc<"santa_room_assignments"> | null,
  view: ChatView,
) {
  const { latest, seen } = thread?.[activityField[view]] ?? noActivity;
  return { count: latest - seen, latest };
}

export const getUnread = query({
  args: chatArgs,
  returns: v.object({ mySanta: unreadState, myMatch: unreadState }),
  handler: async (ctx, args) => {
    const access = await getChatAccess(ctx, args);
    const [mySanta, myMatch] = await Promise.all([
      getThread(ctx, access, "mySanta"),
      getThread(ctx, access, "myMatch"),
    ]);
    return {
      mySanta: getUnreadState(mySanta, "mySanta"),
      myMatch: getUnreadState(myMatch, "myMatch"),
    };
  },
});

export const markRead = mutation({
  args: { ...chatArgs, view: chatView, through: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!Number.isSafeInteger(args.through) || args.through < 0) {
      throw new ConvexError("Invalid Santa chat read position");
    }
    const thread = await getThread(
      ctx,
      await getChatAccess(ctx, args),
      args.view,
    );
    if (!thread) return null;

    const field = activityField[args.view];
    const { latest, seen } = thread[field] ?? noActivity;
    const through = Math.min(args.through, latest);
    if (through > seen) {
      await ctx.db.patch(thread._id, { [field]: { latest, seen: through } });
    }
    return null;
  },
});

export const listMessages = query({
  args: {
    ...chatArgs,
    view: chatView,
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(
    v.object({
      id: v.id("santa_room_messages"),
      text: v.string(),
      createdAt: v.number(),
      reaction: v.optional(santaChatReaction),
      outgoing: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const thread = await getThread(
      ctx,
      await getChatAccess(ctx, args),
      args.view,
    );
    if (!thread) return { page: [], isDone: true, continueCursor: "" };

    const { cursor, endCursor, numItems } = args.paginationOpts;
    const result = await ctx.db
      .query("santa_room_messages")
      .withIndex("by_assignment_and_created_at", (q) =>
        q.eq("assignment_id", thread._id),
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
        outgoing: (message.from_santa ?? false) === (args.view === "myMatch"),
      })),
    };
  },
});

export const sendMessage = mutation({
  args: { ...chatArgs, message: v.string(), view: v.optional(chatView) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const fromSanta = args.view === "myMatch";
    const thread = await getThread(
      ctx,
      await getChatAccess(ctx, args),
      fromSanta ? "myMatch" : "mySanta",
    );
    if (!thread) throw new ConvexError("This Santa chat is unavailable");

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
          .eq("assignment_id", thread._id)
          .gt("created_at", now - SEND_WINDOW_MS),
      )
      .take(SEND_BURST);
    if (recent.length >= SEND_BURST) {
      throw new ConvexError(
        "Give the conversation a moment before sending again",
      );
    }

    await ctx.db.insert("santa_room_messages", {
      assignment_id: thread._id,
      message,
      created_at: now,
      from_santa: fromSanta,
    });
    const field = activityField[fromSanta ? "mySanta" : "myMatch"];
    const { latest, seen } = thread[field] ?? noActivity;
    await ctx.db.patch(thread._id, {
      [field]: { latest: latest + 1, seen },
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
    const thread = await getThread(
      ctx,
      await getChatAccess(ctx, args),
      "myMatch",
    );
    if (!thread) throw new ConvexError("This Santa chat is unavailable");

    const message = await ctx.db.get(args.messageId);
    if (message?.assignment_id !== thread._id || message.from_santa) {
      throw new ConvexError("This message is unavailable");
    }

    const reaction = args.reaction ?? undefined;
    if (message.reaction === reaction) return null;

    await ctx.db.patch(message._id, { reaction });
    if (reaction) {
      const { latest, seen } = thread.chat_reactions ?? noActivity;
      await ctx.db.patch(thread._id, {
        chat_reactions: { latest: latest + 1, seen },
      });
    }
    return null;
  },
});
