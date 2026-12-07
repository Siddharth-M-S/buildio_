import type { WithoutSystemFields } from "convex/server";
import { v } from "convex/values";

import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  findMembership,
  findRoom,
  insertMembership,
  guestId,
  memberId,
  requireRoomAppsReady,
  roomApp,
  roomId,
  roomTables,
} from "./lib/roomApp";
import { getUserFromToken } from "./utils";

const roomArgs = { app: roomApp, roomCode: v.string() };
const userArgs = { app: roomApp, userToken: v.string() };
const membershipArgs = { ...roomArgs, userToken: v.string() };

const result = { success: v.boolean(), message: v.string() };
const roomSummary = {
  _id: roomId,
  room_name: v.string(),
  room_code: v.string(),
  created_at: v.number(),
};

function summarizeRoom(room: {
  _id: typeof roomId.type;
  room_name: string;
  room_code: string;
  created_at: number;
}) {
  return {
    _id: room._id,
    room_name: room.room_name,
    room_code: room.room_code,
    created_at: room.created_at,
  };
}

export const checkRoomExists = query({
  args: roomArgs,
  returns: v.object(result),
  handler: async (ctx, args) => {
    requireRoomAppsReady();
    const room = await findRoom(ctx, args.app, args.roomCode);
    return room
      ? { success: true, message: "Room exists" }
      : { success: false, message: "Room not found" };
  },
});

export const createRoom = mutation({
  args: { ...userArgs, roomName: v.string() },
  returns: v.object({
    ...result,
    roomId: v.optional(roomId),
    roomCode: v.optional(v.string()),
    teamId: v.optional(memberId),
  }),
  handler: async (ctx, args) => {
    const tables = roomTables[args.app];
    const user = await getUserFromToken(ctx, tables.guests, args.userToken);
    if (!user.success) return { success: false, message: user.message };

    const roomName = args.roomName.trim();
    if (!roomName || roomName.length > 100) {
      return {
        success: false,
        message: "Enter a room name up to 100 characters.",
      };
    }

    let code: string;
    do {
      code =
        args.app === "scribble"
          ? globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()
          : Math.floor(Math.random() * 36 ** 6)
              .toString(36)
              .padStart(6, "0")
              .toUpperCase();
    } while (await findRoom(ctx, args.app, code));

    const now = Date.now();
    const id = await ctx.db.insert(tables.rooms, {
      room_name: roomName,
      room_code: code,
      created_at: now,
      ownerId: user.id,
    } as WithoutSystemFields<Doc<typeof tables.rooms>>);
    const teamId = await insertMembership(ctx, args.app, id, user.id, now);

    return {
      success: true,
      message: "Room created successfully",
      roomId: id,
      roomCode: code,
      teamId,
    };
  },
});

export const getUserRooms = query({
  args: userArgs,
  returns: v.object({ ...result, rooms: v.array(v.object(roomSummary)) }),
  handler: async (ctx, args) => {
    const tables = roomTables[args.app];
    const user = await getUserFromToken(ctx, tables.guests, args.userToken);
    if (!user.success) {
      return { success: false, message: user.message, rooms: [] };
    }

    const rooms = [];
    for await (const room of ctx.db
      .query(tables.rooms)
      .withIndex("by_owner_and_created_at", (q) => q.eq("ownerId", user.id))) {
      rooms.push(summarizeRoom(room));
    }
    return {
      success: true,
      message: "Rooms found",
      rooms,
    };
  },
});

export const joinRoom = mutation({
  args: membershipArgs,
  returns: v.object({ ...result, teamId: v.optional(memberId) }),
  handler: async (ctx, args) => {
    const tables = roomTables[args.app];
    const user = await getUserFromToken(ctx, tables.guests, args.userToken);
    if (!user.success) return { success: false, message: user.message };

    const room =
      args.app === "scribble"
        ? null
        : await findRoom(ctx, args.app, args.roomCode);
    if (!room) return { success: false, message: "Room not found" };

    const membership = await findMembership(ctx, args.app, room._id, user.id);
    if (membership) {
      return {
        success: true,
        message: "Already a member of the room",
        teamId: membership._id,
      };
    }

    const teamId = await insertMembership(
      ctx,
      args.app,
      room._id,
      user.id,
      Date.now(),
    );
    return { success: true, message: "Successfully joined the room", teamId };
  },
});

export const listJoinedRooms = query({
  args: userArgs,
  returns: v.object({ ...result, rooms: v.array(v.object(roomSummary)) }),
  handler: async (ctx, args) => {
    const tables = roomTables[args.app];
    const user = await getUserFromToken(ctx, tables.guests, args.userToken);
    if (!user.success) {
      return { success: false, message: user.message, rooms: [] };
    }

    const rooms = [];
    for await (const membership of ctx.db
      .query(tables.members)
      .withIndex("by_user_and_created_at", (q) => q.eq("userId", user.id))) {
      const room = await ctx.db.get(membership.roomId);
      if (room && room.ownerId !== user.id) rooms.push(summarizeRoom(room));
    }
    return {
      success: true,
      message: "Joined rooms retrieved successfully",
      rooms,
    };
  },
});

export const getRoomDetails = query({
  args: membershipArgs,
  returns: v.object({
    ...result,
    room: v.optional(v.object({ ...roomSummary, ownerId: guestId })),
    owner: v.optional(
      v.object({
        id: guestId,
        username: v.string(),
        created_at: v.number(),
        last_active: v.optional(v.number()),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const tables = roomTables[args.app];
    const user = await getUserFromToken(ctx, tables.guests, args.userToken);
    if (!user.success) return { success: false, message: user.message };

    const room = await findRoom(ctx, args.app, args.roomCode);
    if (!room) return { success: false, message: "Room not found" };

    const membership = await findMembership(ctx, args.app, room._id, user.id);
    if (!membership) {
      return {
        success: false,
        message: "User not authorized to view room details",
      };
    }

    const owner = await ctx.db.get(room.ownerId);
    return {
      success: true,
      message: "Room details retrieved successfully",
      room: { ...summarizeRoom(room), ownerId: room.ownerId },
      owner: owner
        ? {
            id: owner._id,
            username: owner.username,
            created_at: owner.created_at,
            last_active: owner.last_active,
          }
        : undefined,
    };
  },
});
