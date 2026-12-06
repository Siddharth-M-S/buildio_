import { z } from "zod";

import { isLikelySensitiveColumn } from "../description-safety";

export const MAX_RESULT_ROWS = 200;
export const MAX_RESULT_BYTES = 256 * 1024;

const key = z.string().regex(/^[a-z][a-z0-9_]{0,39}$/);
const column = z
  .string()
  .min(1)
  .refine(
    (name) =>
      !name.includes("\0") && new TextEncoder().encode(name).length <= 63,
  );
const operators = z.enum(["eq", "ne", "lt", "lte", "gt", "gte"]);

const inputValues = {
  text: z
    .string()
    .min(1)
    .max(512)
    .refine((value) => !value.includes("\0")),
  email: z.email().max(254),
  integer: z.number().int().min(-2147483648).max(2147483647),
  boolean: z.boolean(),
  uuid: z.uuid(),
  timestamp: z.iso.datetime({ offset: true }),
};

const input = z.strictObject({
  name: key,
  type: z.enum(["text", "email", "integer", "boolean", "uuid", "timestamp"]),
});
const filter = z.strictObject({
  column,
  operator: operators,
  value: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("input"), name: key }),
    z.strictObject({
      kind: z.literal("fixed"),
      value: z.union([
        inputValues.text,
        inputValues.integer,
        inputValues.boolean,
      ]),
    }),
  ]),
});
const section = z.strictObject({
  name: key,
  tableId: z.uuid(),
  from: z
    .strictObject({
      section: key,
      on: z
        .array(z.strictObject({ column, parentColumn: column }))
        .min(1)
        .max(4),
    })
    .optional(),
  fields: z.array(z.strictObject({ name: key, column })).max(20),
  filters: z.array(filter).max(10),
  sort: z
    .array(z.strictObject({ column, direction: z.enum(["asc", "desc"]) }))
    .max(5),
  limit: z.number().int().min(1).max(MAX_RESULT_ROWS),
});

export const toolDefinitionDraftSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1000),
  guidance: z.string().trim().max(2000).optional(),
  inputs: z.array(input).min(1).max(10),
  sections: z.array(section).min(1).max(6),
});

export const toolDefinitionSchema = toolDefinitionDraftSchema.superRefine(
  (definition, ctx) => {
    const reject = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const inputs = new Set(definition.inputs.map(({ name }) => name));
    const usedInputs = new Set<string>();
    const seen = new Set<string>();
    let rows = 0;
    if (inputs.size !== definition.inputs.length)
      reject("Input names must be unique");
    for (const [index, value] of definition.sections.entries()) {
      if (seen.has(value.name)) reject("Result section names must be unique");
      if (index === 0) {
        if (
          value.from ||
          !value.filters.some(
            (entry) => entry.value.kind === "input" && entry.operator === "eq",
          )
        ) {
          reject("The first section must look up records by an input");
        }
      } else if (!value.from || !seen.has(value.from.section)) {
        reject("Each related section must reference an earlier section");
      }
      seen.add(value.name);
      rows += value.limit;
      if (
        new Set(value.fields.map(({ name }) => name)).size !==
        value.fields.length
      ) {
        reject("Result field names must be unique within a section");
      }
      if (value.fields.some((field) => isLikelySensitiveColumn(field.column))) {
        reject("Likely sensitive columns cannot be returned");
      }
      for (const entry of value.filters) {
        if (entry.value.kind === "input") usedInputs.add(entry.value.name);
      }
    }
    if (rows > MAX_RESULT_ROWS)
      reject("Combined section limits exceed 200 rows");
    if (!definition.sections.some(({ fields }) => fields.length)) {
      reject("Select at least one result field");
    }
    if (
      usedInputs.size !== inputs.size ||
      [...usedInputs].some((name) => !inputs.has(name))
    ) {
      reject("Filters must reference declared inputs and use every input");
    }
  },
);

export type ToolDefinition = z.infer<typeof toolDefinitionSchema>;
export type ToolSection = ToolDefinition["sections"][number];
export type ToolValue = string | number | boolean;

export function parseToolArguments(definition: ToolDefinition, value: unknown) {
  return z
    .strictObject(
      Object.fromEntries(
        definition.inputs.map(({ name, type }) => [name, inputValues[type]]),
      ),
    )
    .safeParse(value);
}

export const columnInputTypes = {
  text: ["text", "email"],
  varchar: ["text", "email"],
  int2: ["integer"],
  int4: ["integer"],
  bool: ["boolean"],
  uuid: ["uuid"],
  timestamptz: ["timestamp"],
} as const;

export type FilterColumnType = keyof typeof columnInputTypes;

export function acceptsFilter(
  type: string,
  filterValue: z.infer<typeof filter>["value"],
  inputs: ToolDefinition["inputs"],
) {
  if (!Object.hasOwn(columnInputTypes, type)) return false;
  const types: readonly (keyof typeof inputValues)[] =
    columnInputTypes[type as FilterColumnType];
  if (filterValue.kind === "input") {
    return inputs.some(
      (input) => input.name === filterValue.name && types.includes(input.type),
    );
  }
  return (
    types.some(
      (entry) => inputValues[entry].safeParse(filterValue.value).success,
    ) &&
    (type !== "int2" ||
      (Number(filterValue.value) >= -32768 &&
        Number(filterValue.value) <= 32767))
  );
}

export class ConnectorToolError extends Error {
  constructor(
    public readonly code:
      | "forbidden"
      | "invalid_definition"
      | "invalid_arguments"
      | "unavailable"
      | "timed_out"
      | "execution_failed",
    message: string,
  ) {
    super(message);
  }
}

export function parseToolDefinition(value: unknown) {
  const definition = toolDefinitionSchema.safeParse(value);
  if (!definition.success) {
    throw new ConnectorToolError(
      "invalid_definition",
      definition.error.issues[0]?.message ?? "The tool definition is invalid.",
    );
  }
  return definition.data;
}
