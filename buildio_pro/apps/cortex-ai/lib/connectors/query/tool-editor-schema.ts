import type { ToolRelationship, ToolSchema } from "@/api/connector-tools/types";

import { isLikelySensitiveColumn } from "../description-safety";
import { ConnectorToolError } from "./contract";
import { supportedToolTypes } from "./postgres-bindings";
import { withToolPostgres } from "./postgres-session";
import {
  requireToolOwner,
  resolveSource,
  type OwnerRequest,
} from "./tool-source";

export async function loadToolSchema(
  request: OwnerRequest,
  selectedIds: string[] = [],
): Promise<ToolSchema> {
  const workspaceId = await requireToolOwner(request.userId);
  const { config, tables } = await resolveSource(
    workspaceId,
    request.connectionId,
    selectedIds,
  );
  if (!tables.length) return { tables: [], relationships: [] };
  return withToolPostgres(
    config,
    async (client) => {
      const ids = tables.map((table) => table.sourceObjectId);
      const { rows } = await client.query<{
        oid: string;
        schema: string;
        relation: string;
        name: string;
        type: string;
        primary_key: boolean;
        builtin: boolean;
      }>(
        `SELECT c.oid::text AS oid, n.nspname AS schema, c.relname AS relation,
         a.attname AS name, t.typname AS type, a.attnum = ANY(p.conkey) AS primary_key,
         t.typnamespace = 'pg_catalog'::regnamespace AS builtin
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       JOIN pg_constraint p ON p.conrelid = c.oid AND p.contype = 'p'
       JOIN pg_attribute a ON a.attrelid = c.oid
       JOIN pg_type t ON t.oid = a.atttypid
       WHERE c.oid = ANY($1::oid[]) AND c.relkind = 'r'
         AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated <> 'v'
         AND (a.attnum = ANY(p.conkey) OR t.typnamespace = 'pg_catalog'::regnamespace)
       ORDER BY a.attrelid, a.attnum LIMIT 3001`,
        [ids],
      );
      if (rows.length > 3000)
        throw new ConnectorToolError(
          "unavailable",
          "The connector exceeds the tool editor's 3,000-column limit.",
        );
      const eligible = tables.flatMap((table) => {
        const columns = rows.filter(
          (row) =>
            row.oid === table.sourceObjectId &&
            row.schema === table.schemaName &&
            row.relation === table.tableName,
        );
        if (
          !columns.length ||
          columns.some(
            (column) =>
              column.primary_key &&
              (!column.builtin || !supportedToolTypes.includes(column.type)),
          )
        )
          return [];
        return [
          {
            id: table.id,
            schema: table.schemaName,
            name: table.tableName,
            columns: columns
              .filter(
                (column) =>
                  column.builtin && supportedToolTypes.includes(column.type),
              )
              .map(({ name, type }) => ({
                name,
                type,
                canReturn: !isLikelySensitiveColumn(name),
              })),
          },
        ];
      });
      const byId = new Map(eligible.map((table) => [table.id, table]));
      const byOid = new Map(
        tables.map((table) => [table.sourceObjectId, table.id]),
      );
      const keys = await client.query<{
        oid: string;
        name: string;
        child: string;
        parent: string;
        column: string;
        parent_column: string;
      }>(
        `SELECT f.oid::text AS oid, f.conname AS name, f.conrelid::text AS child,
        f.confrelid::text AS parent, a.attname AS column, b.attname AS parent_column
      FROM pg_constraint f
      CROSS JOIN LATERAL unnest(f.conkey, f.confkey) WITH ORDINALITY AS key(col, parent_col, position)
      JOIN pg_attribute a ON a.attrelid = f.conrelid AND a.attnum = key.col
      JOIN pg_attribute b ON b.attrelid = f.confrelid AND b.attnum = key.parent_col
      WHERE f.contype = 'f' AND f.convalidated
        AND f.conrelid = ANY($1::oid[]) AND f.confrelid = ANY($1::oid[])
      ORDER BY f.oid, key.position LIMIT 3001`,
        [ids],
      );
      if (keys.rows.length > 3000)
        throw new ConnectorToolError(
          "unavailable",
          "The connector exceeds the tool editor's relationship limit.",
        );
      const pairs = new Map<string, ToolRelationship>();
      for (const row of keys.rows) {
        const tableId = byOid.get(row.child)!;
        const parentTableId = byOid.get(row.parent)!;
        const relation = pairs.get(row.oid) ?? {
          id: row.oid,
          name: row.name,
          tableId,
          parentTableId,
          on: [],
        };
        relation.on.push({
          column: row.column,
          parentColumn: row.parent_column,
        });
        pairs.set(row.oid, relation);
      }
      const relationships = [...pairs.values()].filter(
        (relation) =>
          relation.on.length <= 4 &&
          relation.on.every((pair) => {
            const column = byId
              .get(relation.tableId)
              ?.columns.find((entry) => entry.name === pair.column);
            const parent = byId
              .get(relation.parentTableId)
              ?.columns.find((entry) => entry.name === pair.parentColumn);
            return column && parent && column.type === parent.type;
          }),
      );
      return { tables: eligible, relationships };
    },
    AbortSignal.timeout(8000),
  );
}
