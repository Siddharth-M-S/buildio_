import { sql } from "drizzle-orm";
import {
  text,
  timestamp,
  boolean,
  integer,
  pgTable,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { workspaces } from "./workspaces";

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] })
      .notNull()
      .default("member"),
    /** The active workspace for this user. Only one membership per user is active. */
    isActive: boolean("is_active").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .default(sql`now()`)
      .notNull()
      .$onUpdateFn(() => sql`now()`),
  },
  (table) => [
    index("workspace_members_user_idx").on(table.userId),
    index("workspace_members_workspace_idx").on(
      table.workspaceId,
    ),
    uniqueIndex("workspace_members_user_workspace_uq").on(
      table.userId,
      table.workspaceId,
    ),
  ],
);
