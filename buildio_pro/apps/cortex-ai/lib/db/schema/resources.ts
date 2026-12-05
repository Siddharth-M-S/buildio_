import { sql } from "drizzle-orm";
import { text, timestamp, pgTable, index } from "drizzle-orm/pg-core";

import { documents } from "./documents";
import { workspaces } from "./workspaces";

export const resources = pgTable(
  "resources",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    /** Cascade batch tag: set when deleted alone or with its document */
    deletedBatchId: text("deleted_batch_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull()
      .$onUpdateFn(() => sql`now()`),
  },
  (table) => [
    index("resources_workspace_idx").on(table.workspaceId),
    index("resources_document_idx").on(table.documentId),
  ],
);
