import { defineTable } from "convex/server";
import { v } from "convex/values";

import { guestProfileFields } from "./guestProfile.schema";
import { santaChatReaction } from "./santaChatReaction";

const chatActivity = v.object({ latest: v.number(), seen: v.number() });

export const santaTables = {
  santa_guests: defineTable({
    username: v.string(),
    user_token: v.string(),
    authProvider: v.optional(v.literal("google")),
    created_at: v.number(),
    last_active: v.optional(v.number()),
    ...guestProfileFields,
  }).index("by_user_token", ["user_token"]),

  santa_rooms: defineTable({
    room_name: v.string(),
    room_code: v.string(),
    created_at: v.number(),
    ownerId: v.id("santa_guests"),
    santaHostId: v.optional(v.id("santa_guests")),
    santaRevealVersion: v.optional(v.number()),
    exchangeDate: v.optional(v.string()),
  })
    .index("by_room_code", ["room_code"])
    .index("by_owner_and_created_at", ["ownerId", "created_at"]),

  santa_room_members: defineTable({
    roomId: v.id("santa_rooms"),
    userId: v.id("santa_guests"),
    created_at: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user_and_created_at", ["userId", "created_at"])
    .index("by_room_and_user", ["roomId", "userId"]),
  santa_room_games: defineTable({
    room_id: v.id("santa_rooms"),
    status: v.union(v.literal("lobby"), v.literal("drawn")),
    drawn_at: v.optional(v.number()),
    drawSchedule: v.optional(
      v.object({
        scheduledAt: v.number(),
        timeZone: v.string(),
        cutoffAt: v.number(),
        jobId: v.id("_scheduled_functions"),
      }),
    ),
    drawScheduleRevision: v.optional(v.number()),
    drawScheduleFailure: v.optional(
      v.object({ attemptedAt: v.number(), message: v.string() }),
    ),
    min_budget: v.optional(v.number()), // suggested minimum gift spend
    max_budget: v.optional(v.number()), // suggested maximum gift spend
    created_at: v.number(),
  })
    .index("by_room", ["room_id"])
    .index("by_created_at", ["created_at"]),

  santa_room_assignments: defineTable({
    room_id: v.id("santa_rooms"),
    santa_user_id: v.id("santa_guests"),
    recipient_user_id: v.id("santa_guests"),
    reveal_version: v.optional(v.number()),
    created_at: v.number(),
    chat_messages: v.optional(chatActivity),
    chat_reactions: v.optional(chatActivity),
  })
    .index("by_room", ["room_id"])
    .index("by_room_and_santa", ["room_id", "santa_user_id"])
    .index("by_room_and_recipient", ["room_id", "recipient_user_id"])
    .index("by_created_at", ["created_at"]),

  santa_room_messages: defineTable({
    from_santa: v.optional(v.boolean()),
    assignment_id: v.id("santa_room_assignments"),
    message: v.string(),
    created_at: v.number(),
    reaction: v.optional(santaChatReaction),
  })
    .index("by_assignment_and_created_at", ["assignment_id", "created_at"])
    .index("by_created_at", ["created_at"]),

  santa_room_wishlist_items: defineTable({
    room_id: v.id("santa_rooms"),
    owner_user_id: v.id("santa_guests"),
    item_text: v.string(),
    item_link: v.optional(v.string()),
    item_image: v.optional(v.string()),
    created_at: v.number(),
  })
    .index("by_room", ["room_id"])
    .index("by_room_and_owner", ["room_id", "owner_user_id"])
    .index("by_created_at", ["created_at"]),
};
