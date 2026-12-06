import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import type { ToolDefinition } from "@/lib/connectors/query/contract";
import type { TableBinding } from "@/lib/connectors/query/postgres-bindings";

import { user } from "./auth";
import { connections } from "./connections";

export const connectorTools = pgTable(
  "connector_tools",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    connectionId: text("connection_id").references(() => connections.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("connector_tools_connection_idx").on(table.connectionId)],
);

export const connectorToolRevisions = pgTable(
  "connector_tool_revisions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    toolId: text("tool_id")
      .notNull()
      .references(() => connectorTools.id),
    definition: jsonb("definition").$type<ToolDefinition>().notNull(),
    bindings: jsonb("bindings").$type<TableBinding[]>().notNull(),
    targetHash: text("target_hash").notNull(),
    testedAt: timestamp("tested_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("connector_tool_revisions_tool_idx").on(
      table.toolId,
      table.createdAt,
    ),
  ],
);
