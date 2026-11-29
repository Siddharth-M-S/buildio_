import {
  attentionOptions,
  getRfqCategories,
  getRfqPlants,
  getRfqStatusCounts,
} from "./rfqs.ts";
import { getSupplierRiskCounts } from "./sourcing-registers.ts";

export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export type WorkspaceFilter = { name: string; label: string } & (
  | { placeholder: string }
  | { all: string; options: readonly { value: string; label: string }[] }
);

function options(values: string[]) {
  return values.map((value) => ({ value, label: value }));
}

export function getRfqFilters(statuses = getRfqStatusCounts()) {
  return [
    { name: "q", label: "Search", placeholder: "RFQ number or title" },
    {
      name: "plant",
      label: "Plant",
      all: "All plants",
      options: options(getRfqPlants()),
    },
    {
      name: "status",
      label: "Status",
      all: "All statuses",
      options: options(statuses.map(({ status }) => status)),
    },
    {
      name: "category",
      label: "Part category",
      all: "All categories",
      options: options(getRfqCategories()),
    },
    {
      name: "attention",
      label: "Follow-up",
      all: "All RFQs",
      options: attentionOptions,
    },
  ] as const satisfies readonly WorkspaceFilter[];
}

export function getSupplierFilters(risks = getSupplierRiskCounts()) {
  return [
    { name: "q", label: "Search", placeholder: "Name or supplier code" },
    {
      name: "risk",
      label: "Risk",
      all: "All risk levels",
      options: options(risks.map(({ risk }) => risk)),
    },
  ] as const satisfies readonly WorkspaceFilter[];
}

export const contractFilters = [
  { name: "q", label: "Search", placeholder: "Number or supplier" },
  {
    name: "expiry",
    label: "Expiry",
    all: "All contracts",
    options: [{ value: "soon", label: "Signed · due in 30 days" }],
  },
] as const satisfies readonly WorkspaceFilter[];

type FilterValue<F extends WorkspaceFilter> = F extends {
  options: readonly { value: infer V }[];
}
  ? V
  : string;

export function readFilters<const F extends WorkspaceFilter>(
  filters: readonly F[],
  params: Awaited<SearchParams>,
) {
  return Object.fromEntries(
    filters.flatMap((filter) => {
      const value = filterValue(filter, firstValue(params[filter.name]));
      return value ? [[filter.name, value]] : [];
    }),
  ) as { [Entry in F as Entry["name"]]?: FilterValue<Entry> };
}

export function filterValue(filter: WorkspaceFilter, value: unknown) {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (!text) return undefined;
  return "options" in filter
    ? filter.options.find((option) => option.value === text)?.value
    : text;
}

export function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function getVoicePages() {
  return [
    { path: "/dashboard", label: "Dashboard", filters: [] },
    {
      path: "/rfqs",
      label: "Requests for quotes (RFQs)",
      filters: getRfqFilters(),
    },
    { path: "/suppliers", label: "Suppliers", filters: getSupplierFilters() },
    { path: "/contracts", label: "Contracts", filters: contractFilters },
  ] satisfies {
    path: string;
    label: string;
    filters: readonly WorkspaceFilter[];
  }[];
}
