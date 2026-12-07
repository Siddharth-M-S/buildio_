import { Presence } from "@convex-dev/presence";
import { v } from "convex/values";

import { components } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { findMembership, findRoom, roomTables } from "./lib/roomApp";
import { getUserFromToken } from "./utils";

export const presence = new Presence(components.presence);

export const heartbeat = mutation({
  args: {
    roomId: v.string(),
    userId: v.string(),
    sessionId: v.string(),
    interval: v.number(),
  },
  returns: v.object({
    roomToken: v.string(),
    sessionToken: v.string(),
  }),
  handler: async (ctx, { roomId, userId, sessionId, interval }) => {
    const [app, code] = roomId.split(":");
    if ((app !== "poker" && app !== "scribble" && app !== "santa") || !code) {
      throw new Error("Room not found");
    }

    // The presence hook sends the guest token in its userId argument.
    const user = await getUserFromToken(ctx, roomTables[app].guests, userId);
    const room = await findRoom(ctx, app, code);
    if (
      !user.success ||
      !room ||
      !(await findMembership(ctx, app, room._id, user.id))
    ) {
      throw new Error("Join the room before connecting to presence.");
    }

    // The hook's session ID also includes its userId argument. Store a digest
    // so the guest credential never reaches the presence component.
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(sessionId),
    );
    const safeSessionId = Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return presence.heartbeat(ctx, room._id, user.id, safeSessionId, interval);
  },
});

export const list = query({
  args: { roomToken: v.string() },
  returns: v.array(
    v.object({
      userId: v.string(),
      online: v.boolean(),
      lastDisconnected: v.number(),
      name: v.string(),
      emoji: v.optional(v.string()),
      role: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, { roomToken }) => {
    // Secret Santa rooms support up to 500 participants.
    const peeps = await presence.list(ctx, roomToken, 500);

    // Per-user reads here are required to resolve display names; the
    // @convex-dev/presence React hook only re-subscribes on join/leave,
    // not on every heartbeat.
    const peepsWithNames = await Promise.all(
      peeps.map(async (p) => {
        if (!p.userId) {
          return null;
        }

        const guestId =
          ctx.db.normalizeId("poker_guests", p.userId) ??
          ctx.db.normalizeId("scribble_guests", p.userId) ??
          ctx.db.normalizeId("santa_guests", p.userId);
        const user = guestId && (await ctx.db.get(guestId));
        if (!user) {
          return null;
        }

        return {
          userId: p.userId,
          online: p.online,
          lastDisconnected: p.lastDisconnected,
          name: user.username ?? "Unknown",
          ...(user.emoji ? { emoji: user.emoji } : {}),
          ...(user.role ? { role: user.role } : {}),
        };
      }),
    );

    return peepsWithNames.filter((p) => p !== null);
  },
});

export const disconnect = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, { sessionToken }) => {
    // Can't check auth here because it's called over http from sendBeacon.
    return await presence.disconnect(ctx, sessionToken);
  },
});
