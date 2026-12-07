import type { WithoutSystemFields } from "convex/server";
import { v } from "convex/values";

import type { Doc } from "../_generated/dataModel";
import { env, type MutationCtx, type QueryCtx } from "../_generated/server";

export const roomApp = v.union(
  v.literal("poker"),
  v.literal("scribble"),
  v.literal("santa"),
);
export type RoomApp = typeof roomApp.type;

export const roomTables = {
  poker: {
    guests: "poker_guests",
    rooms: "poker_rooms",
    members: "poker_room_members",
  },
  scribble: {
    guests: "scribble_guests",
    rooms: "scribble_rooms",
    members: "scribble_room_members",
  },
  santa: {
    guests: "santa_guests",
    rooms: "santa_rooms",
    members: "santa_room_members",
  },
} as const;

export const guestId = v.union(
  v.id("poker_guests"),
  v.id("scribble_guests"),
  v.id("santa_guests"),
);
export const roomId = v.union(
  v.id("poker_rooms"),
  v.id("scribble_rooms"),
  v.id("santa_rooms"),
);
export const memberId = v.union(
  v.id("poker_room_members"),
  v.id("scribble_room_members"),
  v.id("santa_room_members"),
);

export function roomMigrationInProgress() {
  return env.GAMES_ROOM_MIGRATION_IN_PROGRESS === "1";
}

export function requireRoomAppsReady() {
  if (roomMigrationInProgress()) {
    throw new Error("Rooms are temporarily unavailable for maintenance.");
  }
}

export function findRoom(ctx: QueryCtx, app: RoomApp, code: string) {
  return ctx.db
    .query(roomTables[app].rooms)
    .withIndex("by_room_code", (q) =>
      q.eq("room_code", app === "scribble" ? code.trim().toUpperCase() : code),
    )
    .unique();
}

export function findMembership(
  ctx: QueryCtx,
  app: RoomApp,
  room: typeof roomId.type,
  user: typeof guestId.type,
) {
  return ctx.db
    .query(roomTables[app].members)
    .withIndex("by_room_and_user", (q) =>
      q.eq("roomId", room).eq("userId", user),
    )
    .first();
}

export function insertMembership(
  ctx: MutationCtx,
  app: RoomApp,
  room: typeof roomId.type,
  user: typeof guestId.type,
  created_at: number,
) {
  const tables = roomTables[app];
  if (
    !ctx.db.normalizeId(tables.rooms, room) ||
    !ctx.db.normalizeId(tables.guests, user)
  ) {
    throw new Error("Room and guest must belong to the same app");
  }

  // Convex validates these IDs against the selected membership table's schema.
  return ctx.db.insert(tables.members, {
    roomId: room,
    userId: user,
    created_at,
  } as WithoutSystemFields<Doc<typeof tables.members>>);
}
