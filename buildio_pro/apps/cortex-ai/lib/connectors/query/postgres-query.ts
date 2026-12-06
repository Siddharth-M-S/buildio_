import { escapeIdentifier, escapeLiteral, type Client } from "pg";

import {
  ConnectorToolError,
  MAX_RESULT_BYTES,
  type ToolDefinition,
  type ToolValue,
} from "./contract";
import {
  qualifiedTable,
  type SourceTable,
  type TableBinding,
} from "./postgres-bindings";

const operators = {
  eq: "=",
  ne: "<>",
  lt: "<",
  lte: "<=",
  gt: ">",
  gte: ">=",
} as const;

function compile(
  definition: ToolDefinition,
  tables: SourceTable[],
  bindings: TableBinding[],
  args: Record<string, ToolValue>,
) {
  const sources = new Map(tables.map((table) => [table.id, table]));
  const approved = new Map(
    bindings.map((table) => [table.tableId, table.columns]),
  );
  const sections = new Map<
    string,
    { index: number; tableId: string; limit: number }
  >();
  const params: ToolValue[] = [];
  const ctes: string[] = [];
  const outputs: string[] = [];

  for (const [index, section] of definition.sections.entries()) {
    const columns = approved.get(section.tableId)!;
    const byName = new Map(columns.map((column) => [column.name, column]));
    const selected = (name: string) =>
      `t.${escapeIdentifier(byName.get(name)!.name)}`;
    const projection = columns.map(
      (column) => `${selected(column.name)} AS c${column.number}`,
    );
    const sorts = new Map(
      section.sort.map(({ column, direction }) => [column, direction]),
    );
    for (const column of columns) {
      if (column.primaryKey && !sorts.has(column.name))
        sorts.set(column.name, "asc");
    }
    const order = [...sorts]
      .map(
        ([column, direction]) =>
          `${selected(column)} ${direction === "asc" ? "ASC" : "DESC"} NULLS LAST`,
      )
      .join(", ");

    const conditions = section.filters.map(({ column, operator, value }) => {
      const raw = value.kind === "input" ? args[value.name]! : value.value;
      if (
        byName.get(column)!.type === "int2" &&
        (Number(raw) < -32768 || Number(raw) > 32767)
      ) {
        throw new ConnectorToolError(
          "invalid_arguments",
          "An integer input is outside its column's range.",
        );
      }
      return `${selected(column)} ${operators[operator]} $${params.push(raw)}`;
    });
    if (section.from) {
      const parent = sections.get(section.from.section)!;
      const parentColumns = approved.get(parent.tableId)!;
      const matches = section.from.on.map(({ column, parentColumn }) => {
        const source = parentColumns.find(({ name }) => name === parentColumn)!;
        return `${selected(column)} = p.c${source.number}`;
      });
      conditions.push(
        `EXISTS (SELECT 1 FROM s${parent.index} p WHERE p.ordinal <= ${parent.limit}
          AND ${matches.join(" AND ")})`,
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    ctes.push(`s${index} AS MATERIALIZED (
      SELECT ${projection.join(", ")}, row_number() OVER (ORDER BY ${order}) AS ordinal
      FROM ONLY ${qualifiedTable(sources.get(section.tableId)!)} t
      ${where} ORDER BY ${order} LIMIT ${section.limit + 1}
    )`);

    if (section.fields.length) {
      const fields = section.fields.flatMap(({ name, column }) => {
        const { number, type } = byName.get(column)!;
        const value = ["int8", "numeric"].includes(type)
          ? `c${number}::text`
          : `c${number}`;
        return [escapeLiteral(name), value];
      });
      outputs.push(`SELECT ${index} AS section, ordinal::integer,
        CASE WHEN ordinal <= ${section.limit} THEN jsonb_build_object(${fields.join(", ")})::text END AS payload
        FROM s${index}`);
    } else {
      outputs.push(
        `SELECT ${index} AS section, ordinal::integer, NULL::text AS payload FROM s${index}`,
      );
    }
    sections.set(section.name, { ...section, index });
  }

  // Cut off payload on the database side before transferring it to Node.
  const statement = `WITH ${ctes.join(", ")}, output AS (${outputs.join(" UNION ALL ")}),
    sized AS (
      SELECT *, sum(coalesce(octet_length(payload), 0)) OVER (ORDER BY section, ordinal) AS bytes
      FROM output
    )
    SELECT section, ordinal,
      CASE WHEN bytes <= ${MAX_RESULT_BYTES} THEN payload END AS payload
    FROM sized ORDER BY section, ordinal`;
  return { statement, params };
}

type ResultRow = Record<string, ToolValue | null>;
export type ConnectorToolResult = {
  sections: {
    name: string;
    rows: ResultRow[];
    rowCount: number;
    truncated: boolean;
  }[];
  truncated: boolean;
};

export async function queryApprovedTool(
  client: Client,
  definition: ToolDefinition,
  tables: SourceTable[],
  bindings: TableBinding[],
  args: Record<string, ToolValue>,
): Promise<ConnectorToolResult> {
  const { statement, params } = compile(definition, tables, bindings, args);
  const { rows } = await client.query<{
    section: number;
    ordinal: number;
    payload: string | null;
  }>(statement, params);
  const result = {
    sections: definition.sections
      .filter(({ fields }) => fields.length)
      .map(({ name }) => ({
        name,
        rows: [] as ResultRow[],
        rowCount: 0,
        truncated: false,
      })),
    truncated: false,
  };
  const visible = new Map(
    result.sections.map((section) => [section.name, section]),
  );
  // Reserve enough bytes for section metadata and JSON separators.
  let remainingBytes = MAX_RESULT_BYTES - 4096;
  for (const row of rows) {
    const section = definition.sections[row.section]!;
    const output = visible.get(section.name);
    if (row.ordinal > section.limit) {
      result.truncated = true;
      if (output) output.truncated = true;
    } else if (output) {
      const bytes =
        row.payload === null ? Infinity : Buffer.byteLength(row.payload);
      if (bytes > remainingBytes || row.payload === null) {
        result.truncated = true;
        output.truncated = true;
        remainingBytes = 0;
      } else {
        output.rows.push(JSON.parse(row.payload) as ResultRow);
        output.rowCount++;
        remainingBytes -= bytes + 1;
      }
    }
  }
  return result;
}
