import { escapeIdentifier, type Client } from "pg";

import {
  acceptsFilter,
  ConnectorToolError,
  type ToolDefinition,
} from "./contract";

export type SourceTable = {
  id: string;
  sourceObjectId: string;
  sourceEpoch: number;
  schemaName: string;
  tableName: string;
};

type ColumnBinding = {
  name: string;
  number: number;
  type: string;
  modifier: number;
  collation: string;
  primaryKey: boolean;
};

export type TableBinding = {
  tableId: string;
  sourceObjectId: string;
  sourceEpoch: number;
  columns: ColumnBinding[];
};

export const supportedToolTypes = [
  "bool",
  "date",
  "float4",
  "float8",
  "int2",
  "int4",
  "int8",
  "numeric",
  "text",
  "timestamp",
  "timestamptz",
  "uuid",
  "varchar",
];

export function qualifiedTable(table: SourceTable) {
  return `${escapeIdentifier(table.schemaName)}.${escapeIdentifier(table.tableName)}`;
}

export async function readToolBindings(
  client: Client,
  tables: SourceTable[],
  definition: ToolDefinition,
): Promise<TableBinding[]> {
  const required = new Map(
    tables.map((table) => [table.id, new Set<string>()]),
  );
  const sections = new Map(
    definition.sections.map((section) => [section.name, section]),
  );
  for (const section of definition.sections) {
    const columns = required.get(section.tableId)!;
    for (const field of [
      ...section.fields,
      ...section.filters,
      ...section.sort,
    ]) {
      columns.add(field.column);
    }
    if (section.from) {
      const parent = sections.get(section.from.section)!;
      for (const pair of section.from.on) {
        columns.add(pair.column);
        required.get(parent.tableId)!.add(pair.parentColumn);
      }
    }
  }

  // Take the same locks as SELECT before checking live identities. The locks
  // keep concurrent DDL from changing the approved columns before execution.
  const targets = tables.map((table) => `ONLY ${qualifiedTable(table)}`).sort();
  await client.query(`LOCK TABLE ${targets.join(", ")} IN ACCESS SHARE MODE`);

  const { rows } = await client.query<
    ColumnBinding & {
      oid: string;
      schema: string;
      relation: string;
    }
  >(
    `SELECT c.oid::text AS oid, n.nspname AS schema, c.relname AS relation,
       a.attname AS name, a.attnum AS number, t.typname AS type,
       a.atttypmod AS modifier, a.attcollation::text AS collation,
       COALESCE(a.attnum = ANY(p.conkey), false) AS "primaryKey"
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     JOIN pg_attribute a ON a.attrelid = c.oid
     JOIN pg_type t ON t.oid = a.atttypid
     LEFT JOIN pg_constraint p ON p.conrelid = c.oid AND p.contype = 'p'
     WHERE c.oid = ANY($1::oid[]) AND c.relkind = 'r'
       AND NOT starts_with(n.nspname, 'pg_') AND n.nspname <> 'information_schema'
       AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated <> 'v'
       AND t.typnamespace = 'pg_catalog'::regnamespace
     ORDER BY c.oid, a.attnum`,
    [tables.map(({ sourceObjectId }) => sourceObjectId)],
  );

  return tables.map((table) => {
    const names = required.get(table.id)!;
    const available = rows.filter(
      (row) =>
        row.oid === table.sourceObjectId &&
        row.schema === table.schemaName &&
        row.relation === table.tableName,
    );
    const keyColumns = available.filter(({ primaryKey }) => primaryKey);
    const columns = available
      .filter(({ name, primaryKey }) => names.has(name) || primaryKey)
      .map(({ name, number, type, modifier, collation, primaryKey }) => ({
        name,
        number,
        type,
        modifier,
        collation,
        primaryKey,
      }));
    if (
      !keyColumns.length ||
      [...names].some(
        (name) => !columns.some((column) => column.name === name),
      ) ||
      columns.some(({ type }) => !supportedToolTypes.includes(type))
    ) {
      throw new ConnectorToolError(
        "unavailable",
        "An approved table or column is unavailable. Review the connector schema and create a new revision.",
      );
    }
    return {
      tableId: table.id,
      sourceEpoch: table.sourceEpoch,
      sourceObjectId: table.sourceObjectId,
      columns,
    };
  });
}

export function validateToolMappings(
  definition: ToolDefinition,
  bindings: TableBinding[],
) {
  const columns = new Map(
    bindings.map((table) => [
      table.tableId,
      new Map(table.columns.map((column) => [column.name, column.type])),
    ]),
  );
  const sectionTables = new Map(
    definition.sections.map(({ name, tableId }) => [name, tableId]),
  );
  for (const section of definition.sections) {
    const current = columns.get(section.tableId)!;
    for (const filter of section.filters) {
      if (
        !acceptsFilter(
          current.get(filter.column)!,
          filter.value,
          definition.inputs,
        )
      ) {
        throw new ConnectorToolError(
          "invalid_definition",
          "A filter value does not match its column type.",
        );
      }
    }
    if (section.from) {
      const parent = columns.get(sectionTables.get(section.from.section)!)!;
      if (
        section.from.on.some(
          ({ column, parentColumn }) =>
            current.get(column) !== parent.get(parentColumn),
        )
      ) {
        throw new ConnectorToolError(
          "invalid_definition",
          "Related columns must have matching PostgreSQL types.",
        );
      }
    }
  }
}

export function sameToolBindings(
  approved: TableBinding[],
  current: TableBinding[],
) {
  const stored = new Map(approved.map((binding) => [binding.tableId, binding]));
  return (
    stored.size === current.length &&
    current.every((binding) => {
      const original = stored.get(binding.tableId);
      return (
        original?.sourceEpoch === binding.sourceEpoch &&
        original.sourceObjectId === binding.sourceObjectId &&
        original.columns.length === binding.columns.length &&
        binding.columns.every((column, index) => {
          const previous = original.columns[index]!;
          return (
            previous.name === column.name &&
            previous.number === column.number &&
            previous.type === column.type &&
            previous.modifier === column.modifier &&
            previous.collation === column.collation &&
            previous.primaryKey === column.primaryKey
          );
        })
      );
    })
  );
}
