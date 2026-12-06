import { and, eq, inArray } from "drizzle-orm";

import { getPostgresConnector } from "@/lib/connectors/description-metadata";
import { db } from "@/lib/db";
import { connectorTables } from "@/lib/db/schema/connector-schema";
import { getActiveWorkspace, getWorkspaceMembership } from "@/lib/workspaces";

import { ConnectorToolError, type ToolDefinition } from "./contract";

export function definitionTableIds(definition: ToolDefinition) {
  return [...new Set(definition.sections.map(({ tableId }) => tableId))];
}

export type OwnerRequest = { userId: string; connectionId: string };

export async function requireToolOwner(userId: string) {
  const workspace = await getActiveWorkspace(userId);
  if (workspace) {
    const membership = await getWorkspaceMembership(userId, workspace.id);
    if (membership?.role === "owner" && membership.isActive)
      return workspace.id;
  }
  throw new ConnectorToolError(
    "forbidden",
    "Only the active workspace owner can configure or preview database tools.",
  );
}

export async function resolveSource(
  workspaceId: string,
  connectionId: string,
  ids: string[],
) {
  const config = await getPostgresConnector(connectionId, workspaceId).catch(
    () => {
      throw new ConnectorToolError(
        "unavailable",
        "The PostgreSQL connector is unavailable.",
      );
    },
  );

  const rows = await db
    .select()
    .from(connectorTables)
    .where(
      and(
        eq(connectorTables.workspaceId, workspaceId),
        eq(connectorTables.connectionId, connectionId),
        eq(connectorTables.sourceEpoch, config.sourceEpoch),
        eq(connectorTables.status, "active"),
        eq(connectorTables.objectType, "table"),
        ids.length ? inArray(connectorTables.id, ids) : undefined,
      ),
    )
    .orderBy(connectorTables.id);
  const tables = rows.flatMap((table) =>
    table.sourceObjectId &&
    !table.schemaName.startsWith("pg_") &&
    table.schemaName !== "information_schema"
      ? [{ ...table, sourceObjectId: table.sourceObjectId }]
      : [],
  );
  if (ids.length && tables.length !== ids.length) {
    throw new ConnectorToolError(
      "unavailable",
      "An approved table is unavailable on this connector.",
    );
  }
  return { config, tables };
}
