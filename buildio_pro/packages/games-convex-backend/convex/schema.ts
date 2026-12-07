import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { pokerTables } from "./lib/poker.schema";
import { santaTables } from "./lib/santa.schema";
import { scribbleTables } from "./lib/scribble.schema";

export default defineSchema({
  ...pokerTables,
  ...scribbleTables,
  ...santaTables,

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
});
