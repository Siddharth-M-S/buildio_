import { sql } from "drizzle-orm";
import { jsonb, text, timestamp, pgTable, index } from "drizzle-orm/pg-core";

import type { ChatAttachment, ChatDocumentSource } from "@/api/chat/types";

import { chatThreads } from "./threads";

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    threadId: text("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    agentConfigHash: text("agent_config_hash"),
    attachments: jsonb("attachments")
      .$type<ChatAttachment[]>()
      .notNull()
      .default([]),
    sources: jsonb("sources").$type<ChatDocumentSource[]>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull()
      .$onUpdateFn(() => sql`now()`),
  },
  (table) => [
    index("chat_messages_thread_idx").on(table.threadId),
    index("chat_messages_thread_created_at_idx").on(
      table.threadId,
      table.createdAt,
    ),
  ],
);
