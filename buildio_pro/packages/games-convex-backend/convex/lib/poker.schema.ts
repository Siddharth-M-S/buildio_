import { defineTable } from "convex/server";
import { v } from "convex/values";

import { guestProfileFields } from "./guestProfile.schema";

export const pokerTables = {
  poker_guests: defineTable({
    username: v.string(),
    user_token: v.string(),
    created_at: v.number(),
    last_active: v.optional(v.number()),
    ...guestProfileFields,
  }).index("by_user_token", ["user_token"]),

  poker_rooms: defineTable({
    room_name: v.string(),
    room_code: v.string(),
    created_at: v.number(),
    ownerId: v.id("poker_guests"),
    startCooldownUntil: v.optional(v.number()),
  })
    .index("by_room_code", ["room_code"])
    .index("by_owner", ["ownerId"]),

  poker_room_members: defineTable({
    roomId: v.id("poker_rooms"),
    userId: v.id("poker_guests"),
    created_at: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"])
    .index("by_room_and_user", ["roomId", "userId"]),
};
