"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { WorkspaceFilterFields } from "@/components/molecules/workspace-filter-fields";
import type { RfqFilterFormState, RfqFilters } from "@/lib/rfq-filters";
import type { WorkspaceFilter } from "@/lib/workspace-filters";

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

export function RfqFilterForm({
  filters,
  values,
  plants,
  action,
  viewId,
}: RfqFilterFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [copyStatus, setCopyStatus] = useState("");
  const fields = state.fields ?? {};
  const fieldErrors = state.fieldErrors ?? {};
  const selectedPlants =
    state.plants ?? values.plants ?? (values.plant ? [values.plant] : []);
  const simpleValues: Record<string, string | undefined> = {
    q: fields.q ?? values.q,
    status: fields.status ?? values.status,
    category: fields.category ?? values.category,
    attention: fields.attention ?? values.attention,
  };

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
    <form action={formAction} className="filters">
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
      <fieldset className="text-xs text-muted-foreground">
        <legend className="font-medium">Plants</legend>
        <div className="flex min-h-[2.15rem] flex-wrap items-center gap-x-3 gap-y-1">
          {plants.map((plant) => (
            <label key={plant} className="flex items-center gap-2">
              <input
                className="size-4 min-h-0 p-0"
                type="checkbox"
                name="plant"
                value={plant}
                defaultChecked={selectedPlants.includes(plant)}
              />
              {plant}
            </label>
          ))}
        </div>
        {fieldErrors.plant && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.plant}
          </p>
        )}
      </fieldset>
      <label htmlFor="rfq-due-from">
        Due from
        <input
          id="rfq-due-from"
          name="dueFrom"
          type="date"
          defaultValue={fields.dueFrom ?? values.dueFrom ?? ""}
        />
        {fieldErrors.dueFrom && (
          <span className="text-sm text-destructive">
            {fieldErrors.dueFrom}
          </span>
        )}
      </label>
      <label htmlFor="rfq-due-to">
        Due to
        <input
          id="rfq-due-to"
          name="dueTo"
          type="date"
          defaultValue={fields.dueTo ?? values.dueTo ?? ""}
        />
        {fieldErrors.dueTo && (
          <span className="text-sm text-destructive">{fieldErrors.dueTo}</span>
        )}
      </label>
      <label htmlFor="rfq-max-supplier-responses">
        Maximum supplier responses
        <input
          id="rfq-max-supplier-responses"
          name="maxSupplierResponses"
          type="number"
          min={0}
          max={10000}
          defaultValue={
            fields.maxSupplierResponses ?? values.maxSupplierResponses ?? ""
          }
        />
        {fieldErrors.maxSupplierResponses && (
          <span className="text-sm text-destructive">
            {fieldErrors.maxSupplierResponses}
          </span>
        )}
      </label>
      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? "Applying…" : "Apply filters"}
      </button>
      <Link className="workspace-button" data-variant="outline" href="/rfqs">
        Reset
      </Link>
      {viewId && (
        <button
          className="workspace-button"
          data-variant="outline"
          type="button"
          onClick={copyLink}
        >
          Copy link
        </button>
      )}
      {viewId && (
        <span className="text-sm text-muted-foreground" role="status">
          {copyStatus}
        </span>
      )}
    </form>
  );
}
