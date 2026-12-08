import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import {
  cancelPendingDraw,
  getDrawScheduleState,
  validateDrawTime,
} from "./lib/santaDrawSchedule";
import { getUserFromToken } from "./utils";

// Input caps so wishlists stay small and queries stay bounded.
const MAX_ITEM_LENGTH = 200;
const MAX_ITEM_LINK_LENGTH = 500;
const MAX_ITEMS_PER_PERSON = 20;
const MIN_PARTICIPANTS = 2;
const MAX_PARTICIPANTS = 500;
// Sanity cap so budgets stay reasonable in the UI.
const MAX_BUDGET_VALUE = 100_000_000;

async function getRoomOrThrow(ctx: QueryCtx, roomCode: string) {
  const room = await ctx.db
    .query("santa_rooms")
    .withIndex("by_room_code", (q) => q.eq("room_code", roomCode))
    .unique();
  if (!room) throw new Error("Room not found");
  return room;
}

export function getMembership(
  ctx: QueryCtx,
  roomId: Id<"santa_rooms">,
  userId: Id<"santa_guests">,
) {
  return ctx.db
    .query("santa_room_members")
    .withIndex("by_room_and_user", (q) =>
      q.eq("roomId", roomId).eq("userId", userId),
    )
    .unique();
}

// Resolves the caller from their token and verifies they are a member of the
// room via the teams table. Never trusts a userId from the client.
export async function requireRoomMember(
  ctx: QueryCtx,
  roomCode: string,
  userToken: string,
): Promise<{ room: Doc<"santa_rooms">; userId: Id<"santa_guests"> }> {
  const user = await getUserFromToken(ctx, "santa_guests", userToken);
  if (!user.success || !user.id) throw new Error("Unauthorized");

  const room = await getRoomOrThrow(ctx, roomCode);

  const membership = await getMembership(ctx, room._id, user.id);
  if (!membership) throw new Error("You are not a member of this room");

  return { room, userId: user.id };
}

// All santa_assignments docs for a room, in creation order.
async function listAssignments(ctx: QueryCtx, roomId: Id<"santa_rooms">) {
  return ctx.db
    .query("santa_room_assignments")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .collect();
}

// Ids of everyone covered by a set of assignments (both santas and recipients).
function coveredUserIds(
  assignments: Doc<"santa_room_assignments">[],
): Set<string> {
  const covered = new Set<string>();
  for (const assignment of assignments) {
    covered.add(assignment.santa_user_id);
    covered.add(assignment.recipient_user_id);
  }
  return covered;
}

export async function getGame(ctx: QueryCtx, roomId: Id<"santa_rooms">) {
  return ctx.db
    .query("santa_room_games")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .unique();
}

async function requireHost(
  ctx: QueryCtx,
  { roomCode, userToken }: { roomCode: string; userToken: string },
) {
  const { room, userId } = await requireRoomMember(ctx, roomCode, userToken);
  if ((room.santaHostId ?? room.ownerId) !== userId) {
    throw new Error("Only the host can do that");
  }
  return { room, hostId: userId };
}

// Random derangement via Fisher-Yates plus a fix-up pass so NO participant
// draws themselves. With 2 participants A<->B is the only valid assignment.
function derange(count: number): number[] {
  const perm = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [perm[i], perm[j]] = [perm[j]!, perm[i]!];
  }

  const fixed: number[] = [];
  for (let i = 0; i < count; i++) {
    if (perm[i] === i) fixed.push(i);
  }

  // An odd leftover fixed point is swapped with a random non-fixed position,
  // which always keeps the permutation a valid derangement.
  if (fixed.length % 2 === 1) {
    const i = fixed.pop()!;
    let j = i;
    while (j === i) j = Math.floor(Math.random() * count);
    [perm[i], perm[j]] = [perm[j]!, perm[i]!];
  }
  for (let k = 0; k + 1 < fixed.length; k += 2) {
    const a = fixed[k]!;
    const b = fixed[k + 1]!;
    [perm[a], perm[b]] = [perm[b]!, perm[a]!];
  }

  return perm;
}

// Each player gets their own recipient. Only the current host can get the
// complete draw, and only with every current participant's approval.
export const getGameState = query({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
  },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
    room: v.optional(
      v.object({
        _id: v.id("santa_rooms"),
        room_name: v.string(),
        room_code: v.string(),
        ownerId: v.id("santa_guests"),
        hostId: v.id("santa_guests"),
        exchangeDate: v.optional(v.string()),
        created_at: v.number(),
      }),
    ),
    status: v.union(v.literal("lobby"), v.literal("drawn")),
    drawn_at: v.optional(v.number()),
    pending_participants: v.number(),
    min_budget: v.optional(v.number()),
    max_budget: v.optional(v.number()),
    drawSchedule: v.optional(
      v.object({ scheduledAt: v.number(), timeZone: v.string() }),
    ),
    drawScheduleError: v.optional(v.string()),
    participants: v.array(
      v.object({
        user_id: v.id("santa_guests"),
        username: v.string(),
        emoji: v.optional(v.string()),
        is_owner: v.boolean(),
      }),
    ),
    my_recipient: v.optional(
      v.object({
        user_id: v.id("santa_guests"),
        username: v.string(),
      }),
    ),
    reveal: v.optional(
      v.object({
        version: v.number(),
        assignmentId: v.optional(v.id("santa_room_assignments")),
        approved: v.boolean(),
        approvedCount: v.number(),
        participantCount: v.number(),
        allMatched: v.boolean(),
        pairings: v.optional(
          v.array(
            v.object({
              santaId: v.id("santa_guests"),
              recipientId: v.id("santa_guests"),
            }),
          ),
        ),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(ctx, "santa_guests", args.userToken);
    if (!user.success || !user.id) {
      return {
        success: false,
        message: user.message || "User not found",
        status: "lobby" as const,
        pending_participants: 0,
        participants: [],
      };
    }

    const room = await ctx.db
      .query("santa_rooms")
      .withIndex("by_room_code", (q) => q.eq("room_code", args.roomCode))
      .unique();
    if (!room) {
      return {
        success: false,
        message: "Room not found",
        status: "lobby" as const,
        pending_participants: 0,
        participants: [],
      };
    }

    const membership = await getMembership(ctx, room._id, user.id);
    if (!membership) {
      return {
        success: false,
        message: "User not authorized to view this room",
        status: "lobby" as const,
        pending_participants: 0,
        participants: [],
      };
    }

    const game = await getGame(ctx, room._id);
    const status = game?.status ?? "lobby";
    const hostId = room.santaHostId ?? room.ownerId;
    const { drawSchedule, drawScheduleError } = await getDrawScheduleState(
      ctx,
      game,
    );

    // Read one extra membership so a capped roster can never count as unanimous.
    const teams = await ctx.db
      .query("santa_room_members")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .take(MAX_PARTICIPANTS + 1);
    teams.sort((a, b) => a.created_at - b.created_at);

    const participants: {
      user_id: Id<"santa_guests">;
      username: string;
      emoji?: string;
      is_owner: boolean;
    }[] = [];
    for (const team of teams.slice(0, MAX_PARTICIPANTS)) {
      const member: Doc<"santa_guests"> | null = await ctx.db.get(team.userId);
      if (member) {
        participants.push({
          user_id: member._id,
          username: member.username,
          emoji: member.emoji,
          is_owner: member._id === room.ownerId,
        });
      }
    }

    const assignments =
      status === "drawn" ? await listAssignments(ctx, room._id) : [];
    const bySanta = new Map(assignments.map((row) => [row.santa_user_id, row]));
    const myAssignment = bySanta.get(user.id);
    const recipient = myAssignment
      ? await ctx.db.get(myAssignment.recipient_user_id)
      : null;
    const covered = coveredUserIds(assignments);
    const pendingParticipants =
      status === "drawn"
        ? teams.filter((team) => !covered.has(team.userId)).length
        : 0;

    const version = room.santaRevealVersion ?? 0;
    const approvedCount = teams.filter(
      ({ userId }) => bySanta.get(userId)?.reveal_version === version,
    ).length;
    const recipientIds = new Set(
      assignments.map((row) => row.recipient_user_id),
    );
    const allMatched =
      teams.length >= MIN_PARTICIPANTS &&
      teams.length === participants.length &&
      teams.length === assignments.length &&
      teams.every(
        ({ userId }) => bySanta.has(userId) && recipientIds.has(userId),
      );
    const canReveal =
      user.id === hostId && allMatched && approvedCount === teams.length;

    return {
      success: true,
      message: "Game state retrieved successfully",
      room: {
        _id: room._id,
        room_name: room.room_name,
        room_code: room.room_code,
        ownerId: room.ownerId,
        hostId,
        exchangeDate: room.exchangeDate,
        created_at: room.created_at,
      },
      status,
      drawn_at: game?.drawn_at,
      pending_participants: pendingParticipants,
      min_budget: game?.min_budget,
      max_budget: game?.max_budget,
      drawSchedule,
      drawScheduleError: user.id === hostId ? drawScheduleError : undefined,
      participants,
      my_recipient: recipient
        ? { user_id: recipient._id, username: recipient.username }
        : undefined,
      reveal:
        status === "drawn"
          ? {
              version,
              assignmentId: myAssignment?._id,
              approved: myAssignment?.reveal_version === version,
              approvedCount,
              participantCount: teams.length,
              allMatched,
              pairings: canReveal
                ? assignments.map((row) => ({
                    santaId: row.santa_user_id,
                    recipientId: row.recipient_user_id,
                  }))
                : undefined,
            }
          : undefined,
    };
  },
});

// Idempotently creates the per-room game doc. The host calls this on mount,
// mirroring scribble's initializeGameSettings pattern.
export const initializeGame = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
  },
  returns: v.union(v.id("santa_room_games"), v.null()),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(ctx, "santa_guests", args.userToken);
    if (!user.success || !user.id) throw new Error("Unauthorized");

    const room = await getRoomOrThrow(ctx, args.roomCode);
    if ((room.santaHostId ?? room.ownerId) !== user.id) return null;

    const existing = await getGame(ctx, room._id);
    if (existing) return existing._id;

    return ctx.db.insert("santa_room_games", {
      room_id: room._id,
      status: "lobby",
      created_at: Date.now(),
    });
  },
});

export const transferHost = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    targetUserId: v.id("santa_guests"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, hostId } = await requireHost(ctx, args);
    if (args.targetUserId === hostId) return null;

    const [membership, recipient] = await Promise.all([
      getMembership(ctx, room._id, args.targetUserId),
      ctx.db.get(args.targetUserId),
    ]);
    if (!membership || !recipient) {
      throw new Error("Choose a participant in this room");
    }

    await ctx.db.patch(room._id, {
      santaHostId: args.targetUserId,
      santaRevealVersion: (room.santaRevealVersion ?? 0) + 1,
    });
    return null;
  },
});

export const setRevealConsent = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    assignmentId: v.id("santa_room_assignments"),
    version: v.number(),
    approved: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );
    const [game, assignment] = await Promise.all([
      getGame(ctx, room._id),
      ctx.db.get(args.assignmentId),
    ]);
    if (
      game?.status !== "drawn" ||
      assignment?.room_id !== room._id ||
      assignment.santa_user_id !== userId ||
      assignment.created_at !== game.drawn_at ||
      args.version !== (room.santaRevealVersion ?? 0)
    ) {
      throw new Error("Approval does not match your current draw and host");
    }

    await ctx.db.patch(assignment._id, {
      reveal_version: args.approved ? args.version : undefined,
    });
    return null;
  },
});

function listDrawMembers(ctx: QueryCtx, roomId: Id<"santa_rooms">) {
  return ctx.db
    .query("santa_room_members")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(MAX_PARTICIPANTS + 1);
}

function drawRosterError(count: number) {
  if (count < MIN_PARTICIPANTS) {
    return `Need at least ${MIN_PARTICIPANTS} participants to run the draw`;
  }
  if (count > MAX_PARTICIPANTS) {
    return `The draw supports at most ${MAX_PARTICIPANTS} participants`;
  }
}

async function commitDraw(
  ctx: MutationCtx,
  game: Doc<"santa_room_games">,
  memberIds: Id<"santa_guests">[],
  oldAssignments: Doc<"santa_room_assignments">[],
) {
  const perm = derange(memberIds.length);
  for (const assignment of oldAssignments) {
    await ctx.db.delete(assignment._id);
  }

  const now = Date.now();
  for (let i = 0; i < memberIds.length; i++) {
    await ctx.db.insert("santa_room_assignments", {
      room_id: game.room_id,
      santa_user_id: memberIds[i]!,
      recipient_user_id: memberIds[perm[i]!]!,
      created_at: now,
    });
  }

  await ctx.db.patch(game._id, {
    status: "drawn",
    drawn_at: now,
    drawSchedule: undefined,
    drawScheduleFailure: undefined,
  });
}

export const runDraw = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    intent: v.optional(v.union(v.literal("initial"), v.literal("redraw"))),
  },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);
    const game = await getGame(ctx, room._id);
    if (!game) throw new Error("Game not initialized");

    // Older clients omit intent. Once scheduling is enabled for this room, an
    // implicit request must never overwrite assignments after an automatic draw.
    const intent =
      args.intent ??
      (game.drawScheduleRevision === undefined
        ? game.status === "drawn"
          ? "redraw"
          : "initial"
        : "initial");
    if (intent === "initial" && game.status === "drawn") {
      return { success: false, message: "The draw has already run" };
    }
    if (intent === "redraw" && game.status !== "drawn") {
      return { success: false, message: "Run the initial draw first" };
    }

    const teams = await listDrawMembers(ctx, room._id);
    const rosterError = drawRosterError(teams.length);
    if (rosterError) return { success: false, message: rosterError };

    const memberIds = teams.map((team) => team.userId);
    const oldAssignments = await listAssignments(ctx, room._id);
    if (intent === "redraw") {
      const covered = coveredUserIds(oldAssignments);
      if (memberIds.every((id) => covered.has(id))) {
        return {
          success: false,
          message:
            "No new participants since the last draw — use Reset to reshuffle",
        };
      }
    }

    await commitDraw(ctx, game, memberIds, oldAssignments);
    await cancelPendingDraw(ctx, game);
    return { success: true, message: "Draw complete! 🎁" };
  },
});

export const scheduleDraw = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    scheduledAt: v.number(),
    timeZone: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);
    const game = await getGame(ctx, room._id);
    if (!game || game.status !== "lobby") {
      throw new Error("You can only schedule a draw in the lobby");
    }

    const { scheduledAt } = args;
    const { cutoffAt, timeZone } = validateDrawTime(
      scheduledAt,
      args.timeZone,
      Date.now(),
    );
    const revision = (game.drawScheduleRevision ?? 0) + 1;

    await cancelPendingDraw(ctx, game);
    const jobId: Id<"_scheduled_functions"> = await ctx.scheduler.runAt(
      scheduledAt,
      internal.secretSanta.runScheduledDraw,
      { gameId: game._id, revision },
    );
    await ctx.db.patch(game._id, {
      drawSchedule: { scheduledAt, timeZone, cutoffAt, jobId },
      drawScheduleRevision: revision,
      drawScheduleFailure: undefined,
    });
    return null;
  },
});

export const cancelDrawSchedule = mutation({
  args: { roomCode: v.string(), userToken: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);
    const game = await getGame(ctx, room._id);
    if (game?.status === "lobby") {
      await cancelPendingDraw(ctx, game);
      await ctx.db.patch(game._id, {
        drawSchedule: undefined,
        drawScheduleFailure: undefined,
      });
    }
    return null;
  },
});

export const runScheduledDraw = internalMutation({
  args: { gameId: v.id("santa_room_games"), revision: v.number() },
  returns: v.null(),
  handler: async (ctx, { gameId, revision }) => {
    const game = await ctx.db.get(gameId);
    const schedule = game?.drawSchedule;
    const now = Date.now();
    if (
      !schedule ||
      game.status !== "lobby" ||
      game.drawScheduleRevision !== revision ||
      now < schedule.scheduledAt ||
      !(await ctx.db.get(game.room_id))
    ) {
      return null;
    }

    let message: string | undefined;
    if (now >= schedule.cutoffAt) {
      message =
        "The scheduled draw was skipped because the Christmas cutoff passed.";
    }
    if (!message) {
      const teams = await listDrawMembers(ctx, game.room_id);
      message = drawRosterError(teams.length);
      if (!message) {
        await commitDraw(
          ctx,
          game,
          teams.map((team) => team.userId),
          await listAssignments(ctx, game.room_id),
        );
        return null;
      }
    }

    await ctx.db.patch(gameId, {
      drawSchedule: undefined,
      drawScheduleFailure: { attemptedAt: now, message },
    });
    return null;
  },
});

// Host-only reset back to the lobby; deletes all assignments.
export const resetDraw = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);
    const game = await getGame(ctx, room._id);
    if (!game) throw new Error("Game not initialized");

    const assignments = await ctx.db
      .query("santa_room_assignments")
      .withIndex("by_room", (q) => q.eq("room_id", room._id))
      .collect();
    for (const assignment of assignments) {
      await ctx.db.delete(assignment._id);
    }

    await ctx.db.patch(game._id, { status: "lobby", drawn_at: undefined });
    return null;
  },
});

// Host-only gift budget (min and max). Editable at ANY game status — after
// the draw it still tells each santa how much to spend.
export const setBudget = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    minBudget: v.number(),
    maxBudget: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);

    const budgets = [args.minBudget, args.maxBudget];
    for (const budget of budgets) {
      if (!Number.isFinite(budget)) {
        throw new Error("Budget values can't be negative");
      }
      if (budget < 0) {
        throw new Error("Budget values can't be negative");
      }
      if (budget > MAX_BUDGET_VALUE) {
        throw new Error("Budget values are capped at 100,000,000");
      }
    }
    if (args.minBudget > args.maxBudget) {
      throw new Error("Minimum budget can't be higher than the maximum");
    }

    const game = await getGame(ctx, room._id);
    if (!game) throw new Error("The game hasn't been initialized yet");

    await ctx.db.patch(game._id, {
      min_budget: args.minBudget,
      max_budget: args.maxBudget,
    });
    return null;
  },
});

// Host-only removal of a participant. Kicking after a draw invalidates every
// assignment, so the game drops back to the lobby and must be redrawn.
export const kickParticipant = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    targetUserId: v.id("santa_guests"),
  },
  returns: v.object({
    kicked: v.boolean(),
    draw_reset: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const { room, hostId } = await requireHost(ctx, args);
    if (args.targetUserId === hostId) {
      throw new Error("The host can't be kicked");
    }
    if (args.targetUserId === room.ownerId) {
      throw new Error("The room owner can't be kicked");
    }

    const membership = await getMembership(ctx, room._id, args.targetUserId);
    if (!membership) throw new Error("That user is not a participant");

    const teams = await ctx.db
      .query("santa_room_members")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .take(MAX_PARTICIPANTS);
    if (teams.length - 1 < MIN_PARTICIPANTS) {
      throw new Error(
        `Kicking would drop the room below the ${MIN_PARTICIPANTS}-participant minimum`,
      );
    }

    await ctx.db.delete(membership._id);

    // A drawn game is invalid once someone leaves, so reset it like the
    // host just hit reset.
    let drawReset = false;
    const game = await getGame(ctx, room._id);
    if (game && game.status === "drawn") {
      const assignments = await ctx.db
        .query("santa_room_assignments")
        .withIndex("by_room", (q) => q.eq("room_id", room._id))
        .collect();
      for (const assignment of assignments) {
        await ctx.db.delete(assignment._id);
      }
      await ctx.db.patch(game._id, { status: "lobby", drawn_at: undefined });
      drawReset = true;
    }

    return { kicked: true, draw_reset: drawReset };
  },
});

function validateWishItem(itemText: string, itemLink?: string) {
  const text = itemText.trim();
  const link = itemLink?.trim() || undefined;
  if (!text) throw new Error("Item text is required");
  if (text.length > MAX_ITEM_LENGTH) {
    throw new Error(`Items are limited to ${MAX_ITEM_LENGTH} characters`);
  }
  if (link && !/^https?:\/\/\S+$/.test(link)) {
    throw new Error("Link must be a valid http(s) URL");
  }
  if (link && link.length > MAX_ITEM_LINK_LENGTH) {
    throw new Error(`Links are limited to ${MAX_ITEM_LINK_LENGTH} characters`);
  }
  return { item_text: text, item_link: link };
}

// Adds a gift idea to the caller's own wishlist (length and count capped).
export const addWishItem = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    itemText: v.string(),
    itemLink: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );

    const fields = validateWishItem(args.itemText, args.itemLink);

    const existing = await ctx.db
      .query("santa_room_wishlist_items")
      .withIndex("by_room_and_owner", (q) =>
        q.eq("room_id", room._id).eq("owner_user_id", userId),
      )
      .take(MAX_ITEMS_PER_PERSON);
    if (existing.length >= MAX_ITEMS_PER_PERSON) {
      throw new Error(`You can add up to ${MAX_ITEMS_PER_PERSON} items`);
    }

    await ctx.db.insert("santa_room_wishlist_items", {
      room_id: room._id,
      owner_user_id: userId,
      ...fields,
      created_at: Date.now(),
    });
    return null;
  },
});

export const updateWishItem = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    itemId: v.id("santa_room_wishlist_items"),
    itemText: v.string(),
    itemLink: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );
    const item = await ctx.db.get(args.itemId);
    if (!item || item.room_id !== room._id) throw new Error("Item not found");
    if (item.owner_user_id !== userId) {
      throw new Error("You can only edit your own items");
    }

    const fields = validateWishItem(args.itemText, args.itemLink);
    await ctx.db.patch(item._id, {
      ...fields,
      ...(fields.item_link !== item.item_link && { item_image: undefined }),
    });
    return null;
  },
});

// Removes an item, but only the item's owner may remove it.
export const removeWishItem = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    itemId: v.id("santa_room_wishlist_items"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );

    const item: Doc<"santa_room_wishlist_items"> | null = await ctx.db.get(
      args.itemId,
    );
    if (!item || item.room_id !== room._id) {
      throw new Error("Item not found");
    }
    if (item.owner_user_id !== userId) {
      throw new Error("You can only remove your own items");
    }

    await ctx.db.delete(item._id);
    return null;
  },
});

const wishlistItems = v.array(
  v.object({
    _id: v.id("santa_room_wishlist_items"),
    item_text: v.string(),
    item_link: v.optional(v.string()),
    item_image: v.optional(v.string()),
    created_at: v.number(),
  }),
);

async function listWishlistItems(
  ctx: QueryCtx,
  roomId: Id<"santa_rooms">,
  ownerId: Id<"santa_guests">,
) {
  const items = await ctx.db
    .query("santa_room_wishlist_items")
    .withIndex("by_room_and_owner", (q) =>
      q.eq("room_id", roomId).eq("owner_user_id", ownerId),
    )
    .take(MAX_ITEMS_PER_PERSON);

  return items
    .sort((a, b) => a.created_at - b.created_at)
    .map((item) => ({
      _id: item._id,
      item_text: item.item_text,
      item_link: item.item_link,
      item_image: item.item_image,
      created_at: item.created_at,
    }));
}

export const getMyWishlist = query({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
  },
  returns: wishlistItems,
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );

    return listWishlistItems(ctx, room._id, userId);
  },
});

export const getParticipantWishlist = query({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    targetUserId: v.id("santa_guests"),
  },
  returns: v.union(wishlistItems, v.null()),
  handler: async (ctx, args) => {
    const { room } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );
    const target = await getMembership(ctx, room._id, args.targetUserId);
    if (!target) return null;

    return listWishlistItems(ctx, room._id, args.targetUserId);
  },
});

// Finds the caller's recipient without exposing other assignments.
export const getWishlistOfRecipient = query({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
  },
  returns: wishlistItems,
  handler: async (ctx, args) => {
    const { room, userId } = await requireRoomMember(
      ctx,
      args.roomCode,
      args.userToken,
    );

    const assignment = await ctx.db
      .query("santa_room_assignments")
      .withIndex("by_room_and_santa", (q) =>
        q.eq("room_id", room._id).eq("santa_user_id", userId),
      )
      .unique();
    if (!assignment) {
      throw new Error("You have no recipient yet");
    }

    return listWishlistItems(ctx, room._id, assignment.recipient_user_id);
  },
});

// A date-only value keeps the exchange day consistent across time zones.
export const setExchangeDate = mutation({
  args: {
    roomCode: v.string(),
    userToken: v.string(),
    exchangeDate: v.union(v.string(), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room } = await requireHost(ctx, args);
    if (args.exchangeDate !== null) {
      const date = new Date(`${args.exchangeDate}T00:00:00.000Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(args.exchangeDate) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== args.exchangeDate
      ) {
        throw new Error("Choose a valid exchange date");
      }
    }
    await ctx.db.patch(room._id, {
      exchangeDate: args.exchangeDate ?? undefined,
    });
    return null;
  },
});
