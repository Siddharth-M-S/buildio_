import { Button } from "@workspace/ui/components/button";

import type { ToolSchema } from "@/api/connector-tools/types";
import type {
  ToolDefinition,
  ToolSection,
} from "@/lib/connectors/query/contract";

import {
  Choice,
  columnOptions,
  RemoveControl,
  TextField,
} from "./tool-form-controls";
import { SectionFilter } from "./tool-section-filter";
import { SectionRelationship } from "./tool-section-relationship";

export function SectionForm({
  section,
  prior,
  schema,
  inputs,
  onChange,
  onRemove,
}: {
  section: ToolSection;
  prior: ToolSection[];
  schema: ToolSchema;
  inputs: ToolDefinition["inputs"];
  onChange: (section: ToolSection) => void;
  onRemove?: () => void;
}) {
  const table = schema.tables.find((entry) => entry.id === section.tableId);
  const columns = table?.columns ?? [];
  const available = columnOptions(columns.filter(({ canReturn }) => canReturn));
  const patch = (value: Partial<ToolSection>) =>
    onChange({ ...section, ...value });

  return (
    <fieldset className="space-y-4 rounded-lg border p-3">
      <legend className="px-1 text-sm font-medium">
        {prior.length ? "Related section" : "Starting section"}
      </legend>
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label="Section name"
          value={section.name}
          maxLength={40}
          onChange={(event) => patch({ name: event.target.value })}
        />
        <Choice
          label="Database table"
          value={section.tableId}
          placeholder="Choose a table"
          options={schema.tables.map((entry) => ({
            value: entry.id,
            label: `${entry.schema}.${entry.name}`,
          }))}
          onChange={(tableId) =>
            patch({
              tableId,
              fields: [],
              filters: [],
              sort: [],
              from: section.from && { ...section.from, on: [] },
            })
          }
        />
        <TextField
          label="Row limit"
          type="number"
          min={1}
          max={200}
          value={section.limit || ""}
          onChange={(event) => patch({ limit: Number(event.target.value) })}
        />
        {onRemove && (
          <RemoveControl label="Remove section" onClick={onRemove} />
        )}
      </div>
      {prior.length > 0 && (
        <SectionRelationship
          section={section}
          prior={prior}
          table={table}
          schema={schema}
          onChange={(from) => patch({ from })}
        />
      )}
      <fieldset className="space-y-2 rounded-md border p-3" disabled={!table}>
        <legend className="px-1 text-sm font-medium">Filters</legend>
        {section.filters.map((filter, index) => (
          <SectionFilter
            key={index}
            filter={filter}
            columns={columns}
            inputs={inputs}
            onChange={(next) =>
              patch({
                filters: section.filters.map((item, at) =>
                  at === index ? next : item,
                ),
              })
            }
            onRemove={() =>
              patch({
                filters: section.filters.filter((_, at) => at !== index),
              })
            }
          />
        ))}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={section.filters.length >= 10}
          onClick={() =>
            patch({
              filters: [
                ...section.filters,
                {
                  column: "",
                  operator: "eq",
                  value: { kind: "input", name: "" },
                },
              ],
            })
          }
        >
          Add filter
        </Button>
      </fieldset>
      <fieldset className="space-y-2 rounded-md border p-3" disabled={!table}>
        <legend className="px-1 text-sm font-medium">Returned fields</legend>
        {section.fields.map((field, index) => {
          const update = (next: typeof field) =>
            patch({
              fields: section.fields.map((item, at) =>
                at === index ? next : item,
              ),
            });
          return (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <Choice
                label="Return column"
                value={field.column}
                options={available}
                placeholder="Choose a column"
                onChange={(column) =>
                  update({
                    column,
                    name:
                      field.name ||
                      column
                        .toLowerCase()
                        .replaceAll(/[^a-z0-9_]/g, "_")
                        .replace(/^[^a-z]+/, "")
                        .slice(0, 40),
                  })
                }
              />
              <TextField
                label="Result field name"
                value={field.name}
                maxLength={40}
                onChange={(event) =>
                  update({ ...field, name: event.target.value })
                }
              />
              <RemoveControl
                label="Remove returned field"
                onClick={() =>
                  patch({
                    fields: section.fields.filter((_, at) => at !== index),
                  })
                }
              />
            </div>
          );
        })}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={section.fields.length >= 20}
          onClick={() =>
            patch({ fields: [...section.fields, { name: "", column: "" }] })
          }
        >
          Add returned field
        </Button>
      </fieldset>
      <fieldset className="space-y-2 rounded-md border p-3" disabled={!table}>
        <legend className="px-1 text-sm font-medium">Sort order</legend>
        {section.sort.map((sort, index) => {
          const update = (next: typeof sort) =>
            patch({
              sort: section.sort.map((item, at) =>
                at === index ? next : item,
              ),
            });
          return (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <Choice
                label="Sort by"
                value={sort.column}
                options={columnOptions(columns)}
                placeholder="Choose a column"
                onChange={(column) => update({ ...sort, column })}
              />
              <Choice
                label="Direction"
                value={sort.direction}
                options={[
                  { value: "desc", label: "Descending" },
                  { value: "asc", label: "Ascending" },
                ]}
                onChange={(direction) =>
                  update({
                    ...sort,
                    direction: direction === "desc" ? "desc" : "asc",
                  })
                }
              />
              <RemoveControl
                label="Remove sort"
                onClick={() =>
                  patch({ sort: section.sort.filter((_, at) => at !== index) })
                }
              />
            </div>
          );
        })}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={section.sort.length >= 5}
          onClick={() =>
            patch({
              sort: [...section.sort, { column: "", direction: "desc" }],
            })
          }
        >
          Add sort
        </Button>
      </fieldset>
    </fieldset>
  );
}
