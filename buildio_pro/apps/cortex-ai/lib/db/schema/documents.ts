import { sql } from "drizzle-orm";
import { text, timestamp, boolean, pgTable, index } from "drizzle-orm/pg-core";

import { folders } from "./folders";
import { topics } from "./topics";
import { workspaces } from "./workspaces";

export const documents = pgTable(
  "documents",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    filename: text("filename").notNull(),
    filepath: text("filepath").notNull(),
    fileHash: text("file_hash").notNull(),
    ingested: boolean("ingested").default(false).notNull(),
    /** Last ingestion failure message; cleared on a successful ingest */
    lastIngestError: text("last_ingest_error"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    /** Cascade batch tag: set when this row is deleted (alone or with a container) */
    deletedBatchId: text("deleted_batch_id"),
    topicId: text("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    folderId: text("folder_id").references(() => folders.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull()
      .$onUpdateFn(() => sql`now()`),
  },
  (table) => [
    index("documents_workspace_idx").on(table.workspaceId),
    index("documents_topic_idx").on(table.topicId),
    index("documents_folder_idx").on(table.folderId),
  ],
);
