"use client";

import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Faceted,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedList,
  FacetedTrigger,
} from "@workspace/ui/components/faceted";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { ChevronDown, Sparkles } from "lucide-react";

import { OptionPicker } from "@/components/molecules/option-picker";
import {
  draftCategories,
  draftFieldLabels,
  draftInstructionsLimit,
  draftPlants,
  draftTitleLimit,
  isDraftFieldValue,
  type DraftField,
  type DraftFields,
} from "@/lib/rfq-draft";

const categoryItems = [
  { value: "", label: "Choose a category" },
  ...draftCategories.map((category) => ({ value: category, label: category })),
];

export function RfqDraftFields({
  fields,
  onChange,
  disabled,
  highlighted,
}: {
  fields: DraftFields;
  onChange: <K extends DraftField>(field: K, value: DraftFields[K]) => void;
  disabled: boolean;
  highlighted: DraftField[];
}) {
  const aiDescriptionId = "draft-ai-edit-description";
  const descriptionFor = (field: DraftField) =>
    highlighted.includes(field) ? aiDescriptionId : undefined;
  const fieldLabel = (field: DraftField, className = "") => (
    <span className={`flex w-full min-w-0 items-center gap-1 ${className}`}>
      <span>{draftFieldLabels[field]}</span>
      {highlighted.includes(field) && (
        <span
          className="ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-primary-foreground/25 bg-primary"
          title="Edited by AI"
        >
          <Sparkles
            aria-hidden="true"
            className="size-3.5 text-primary-foreground"
          />
        </span>
      )}
    </span>
  );
  const fieldClass = "grid items-start gap-1.5 rounded-md p-1 text-sm font-medium";

  return (
    <fieldset
      disabled={disabled}
      className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <span id={aiDescriptionId} hidden>
        Edited by AI
      </span>
      <label
        className={`${fieldClass} sm:col-span-2`}
        htmlFor="draft-title"
      >
        {fieldLabel("title")}
        <Input
          id="draft-title"
          aria-describedby={descriptionFor("title")}
          value={fields.title}
          placeholder="e.g. Control Panel Assemblies"
          maxLength={draftTitleLimit}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className={fieldClass} htmlFor="draft-category">
        {fieldLabel("category")}
        <OptionPicker
          id="draft-category"
          label={draftFieldLabels.category}
          items={categoryItems}
          value={fields.category}
          onValueChange={(category) => onChange("category", category)}
          disabled={disabled}
          className="w-full"
          ariaDescribedBy={descriptionFor("category")}
        />
      </label>
      <label className={fieldClass} htmlFor="draft-deadline">
        {fieldLabel("dueDate")}
        <Input
          id="draft-deadline"
          aria-describedby={descriptionFor("dueDate")}
          type="date"
          max="9999-12-31"
          value={fields.dueDate}
          onChange={(event) => {
            const { value } = event.currentTarget;
            if (isDraftFieldValue("dueDate", value)) onChange("dueDate", value);
          }}
        />
      </label>
      <div className={`${fieldClass} min-w-0`}>
        <span id="draft-plants-label">{fieldLabel("plants")}</span>
        <Faceted
          multiple
          value={fields.plants}
          onValueChange={(value) =>
            onChange("plants", [...(value ?? [])].sort())
          }
        >
          <FacetedTrigger
            render={
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                aria-labelledby="draft-plants-label draft-plants-value"
                aria-describedby={descriptionFor("plants")}
                className="w-full justify-between font-normal"
              />
            }
          >
            <span id="draft-plants-value" className="truncate">
              {fields.plants.join(", ") || "Choose plants"}
            </span>
            <ChevronDown aria-hidden="true" className="opacity-50" />
          </FacetedTrigger>
          <FacetedContent className="w-(--anchor-width) min-w-48">
            <FacetedInput
              aria-label="Find a plant"
              placeholder="Find a plant…"
            />
            <FacetedList className="max-h-[min(18rem,calc(var(--available-height)-2.25rem))]">
              <FacetedEmpty>No plants found.</FacetedEmpty>
              <FacetedGroup>
                {draftPlants.map((plant) => (
                  <FacetedItem key={plant} value={plant}>
                    {plant}
                  </FacetedItem>
                ))}
              </FacetedGroup>
            </FacetedList>
          </FacetedContent>
        </Faceted>
      </div>
      <label className="flex items-center gap-2 self-end rounded-md p-1 pb-3 text-sm font-medium">
        <Checkbox
          aria-label={draftFieldLabels.urgent}
          aria-describedby={descriptionFor("urgent")}
          checked={fields.urgent}
          disabled={disabled}
          onCheckedChange={(value) => onChange("urgent", value === true)}
        />
        {fieldLabel("urgent", "flex-1")}
      </label>
      <label
        className={`${fieldClass} sm:col-span-2`}
        htmlFor="draft-instructions"
      >
        {fieldLabel("instructions")}
        <Textarea
          id="draft-instructions"
          aria-describedby={descriptionFor("instructions")}
          rows={4}
          value={fields.instructions}
          maxLength={draftInstructionsLimit}
          onChange={(event) => onChange("instructions", event.target.value)}
        />
      </label>
    </fieldset>
  );
}
