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
    .index("by_owner_and_created_at", ["ownerId", "created_at"]),

  poker_room_members: defineTable({
    roomId: v.id("poker_rooms"),
    userId: v.id("poker_guests"),
    created_at: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user_and_created_at", ["userId", "created_at"])
    .index("by_room_and_user", ["roomId", "userId"]),
  poker_reactions: defineTable({
    roomId: v.id("poker_rooms"),
    userId: v.id("poker_guests"),
    reaction: v.string(), // e.g., "like", "dislike", "heart"
    created_at: v.optional(v.number()), // set on insert; used by cleanup cutoffs
  })
    .index("by_room_and_user", ["roomId", "userId"])
    .index("by_room", ["roomId"])
    .index("by_created_at", ["created_at"]),

  poker_stories: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    status: v.union(v.literal("started"), v.literal("completed")),
    roomId: v.id("poker_rooms"),
    created_at: v.number(),
    created_by: v.id("poker_guests"),
  })
    .index("by_room", ["roomId"])
    .index("by_room_status", ["roomId", "status"])
    .index("by_status", ["status"])
    .index("created_at", ["created_at"]),

  poker_story_points: defineTable({
    userId: v.id("poker_guests"),
    storyId: v.id("poker_stories"),
    story_point: v.optional(v.union(v.number(), v.string())), // flexible card deck
    created_at: v.number(),
  })
    .index("by_story", ["storyId"])
    .index("by_user", ["userId"])
    .index("by_story_and_user", ["storyId", "userId"]),
};
