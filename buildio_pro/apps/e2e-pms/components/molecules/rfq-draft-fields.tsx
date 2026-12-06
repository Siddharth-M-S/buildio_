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
import { ChevronDown } from "lucide-react";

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
  const fieldClass = (field: DraftField) =>
    `grid items-start gap-1.5 rounded-md p-1 text-sm font-medium ${highlighted.includes(field) ? "bg-primary/10 ring-1 ring-primary/30" : ""}`;

  return (
    <fieldset
      disabled={disabled}
      className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <label
        className={`${fieldClass("title")} sm:col-span-2`}
        htmlFor="draft-title"
      >
        {draftFieldLabels.title}
        <Input
          id="draft-title"
          value={fields.title}
          placeholder="e.g. Control Panel Assemblies"
          maxLength={draftTitleLimit}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className={fieldClass("category")} htmlFor="draft-category">
        {draftFieldLabels.category}
        <OptionPicker
          id="draft-category"
          label={draftFieldLabels.category}
          items={categoryItems}
          value={fields.category}
          onValueChange={(category) => onChange("category", category)}
          disabled={disabled}
          className="w-full"
        />
      </label>
      <label className={fieldClass("dueDate")} htmlFor="draft-deadline">
        {draftFieldLabels.dueDate}
        <Input
          id="draft-deadline"
          type="date"
          max="9999-12-31"
          value={fields.dueDate}
          onChange={(event) => {
            const { value } = event.currentTarget;
            if (isDraftFieldValue("dueDate", value)) onChange("dueDate", value);
          }}
        />
      </label>
      <div className={`${fieldClass("plants")} min-w-0`}>
        <span id="draft-plants-label">{draftFieldLabels.plants}</span>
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
      <label
        className={`${fieldClass("urgent")} flex items-center self-end pb-3`}
      >
        <Checkbox
          aria-label={draftFieldLabels.urgent}
          checked={fields.urgent}
          disabled={disabled}
          onCheckedChange={(value) => onChange("urgent", value === true)}
        />
        {draftFieldLabels.urgent}
      </label>
      <label
        className={`${fieldClass("instructions")} sm:col-span-2`}
        htmlFor="draft-instructions"
      >
        {draftFieldLabels.instructions}
        <Textarea
          id="draft-instructions"
          rows={4}
          value={fields.instructions}
          maxLength={draftInstructionsLimit}
          onChange={(event) => onChange("instructions", event.target.value)}
        />
      </label>
    </fieldset>
  );
}
