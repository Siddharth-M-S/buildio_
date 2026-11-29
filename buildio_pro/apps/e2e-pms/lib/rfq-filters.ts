import {
  filterValue,
  getRfqFilters,
  readFilters,
} from "./workspace-filters.ts";

export type RfqFilters = ReturnType<typeof readRfqFilters> & {
  plants?: string[];
  dueFrom?: string;
  dueTo?: string;
  maxSupplierResponses?: number;
};

export type RfqFilterFormState = {
  error?: string;
  fields?: Record<string, string>;
  fieldErrors?: Record<string, string>;
  plants?: string[];
};

export function readRfqFilters(
  params: Record<string, string | string[] | undefined>,
  filters = getRfqFilters(),
) {
  return readFilters(filters, params);
}

export function parseRfqFilters(
  input: Partial<Record<keyof RfqFilters, unknown>>,
  filters = getRfqFilters(),
) {
  const fields: Record<string, string> = {};
  const values: RfqFilters = {};
  const simple: Record<string, string> = {};
  for (const field of filters) {
    const raw = input[field.name];
    if (raw == null || raw === "") continue;
    const value = filterValue(field, raw);
    if (value && value.length <= 200) simple[field.name] = value;
    else
      fields[field.name] =
        `Enter a valid value for ${field.label.toLowerCase()}.`;
  }
  Object.assign(values, readRfqFilters(simple, filters));

  if (input.plants != null) {
    const plantFilter = filters.find(({ name }) => name === "plant");
    const allowed = plantFilter?.name === "plant" ? plantFilter.options : [];
    if (
      !Array.isArray(input.plants) ||
      input.plants.length > allowed.length ||
      input.plants.some(
        (plant) => !allowed.some(({ value }) => value === plant),
      ) ||
      (input.plants.length > 0 && values.plant)
    ) {
      fields.plant = "Choose plants from the available options.";
    } else {
      const plants = [...new Set(input.plants)] as string[];
      if (plants.length === 1) values.plant = plants[0];
      if (plants.length > 1) values.plants = plants;
    }
  }

  for (const field of ["dueFrom", "dueTo"] as const) {
    const value = input[field];
    if (value == null || value === "") continue;
    if (typeof value !== "string" || !isCalendarDate(value)) {
      fields[field] = "Enter a valid date.";
    } else {
      values[field] = value;
    }
  }
  if (values.dueFrom && values.dueTo && values.dueFrom > values.dueTo) {
    fields.dueTo = "Enter a date on or after the start date.";
  }

  const max = input.maxSupplierResponses;
  if (max != null && max !== "") {
    const count =
      typeof max === "string" && /^\d{1,5}$/.test(max) ? Number(max) : max;
    if (
      typeof count !== "number" ||
      !Number.isInteger(count) ||
      count < 0 ||
      count > 10_000
    ) {
      fields.maxSupplierResponses = "Enter a whole number from 0 to 10,000.";
    } else {
      values.maxSupplierResponses = count;
    }
  }

  return Object.keys(fields).length ? { fields } : { values };
}

export function hasAdvancedRfqFilters(filters: RfqFilters) {
  return Boolean(
    filters.plants?.length ||
    filters.dueFrom ||
    filters.dueTo ||
    filters.maxSupplierResponses !== undefined,
  );
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
