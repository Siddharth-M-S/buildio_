import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/textarea";
import { useState } from "react";

import type { ToolDraftInput, ToolSchema } from "@/api/connector-tools/types";

import { FormField } from "./tool-form-controls";

export function ToolAiStart({
  schema,
  pending,
  onDraft,
  onBack,
}: {
  schema: ToolSchema;
  pending: boolean;
  onDraft: (input: ToolDraftInput) => void;
  onBack: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [selection, setSelection] = useState<Record<string, string[]>>({});
  const [excluded, setExcluded] = useState<string[]>([]);
  const tableCount = Object.keys(selection).length;
  const relationships = schema.relationships.filter((relationship) =>
    relationship.on.every(
      (pair) =>
        selection[relationship.tableId]?.includes(pair.column) &&
        selection[relationship.parentTableId]?.includes(pair.parentColumn),
    ),
  );
  const relationshipIds = relationships
    .filter(({ id }) => !excluded.includes(id))
    .map(({ id }) => id);
  const tableNames = new Map(
    schema.tables.map((table) => [table.id, table.name]),
  );
  return (
    <fieldset disabled={pending} className="space-y-4">
      <FormField label="What should this tool help staff answer?">
        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="Given a customer email, show their recommendations and ten latest orders."
        />
      </FormField>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Select up to 12 tables. Cortex sends the selected table and column
          names, types, and foreign keys to the model. Sample rows stay in
          PostgreSQL.
        </p>
        {schema.tables.map((table) => {
          const columns = selection[table.id];
          return (
            <div key={table.id} className="space-y-2 rounded-md border p-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!columns}
                  disabled={!columns && tableCount >= 12}
                  onChange={(event) => {
                    if (event.target.checked)
                      setSelection({
                        ...selection,
                        [table.id]: table.columns
                          .slice(0, 100)
                          .map(({ name }) => name),
                      });
                    else
                      setSelection(
                        Object.fromEntries(
                          Object.entries(selection).filter(
                            ([id]) => id !== table.id,
                          ),
                        ),
                      );
                  }}
                />
                {table.schema}.{table.name}
              </label>
              {columns && (
                <details>
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    {columns.length} columns selected
                  </summary>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {table.columns.map(({ name }) => (
                      <label
                        key={name}
                        className="flex min-w-0 items-center gap-2 break-all text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={columns.includes(name)}
                          disabled={
                            !columns.includes(name) && columns.length >= 100
                          }
                          onChange={(event) =>
                            setSelection({
                              ...selection,
                              [table.id]: event.target.checked
                                ? [...columns, name]
                                : columns.filter((column) => column !== name),
                            })
                          }
                        />
                        {name}
                      </label>
                    ))}
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </div>
      {relationships.length > 0 && (
        <fieldset className="space-y-2 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">
            Foreign keys shared with AI
          </legend>
          {relationships.map((relationship) => (
            <label
              key={relationship.id}
              className="flex items-start gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={relationshipIds.includes(relationship.id)}
                onChange={(event) =>
                  setExcluded(
                    event.target.checked
                      ? excluded.filter((id) => id !== relationship.id)
                      : [...excluded, relationship.id],
                  )
                }
              />
              {relationship.on
                .map(
                  (pair) =>
                    `${tableNames.get(relationship.tableId)}.${pair.column} = ${tableNames.get(relationship.parentTableId)}.${pair.parentColumn}`,
                )
                .join(", ")}
            </label>
          ))}
          {relationshipIds.length > 100 && (
            <p className="text-sm text-destructive">
              Select at most 100 foreign keys.
            </p>
          )}
        </fieldset>
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button
          type="button"
          disabled={
            !prompt.trim() ||
            !tableCount ||
            relationshipIds.length > 100 ||
            Object.values(selection).some((columns) => !columns.length)
          }
          onClick={() =>
            onDraft({
              prompt,
              relationshipIds,
              selection: Object.entries(selection).map(
                ([tableId, columns]) => ({ tableId, columns }),
              ),
            })
          }
        >
          {pending ? "Generating…" : "Generate draft"}
        </Button>
      </div>
    </fieldset>
  );
}
