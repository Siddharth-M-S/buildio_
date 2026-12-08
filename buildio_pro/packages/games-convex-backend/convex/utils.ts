import { getAuthUserId } from "@convex-dev/auth/server";

import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import type { roomTables, RoomApp } from "./lib/roomApp";

export async function isRoomMember(
  ctx: QueryCtx,
  roomId: Id<"poker_rooms">,
  userId: Id<"poker_guests">,
) {
  const membership = await ctx.db
    .query("poker_room_members")
    .withIndex("by_room_and_user", (q) =>
      q.eq("roomId", roomId).eq("userId", userId),
    )
    .first();
  return membership !== null;
}

type GuestTable = (typeof roomTables)[RoomApp]["guests"];

export async function getUserFromToken<Table extends GuestTable>(
  ctx: QueryCtx,
  table: Table,
  token: string,
) {
  const authUserId =
    table === "santa_guests" ? await getAuthUserId<"santa_guests">(ctx) : null;
  const user = authUserId
    ? await ctx.db.get(authUserId)
    : await ctx.db
        .query(table as GuestTable)
        .withIndex("by_user_token", (q) => q.eq("user_token", token))
        .unique();
  if (!user || (!authUserId && "authProvider" in user && user.authProvider)) {
    return {
      success: false as const,
      message: "User not found.",
      isFound: false as const,
    };
  }
  return {
    success: true as const,
    id: user._id as Id<Table>,
    username: user.username,
    emoji: user.emoji,
    role: user.role,
    message: "User found.",
    isFound: true as const,
  };
}
