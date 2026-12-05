import { defineTable } from "convex/server";
import { v } from "convex/values";

import { guestProfileFields } from "./guestProfile.schema";

export const scribbleTables = {
  scribble_guests: defineTable({
    username: v.string(),
    user_token: v.string(),
    created_at: v.number(),
    last_active: v.optional(v.number()),
    ...guestProfileFields,
  }).index("by_user_token", ["user_token"]),

  scribble_rooms: defineTable({
    room_name: v.string(),
    room_code: v.string(),
    created_at: v.number(),
    ownerId: v.id("scribble_guests"),
    scribbleHostId: v.optional(v.id("scribble_guests")),
  }).index("by_room_code", ["room_code"]),

  scribble_room_members: defineTable({
    roomId: v.id("scribble_rooms"),
    userId: v.id("scribble_guests"),
    created_at: v.number(),
    scribbleSeenAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_room_and_user", ["roomId", "userId"])
    .index("by_room_and_scribble_seen_at", ["roomId", "scribbleSeenAt"]),

  scribble_messages: defineTable({
    roomId: v.id("scribble_rooms"),
    userId: v.id("scribble_guests"),
    message: v.string(),
    isGuess: v.optional(v.boolean()),
    created_at: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_user_and_created_at", [
      "roomId",
      "userId",
      "created_at",
    ])
    .index("by_created_at", ["created_at"]),
};
