"use client";

import { SlidersHorizontal } from "@workspace/ui/components/animate-ui/icons/sliders-horizontal";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@workspace/ui/components/animate-ui/primitives/base/collapsible";
import { Button } from "@workspace/ui/components/button";
import { ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";

import { RfqPlantPicker } from "@/components/molecules/rfq-plant-picker";
import { WorkspaceFilterFields } from "@/components/molecules/workspace-filter-fields";
import type { RfqFilterFormState, RfqFilters } from "@/lib/rfq-filters";
import type { WorkspaceFilter } from "@/lib/workspace-filters";

const advancedFields = [
  { name: "dueFrom", label: "Due from", type: "date" },
  { name: "dueTo", label: "Due to", type: "date" },
  {
    name: "maxSupplierResponses",
    label: "Maximum supplier responses",
    type: "number",
    min: 0,
    max: 10000,
  },
] as const;

const reduceMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const media = window.matchMedia(reduceMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

type RfqFilterFormProps = {
  filters: readonly WorkspaceFilter[];
  values: RfqFilters;
  plants: string[];
  action: (
    previous: RfqFilterFormState,
    formData: FormData,
  ) => Promise<RfqFilterFormState>;
  viewId?: string;
};

export function RfqFilterForm(props: RfqFilterFormProps) {
  const { filters, values, plants, action, viewId } = props;
  const [state, formAction, pending] = useActionState(action, {});
  const [copyStatus, setCopyStatus] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const reduceMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(reduceMotionQuery).matches,
    () => true,
  );
  const fields = state.fields ?? {};
  const fieldErrors = state.fieldErrors ?? {};
  const selectedPlants =
    state.plants ?? values.plants ?? (values.plant ? [values.plant] : []);
  const simpleValues: Record<string, string | undefined> = {
    status: fields.status ?? values.status,
    category: fields.category ?? values.category,
    attention: fields.attention ?? values.attention,
  };
  const activeFilterCount =
    [
      values.status,
      values.category,
      values.attention,
      values.dueFrom,
      values.dueTo,
    ].filter(Boolean).length +
    (values.maxSupplierResponses !== undefined ? 1 : 0) +
    (values.plants?.length ?? (values.plant ? 1 : 0));
  const filterError = !filtersOpen
    ? (state.error ??
      Object.entries(fieldErrors).find(([field]) => field !== "q")?.[1])
    : undefined;

  async function copyLink() {
    if (!viewId) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/rfqs?view=${encodeURIComponent(viewId)}`,
      );
      setCopyStatus("Link copied.");
    } catch {
      setCopyStatus("Copy the link from your address bar.");
    }
  }

  return (
    <Collapsible
      open={filtersOpen}
      onOpenChange={setFiltersOpen}
      render={<form action={formAction} noValidate />}
    >
      <div className="rfq-toolbar">
        <div className="rfq-search">
          <input
            aria-describedby={fieldErrors.q ? "rfq-search-error" : undefined}
            aria-invalid={Boolean(fieldErrors.q)}
            aria-label="Search RFQs"
            name="q"
            type="search"
            defaultValue={fields.q ?? values.q ?? ""}
            placeholder="Search RFQs"
            title="Search by RFQ number or title"
          />
          <Button
            type="submit"
            aria-label="Search"
            variant="ghost"
            size="icon"
            className="shrink-0 max-sm:size-11"
            disabled={pending}
          >
            <Search aria-hidden="true" />
          </Button>
        </div>
        <CollapsibleTrigger
          aria-controls="rfq-filter-content"
          render={
            <Button
              className="group shrink-0 max-sm:h-11"
              type="button"
              variant="outline"
            />
          }
          aria-label={
            activeFilterCount
              ? `Filters, ${activeFilterCount} active`
              : undefined
          }
        >
          <SlidersHorizontal
            animate={filtersOpen && !reduceMotion}
            aria-hidden="true"
          />
          Filters
          {activeFilterCount > 0 && (
            <span
              key={activeFilterCount}
              aria-hidden="true"
              className="pms-fade rounded-full bg-muted px-1.5 text-xs tabular-nums"
            >
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            className="hidden motion-safe:transition-transform sm:block group-aria-expanded:rotate-180"
            aria-hidden="true"
          />
        </CollapsibleTrigger>
      </div>
      {fieldErrors.q && (
        <p
          id="rfq-search-error"
          className="px-4 pb-3 text-sm text-destructive"
          role="alert"
        >
          {fieldErrors.q}
        </p>
      )}
      {filterError && (
        <p className="px-4 pb-3 text-sm text-destructive" role="alert">
          {filterError}
        </p>
      )}
      <CollapsiblePanel
        id="rfq-filter-content"
        keepRendered
        aria-hidden={!filtersOpen}
        inert={!filtersOpen}
        initial={false}
        animate={
          filtersOpen
            ? { height: "auto", opacity: 1 }
            : { height: 0, opacity: 0 }
        }
        style={{ overflow: "hidden" }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
      >
        <div className="filters rfq-filter-content [&_[data-slot=select-trigger]]:w-full">
          <WorkspaceFilterFields filters={filters} values={simpleValues} />
          {filters
            .filter((filter) => fieldErrors[filter.name])
            .map((filter) => (
              <p
                key={filter.name}
                className="text-sm text-destructive"
                role="alert"
              >
                {fieldErrors[filter.name]}
              </p>
            ))}
          <RfqPlantPicker
            plants={plants}
            selectedPlants={selectedPlants}
            error={fieldErrors.plant}
          />
          {advancedFields.map(({ name, label, ...input }) => (
            <label key={name}>
              {label}
              <input
                {...input}
                name={name}
                defaultValue={fields[name] ?? values[name] ?? ""}
              />
              {fieldErrors[name] && (
                <span className="text-sm text-destructive">
                  {fieldErrors[name]}
                </span>
              )}
            </label>
          ))}
          {state.error && (
            <p className="text-sm text-destructive" role="alert">
              {state.error}
            </p>
          )}
          <div className="rfq-filter-actions">
            <button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? "Applying…" : "Apply filters"}
            </button>
            <Link
              className="workspace-button"
              data-variant="outline"
              href="/rfqs"
            >
              Reset
            </Link>
            {viewId && (
              <>
                <button
                  className="workspace-button"
                  data-variant="outline"
                  type="button"
                  onClick={copyLink}
                >
                  Copy link
                </button>
                <span className="text-sm text-muted-foreground" role="status">
                  <span key={copyStatus} className="pms-fade">
                    {copyStatus}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}
