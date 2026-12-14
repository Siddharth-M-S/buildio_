import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { guestProfileFields } from "./lib/guestProfile.schema";
import { pokerTables } from "./lib/poker.schema";
import { santaTables } from "./lib/santa.schema";
import { scribbleTables } from "./lib/scribble.schema";

export default defineSchema({
  users: defineTable({
    username: v.string(),
    user_token: v.string(),
    created_at: v.number(),
    last_active: v.optional(v.number()),
    ...guestProfileFields,
  }).index("by_user_token", ["user_token"]),

  rooms: defineTable({
    room_name: v.string(),
    room_code: v.string(),
    created_at: v.number(),
    ownerId: v.id("users"), // replaces inference from teams
    game: v.optional(v.literal("scribble")),
    scribbleHostId: v.optional(v.id("users")),
    santaHostId: v.optional(v.id("users")),
    santaRevealVersion: v.optional(v.number()),
    // Room-wide pause after a game ends, so an accidental double-click on
    // "Stop" cannot immediately start the next game.
    startCooldownUntil: v.optional(v.number()),
  })
    .index("by_room_code", ["room_code"])
    .index("by_owner", ["ownerId"]),

  teams: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
    created_at: v.number(),
    scribbleSeenAt: v.optional(v.number()),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"])
    .index("by_room_and_scribble_seen_at", ["roomId", "scribbleSeenAt"])
    .index("by_room_and_user", ["roomId", "userId"]),

  ...pokerTables,

  team_reactions: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
    reaction: v.string(), // e.g., "like", "dislike", "heart"
    created_at: v.optional(v.number()), // set on insert; used by cleanup cutoffs
  })
    .index("by_room_and_user", ["roomId", "userId"])
    .index("by_room", ["roomId"])
    .index("by_created_at", ["created_at"]),

  stories: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    status: v.union(v.literal("started"), v.literal("completed")),
    roomId: v.id("rooms"),
    created_at: v.number(),
    created_by: v.id("users"),
  })
    .index("by_room", ["roomId"])
    .index("by_room_status", ["roomId", "status"])
    .index("by_status", ["status"])
    .index("created_at", ["created_at"]),

  storyPoints: defineTable({
    userId: v.id("users"),
    storyId: v.id("stories"),
    story_point: v.optional(v.union(v.number(), v.string())), // flexible card deck
    created_at: v.number(),
  })
    .index("by_story", ["storyId"])
    .index("by_user", ["userId"])
    .index("by_story_and_user", ["storyId", "userId"]),

  chats: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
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

  ...scribbleTables,

  // One document per stroke. Concurrent drawers upsert their own strokes by
  // id, so nobody's save can clobber another player's drawing.
  scribble_lines: defineTable({
    roomId: v.id("rooms"),
    playerId: v.id("users"),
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

  scribble_games: defineTable({
    room_code: v.string(),
    rounds: v.number(),
    timer: v.number(), // seconds per turn
    list_of_words: v.array(v.string()),
    word_filters: v.optional(v.array(v.string())),
    score: v.record(v.string(), v.number()), // userId -> score
    created_at: v.number(),
  }).index("by_room_code", ["room_code"]),

  scribble_matches: defineTable({
    roomId: v.id("rooms"),
    phase: v.union(
      v.literal("drawing"),
      v.literal("reveal"),
      v.literal("finished"),
    ),
    players: v.array(v.object({ id: v.id("users"), name: v.string() })),
    scores: v.record(v.id("users"), v.number()),
    guessed: v.array(v.id("users")),
    prompts: v.array(v.string()),
    rounds: v.number(),
    turnIndex: v.number(),
    turnTimeMs: v.number(),
    endsAt: v.number(),
    canvasId: v.string(),
    strokeCount: v.number(),
  }).index("by_room", ["roomId"]),

  // Group expense splitting (bill-splitter app)
  bill_groups: defineTable({
    name: v.string(),
    currency: v.string(), // currency symbol, e.g. "$" or "€"
    created_at: v.number(),
  }).index("by_created_at", ["created_at"]),

  bill_members: defineTable({
    groupId: v.id("bill_groups"),
    name: v.string(),
    payment_details: v.optional(v.string()),
    created_at: v.number(),
  }).index("by_group", ["groupId"]),

  bill_expenses: defineTable({
    groupId: v.id("bill_groups"),
    description: v.string(),
    amount_cents: v.number(), // integer cents to avoid float drift
    payer_id: v.id("bill_members"),
    participant_ids: v.array(v.id("bill_members")), // who shares this expense
    created_at: v.number(),
    deleted_at: v.optional(v.number()),
  })
    .index("by_group", ["groupId"])
    .index("by_group_and_deleted_at", ["groupId", "deleted_at"])
    .index("by_payer", ["payer_id"]),

  bill_payments: defineTable({
    groupId: v.id("bill_groups"),
    from_id: v.id("bill_members"),
    to_id: v.id("bill_members"),
    amount_cents: v.number(),
    created_at: v.number(),
    voided_at: v.optional(v.number()),
  }).index("by_group", ["groupId"]),

  ...santaTables,

  // Secret Santa game (one doc per room)
  santa_games: defineTable({
    room_id: v.id("rooms"),
    status: v.union(v.literal("lobby"), v.literal("drawn")),
    drawn_at: v.optional(v.number()),
    draw_reset_at: v.optional(v.number()),
    last_chat_at: v.optional(v.number()),
    exchange_date: v.optional(v.string()),
    min_budget: v.optional(v.number()), // suggested minimum gift spend
    max_budget: v.optional(v.number()), // suggested maximum gift spend
    created_at: v.number(),
  })
    .index("by_room", ["room_id"])
    .index("by_created_at", ["created_at"]),

  // One doc per santa -> recipient pair, regenerated on every draw
  santa_assignments: defineTable({
    room_id: v.id("rooms"),
    santa_user_id: v.id("users"),
    recipient_user_id: v.id("users"),
    reveal_version: v.optional(v.number()),
    viewed_at: v.optional(v.number()),
    created_at: v.number(),
  })
    .index("by_room", ["room_id"])
    .index("by_room_and_santa", ["room_id", "santa_user_id"])
    .index("by_room_and_recipient", ["room_id", "recipient_user_id"])
    .index("by_created_at", ["created_at"]),

  santa_chat: defineTable({
    assignmentId: v.id("santa_assignments"),
    senderRole: v.union(v.literal("santa"), v.literal("recipient")),
    text: v.string(),
    created_at: v.number(),
  }).index("by_assignment", ["assignmentId"]).index("by_created_at", ["created_at"]),

  santa_google_accounts: defineTable({
    subject: v.string(),
    userId: v.id("users"),
  }).index("by_subject", ["subject"]).index("by_user", ["userId"]),

  santa_email_accounts: defineTable({
    email: v.string(),
    userId: v.id("users"),
  }).index("by_email", ["email"]).index("by_user", ["userId"]),

  santa_email_codes: defineTable({
    challengeId: v.string(),
    email: v.string(),
    digest: v.string(),
    userId: v.optional(v.id("users")),
    createdAt: v.number(),
    deliveryFailedAt: v.optional(v.number()),
    attempts: v.number(),
    used: v.boolean(),
  }).index("by_challenge", ["challengeId"])
    .index("by_email", ["email", "createdAt"])
    .index("by_created_at", ["createdAt"]),

  // Gift ideas added by a participant for their own wishlist
  santa_wishlist_items: defineTable({
    room_id: v.id("rooms"),
    owner_user_id: v.id("users"),
    item_text: v.string(),
    item_link: v.optional(v.string()),
    item_image: v.optional(v.string()),
    created_at: v.number(),
  })
    .index("by_room", ["room_id"])
    .index("by_room_and_owner", ["room_id", "owner_user_id"])
    .index("by_created_at", ["created_at"]),

  scribble_game_state: defineTable({
    room_code: v.string(),
    status: v.union(
      v.literal("waiting"),
      v.literal("playing"),
      v.literal("finished"),
    ),
    currentTurn: v.number(), // 1 to totalTurns
    totalTurns: v.number(), // rounds × number of users
    currentWord: v.string(), // Current word to draw
    turnStartTime: v.number(), // Timestamp when current turn started
    turnDuration: v.number(), // Seconds per turn (from settings.timer)
    created_at: v.number(),
    updated_at: v.number(),
  }).index("by_room_code", ["room_code"]),
});
