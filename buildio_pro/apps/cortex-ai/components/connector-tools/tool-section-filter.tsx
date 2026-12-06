import type { ToolColumn } from "@/api/connector-tools/types";
import {
  columnInputTypes,
  type FilterColumnType,
  type ToolDefinition,
  type ToolSection,
} from "@/lib/connectors/query/contract";

import {
  Choice,
  columnOptions,
  RemoveControl,
  TextField,
} from "./tool-form-controls";

type Filter = ToolSection["filters"][number];
const operators = [
  { value: "eq", label: "Equals" },
  { value: "ne", label: "Does not equal" },
  { value: "lt", label: "Less than" },
  { value: "lte", label: "Less than or equal to" },
  { value: "gt", label: "Greater than" },
  { value: "gte", label: "Greater than or equal to" },
];

function defaultFixed(type: string) {
  if (type === "int4" || type === "int2") return 0;
  if (type === "bool") return false;
  return "";
}

export function SectionFilter({
  filter,
  columns,
  inputs,
  onChange,
  onRemove,
}: {
  filter: Filter;
  columns: ToolColumn[];
  inputs: ToolDefinition["inputs"];
  onChange: (filter: Filter) => void;
  onRemove: () => void;
}) {
  const type =
    columns.find((column) => column.name === filter.column)?.type ?? "";
  const types: readonly string[] = Object.hasOwn(columnInputTypes, type)
    ? columnInputTypes[type as FilterColumnType]
    : [];
  const selected = filter.value;
  const fixed = selected.kind === "fixed";
  const supportsFixed = types.length > 0;
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Choice
        label="Filter column"
        value={filter.column}
        options={columnOptions(
          columns.filter((column) =>
            Object.hasOwn(columnInputTypes, column.type),
          ),
        )}
        placeholder="Choose a column"
        onChange={(column) =>
          onChange({ ...filter, column, value: { kind: "input", name: "" } })
        }
      />
      <Choice
        label="Comparison"
        value={filter.operator}
        options={operators}
        onChange={(operator) =>
          onChange({ ...filter, operator: operator as Filter["operator"] })
        }
      />
      <Choice
        label="Value source"
        value={filter.value.kind}
        options={[
          { value: "input", label: "Tool input" },
          ...(supportsFixed ? [{ value: "fixed", label: "Fixed value" }] : []),
        ]}
        onChange={(kind) =>
          onChange({
            ...filter,
            value:
              kind === "fixed"
                ? { kind: "fixed", value: defaultFixed(type) }
                : { kind: "input", name: "" },
          })
        }
      />
      {fixed ? (
        type === "bool" ? (
          <Choice
            label="Fixed value"
            value={String(selected.value)}
            options={[
              { value: "true", label: "True" },
              { value: "false", label: "False" },
            ]}
            onChange={(value) =>
              onChange({
                ...filter,
                value: { kind: "fixed", value: value === "true" },
              })
            }
          />
        ) : (
          <TextField
            label="Fixed value"
            value={String(selected.value)}
            type={type === "int2" || type === "int4" ? "number" : "text"}
            onChange={(event) =>
              onChange({
                ...filter,
                value: {
                  kind: "fixed",
                  value:
                    event.target.type === "number" && event.target.value
                      ? event.target.valueAsNumber
                      : event.target.value,
                },
              })
            }
          />
        )
      ) : (
        <Choice
          label="Input"
          value={selected.name}
          placeholder="Choose an input"
          options={inputs
            .filter((input) => input.name && types.includes(input.type))
            .map(({ name }) => ({ value: name, label: name }))}
          onChange={(name) =>
            onChange({ ...filter, value: { kind: "input", name } })
          }
        />
      )}
      <RemoveControl label="Remove filter" onClick={onRemove} />
    </div>
  );
}
