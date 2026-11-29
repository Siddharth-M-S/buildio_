"use client";

import { Button } from "@workspace/ui/components/button";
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
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

type RfqPlantPickerProps = {
  plants: string[];
  selectedPlants: string[];
  error?: string;
};

export function RfqPlantPicker({
  plants,
  selectedPlants: initialSelectedPlants,
  error,
}: RfqPlantPickerProps) {
  const id = useId();
  const [selectedPlants, setSelectedPlants] = useState(initialSelectedPlants);

  return (
    <div className="grid min-w-0 gap-[0.3rem]">
      <span
        id={`${id}-label`}
        className="text-xs font-medium text-muted-foreground"
      >
        Plants
      </span>
      <Faceted
        multiple
        value={selectedPlants}
        onValueChange={(value) => setSelectedPlants(value ?? [])}
      >
        <FacetedTrigger
          render={
            <Button
              type="button"
              variant="outline"
              aria-labelledby={`${id}-label ${id}-value`}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
              className="group w-full justify-between bg-background font-normal text-foreground max-sm:h-11"
            />
          }
        >
          <span
            key={selectedPlants.length}
            id={`${id}-value`}
            className="pms-fade truncate"
          >
            {selectedPlants.length === 0
              ? "All plants"
              : `${selectedPlants.length} plants selected`}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 opacity-50 motion-safe:transition-transform group-aria-expanded:rotate-180"
          />
        </FacetedTrigger>
        <FacetedContent className="pms-plant-popup w-(--anchor-width) min-w-56">
          <FacetedInput
            aria-label="Find a plant"
            placeholder="Find a plant…"
            className="max-sm:text-base"
          />
          <FacetedList className="max-h-[min(18rem,calc(var(--available-height)-2.25rem))]">
            <FacetedEmpty>No plants found.</FacetedEmpty>
            <FacetedGroup>
              {plants.map((plant) => (
                <FacetedItem
                  key={plant}
                  value={plant}
                  className="max-sm:min-h-11"
                >
                  {plant}
                </FacetedItem>
              ))}
            </FacetedGroup>
          </FacetedList>
        </FacetedContent>
      </Faceted>
      {selectedPlants.map((plant) => (
        <input key={plant} type="hidden" name="plant" value={plant} />
      ))}
      {error && (
        <span
          id={`${id}-error`}
          className="text-sm text-destructive"
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
}
