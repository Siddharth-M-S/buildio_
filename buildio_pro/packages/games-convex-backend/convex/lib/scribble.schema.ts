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
  })
    .index("by_room_code", ["room_code"])
    .index("by_owner_and_created_at", ["ownerId", "created_at"]),

  scribble_room_members: defineTable({
    roomId: v.id("scribble_rooms"),
    userId: v.id("scribble_guests"),
    created_at: v.number(),
    scribbleSeenAt: v.optional(v.number()),
  })
    .index("by_user_and_created_at", ["userId", "created_at"])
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
  scribble_strokes: defineTable({
    roomId: v.id("scribble_rooms"),
    playerId: v.id("scribble_guests"),
    strokeId: v.string(), // client-generated stroke id, used for upserts
    tool: v.string(), // "pen" | "eraser"
    points: v.array(v.number()), // flat [x0, y0, x1, y1, ...]
    strokeWidth: v.number(),
    strokeColor: v.string(),
    isComplete: v.boolean(), // false while drawing, true when mouse up
    canvasId: v.optional(v.string()),
    // timestamps to allow cleanup of stale canvases
    created_at: v.optional(v.number()),
    updated_at: v.optional(v.number()),
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_stroke", ["roomId", "strokeId"])
    .index("by_room_and_canvas", ["roomId", "canvasId"])
    .index("by_room_and_canvas_and_stroke", ["roomId", "canvasId", "strokeId"])
    .index("by_created_at", ["created_at"]),

  scribble_room_settings: defineTable({
    roomId: v.id("scribble_rooms"),
    rounds: v.number(),
    timer: v.number(), // seconds per turn
    list_of_words: v.array(v.string()),
    word_filters: v.optional(v.array(v.string())),
    score: v.record(v.string(), v.number()), // userId -> score
    created_at: v.number(),
  }).index("by_room", ["roomId"]),

  scribble_room_matches: defineTable({
    roomId: v.id("scribble_rooms"),
    phase: v.union(
      v.literal("drawing"),
      v.literal("reveal"),
      v.literal("finished"),
    ),
    players: v.array(
      v.object({ id: v.id("scribble_guests"), name: v.string() }),
    ),
    scores: v.record(v.id("scribble_guests"), v.number()),
    guessed: v.array(v.id("scribble_guests")),
    prompts: v.array(v.string()),
    rounds: v.number(),
    turnIndex: v.number(),
    turnTimeMs: v.number(),
    endsAt: v.number(),
    canvasId: v.string(),
    strokeCount: v.number(),
  }).index("by_room", ["roomId"]),
};
