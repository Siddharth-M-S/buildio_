import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/textarea";

import type { ToolSchema } from "@/api/connector-tools/types";
import type {
  ToolDefinition,
  ToolSection,
} from "@/lib/connectors/query/contract";

import {
  Choice,
  FormField,
  RemoveControl,
  TextField,
} from "./tool-form-controls";
import { SectionForm } from "./tool-section-form";

const inputTypes = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "integer", label: "Integer" },
  { value: "boolean", label: "True or false" },
  { value: "uuid", label: "UUID" },
  { value: "timestamp", label: "Timestamp" },
];

function blankSection(name = ""): ToolSection {
  return { name, tableId: "", fields: [], filters: [], sort: [], limit: 10 };
}

export function emptyToolDraft(): ToolDefinition {
  return {
    name: "",
    description: "",
    inputs: [{ name: "", type: "text" }],
    sections: [blankSection("lookup")],
  };
}

export function ToolDefinitionForm({
  definition,
  schema,
  onChange,
}: {
  definition: ToolDefinition;
  schema: ToolSchema;
  onChange: (value: ToolDefinition) => void;
}) {
  function updateInput(index: number, next?: ToolDefinition["inputs"][number]) {
    const previous = definition.inputs[index]!;
    const inputs = next
      ? definition.inputs.map((entry, at) => (at === index ? next : entry))
      : definition.inputs.filter((_, at) => at !== index);
    const sections = definition.sections.map((section) => ({
      ...section,
      filters: section.filters.map((filter) =>
        filter.value.kind === "input" && filter.value.name === previous.name
          ? {
              ...filter,
              value: { kind: "input" as const, name: next?.name ?? "" },
            }
          : filter,
      ),
    }));
    onChange({ ...definition, inputs, sections });
  }

  function updateSection(index: number, next?: ToolSection) {
    const previous = definition.sections[index]!;
    const sections = definition.sections.flatMap((section, at) => {
      if (at === index) return next ? [next] : [];
      if (section.from?.section !== previous.name) return [section];
      const from = next
        ? {
            ...section.from,
            section: next.name,
            on: previous.tableId === next.tableId ? section.from.on : [],
          }
        : undefined;
      return [{ ...section, from }];
    });
    onChange({ ...definition, sections });
  }

  return (
    <div className="space-y-4">
      <TextField
        label="Tool name"
        value={definition.name}
        maxLength={100}
        onChange={(event) =>
          onChange({ ...definition, name: event.target.value })
        }
      />
      <FormField label="What the tool does">
        <Textarea
          value={definition.description}
          maxLength={1000}
          rows={2}
          onChange={(event) =>
            onChange({ ...definition, description: event.target.value })
          }
        />
      </FormField>
      <fieldset className="space-y-2 rounded-md border p-3">
        <legend className="px-1 text-sm font-medium">Tool inputs</legend>
        {definition.inputs.map((input, index) => (
          <div key={index} className="flex flex-wrap items-end gap-2">
            <TextField
              label="Input name"
              value={input.name}
              maxLength={40}
              placeholder="customer_email"
              onChange={(event) =>
                updateInput(index, { ...input, name: event.target.value })
              }
            />
            <Choice
              label="Input type"
              value={input.type}
              options={inputTypes}
              onChange={(type) =>
                updateInput(index, {
                  ...input,
                  type: type as typeof input.type,
                })
              }
            />
            {definition.inputs.length > 1 && (
              <RemoveControl
                label="Remove input"
                onClick={() => updateInput(index)}
              />
            )}
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={definition.inputs.length >= 10}
          onClick={() =>
            onChange({
              ...definition,
              inputs: [...definition.inputs, { name: "", type: "text" }],
            })
          }
        >
          Add input
        </Button>
      </fieldset>
      <p className="text-sm text-muted-foreground">
        Use lowercase letters, numbers, and underscores for input, section, and
        field names. Start each name with a letter.
      </p>
      {definition.sections.map((section, index) => (
        <SectionForm
          key={index}
          section={section}
          prior={definition.sections.slice(0, index)}
          schema={schema}
          inputs={definition.inputs}
          onChange={(next) => updateSection(index, next)}
          onRemove={index ? () => updateSection(index) : undefined}
        />
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={definition.sections.length >= 6}
        onClick={() =>
          onChange({
            ...definition,
            sections: [...definition.sections, blankSection()],
          })
        }
      >
        Add related section
      </Button>
      <FormField label="Interpretation guidance (optional)">
        <Textarea
          value={definition.guidance ?? ""}
          maxLength={2000}
          rows={3}
          placeholder="Distinguish a purchase after a recommendation from evidence the recommendation drove the purchase."
          onChange={(event) =>
            onChange({ ...definition, guidance: event.target.value })
          }
        />
      </FormField>
    </div>
  );
}
