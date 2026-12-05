import { sql } from "drizzle-orm";
import {
  text,
  timestamp,
  integer,
  pgTable,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { workspaces } from "./workspaces";

export const topics = pgTable(
  "topics",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    /** Cascade batch tag: set when the topic (and its tree) is deleted */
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
    index("topics_workspace_idx").on(table.workspaceId),
    uniqueIndex("topics_slug_idx")
      .on(table.workspaceId, table.slug)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);
