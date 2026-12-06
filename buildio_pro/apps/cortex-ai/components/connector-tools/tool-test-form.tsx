import type { ToolDefinition } from "@/lib/connectors/query/contract";
import type { ConnectorToolResult } from "@/lib/connectors/query/postgres-query";

import { Choice, TextField } from "./tool-form-controls";
import { ToolPreview } from "./tool-preview";

export function assembleSampleInput(
  definition: ToolDefinition,
  samples: Record<string, string>,
) {
  return Object.fromEntries(
    definition.inputs.map(({ name, type }) => {
      const value = Object.hasOwn(samples, name) ? samples[name]! : "";
      if (type === "integer" && value !== "") return [name, Number(value)];
      if (type === "boolean" && value !== "") return [name, value === "true"];
      return [name, value];
    }),
  );
}

export function ToolTestForm({
  definition,
  samples,
  busy,
  result,
  onChange,
}: {
  definition: ToolDefinition;
  samples: Record<string, string>;
  busy: boolean;
  result: ConnectorToolResult | undefined;
  onChange: (name: string, value: string) => void;
}) {
  return (
    <>
      <fieldset className="flex flex-wrap gap-3" disabled={busy}>
        {definition.inputs.map(({ name, type }) => {
          const value = Object.hasOwn(samples, name) ? samples[name]! : "";
          return type === "boolean" ? (
            <Choice
              key={name}
              label={name}
              value={value}
              placeholder="Choose a value"
              options={[
                { value: "true", label: "True" },
                { value: "false", label: "False" },
              ]}
              onChange={(next) => onChange(name, next)}
            />
          ) : (
            <TextField
              key={name}
              label={name}
              value={value}
              type={
                type === "integer"
                  ? "number"
                  : type === "email"
                    ? "email"
                    : "text"
              }
              placeholder={
                type === "timestamp" ? "2026-09-01T09:00:00Z" : undefined
              }
              onChange={(event) => onChange(name, event.target.value)}
            />
          );
        })}
      </fieldset>
      {result && <ToolPreview result={result} definition={definition} />}
    </>
  );
}
