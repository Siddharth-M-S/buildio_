import { Button } from "@workspace/ui/components/button";

import type { ToolSchema, ToolTable } from "@/api/connector-tools/types";
import type { ToolSection } from "@/lib/connectors/query/contract";

import { Choice, columnOptions, RemoveControl } from "./tool-form-controls";

const blankPair = { column: "", parentColumn: "" };

export function SectionRelationship({
  section,
  prior,
  table,
  schema,
  onChange,
}: {
  section: ToolSection;
  prior: ToolSection[];
  table: ToolTable | undefined;
  schema: ToolSchema;
  onChange: (source: ToolSection["from"]) => void;
}) {
  const source = section.from;
  const parent = prior.find((entry) => entry.name === source?.section);
  const parentColumns =
    schema.tables.find((entry) => entry.id === parent?.tableId)?.columns ?? [];
  const childColumns = table?.columns ?? [];
  const suggestions = schema.relationships.flatMap((relationship) => {
    if (
      relationship.tableId === table?.id &&
      relationship.parentTableId === parent?.tableId
    )
      return [relationship];
    if (
      relationship.parentTableId === table?.id &&
      relationship.tableId === parent?.tableId
    ) {
      return [
        {
          ...relationship,
          on: relationship.on.map((pair) => ({
            column: pair.parentColumn,
            parentColumn: pair.column,
          })),
        },
      ];
    }
    return [];
  });
  return (
    <fieldset className="space-y-2 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">Related records</legend>
      <Choice
        label="Link to a previous section"
        value={source?.section ?? ""}
        options={prior
          .filter(({ name }) => name)
          .map(({ name }) => ({ value: name, label: name }))}
        placeholder="Choose a section"
        onChange={(name) =>
          onChange(name ? { section: name, on: [blankPair] } : undefined)
        }
      />
      {source && (
        <>
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map(({ name, on }, index) => (
                <Button
                  type="button"
                  key={`${name}-${index}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onChange({ ...source, on })}
                >
                  Use{" "}
                  {on
                    .map((pair) => `${pair.column} = ${pair.parentColumn}`)
                    .join(", ")}
                </Button>
              ))}
            </div>
          )}
          {source.on.map((pair, index) => {
            const replacePair = (next: typeof pair) =>
              onChange({
                ...source,
                on: source.on.map((item, at) => (at === index ? next : item)),
              });
            return (
              <div className="flex flex-wrap items-end gap-2" key={index}>
                <Choice
                  label="This table's column"
                  value={pair.column}
                  placeholder="Choose a column"
                  options={columnOptions(childColumns)}
                  onChange={(column) =>
                    replacePair({ column, parentColumn: "" })
                  }
                />
                <Choice
                  label="Previous table's matching column"
                  value={pair.parentColumn}
                  placeholder="Choose a column"
                  options={columnOptions(
                    parentColumns.filter(
                      (column) =>
                        column.type ===
                        childColumns.find((child) => child.name === pair.column)
                          ?.type,
                    ),
                  )}
                  onChange={(parentColumn) =>
                    replacePair({ ...pair, parentColumn })
                  }
                />
                <RemoveControl
                  label="Remove column pair"
                  onClick={() =>
                    onChange({
                      ...source,
                      on: source.on.filter((_, at) => at !== index),
                    })
                  }
                />
              </div>
            );
          })}
          <Button
            variant="ghost"
            type="button"
            size="sm"
            disabled={source.on.length >= 4}
            onClick={() =>
              onChange({ ...source, on: [...source.on, blankPair] })
            }
          >
            Add column pair
          </Button>
        </>
      )}
    </fieldset>
  );
}
