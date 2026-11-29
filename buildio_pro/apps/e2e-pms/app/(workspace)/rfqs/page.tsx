import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { RfqTable } from "@/components/molecules/rfq-table";
import {
  attentionOptions,
  getRfqCategories,
  getRfqPlants,
  getRfqs,
  getRfqStatusCounts,
} from "@/lib/rfqs";
import { requireSession } from "@/lib/session";
import { todayUtc } from "@/lib/sourcing-format";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function RfqsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSession();
  const params = await searchParams;
  const asOf = todayUtc();
  const q = (firstValue(params.q) ?? "").trim();
  const attention = attentionOptions.find(
    ({ value }) => value === firstValue(params.attention),
  )?.value;
  const statuses = getRfqStatusCounts();
  const filters = [
    {
      name: "plant",
      label: "Plant",
      all: "All plants",
      options: getRfqPlants(),
    },
    {
      name: "status",
      label: "Status",
      all: "All statuses",
      options: statuses.map(({ status }) => status),
    },
    {
      name: "category",
      label: "Part category",
      all: "All categories",
      options: getRfqCategories(),
    },
  ].map((filter) => {
    const value = firstValue(params[filter.name]) ?? "";
    return { ...filter, selected: filter.options.includes(value) ? value : "" };
  });
  const query = Object.fromEntries(
    filters
      .filter(({ selected }) => selected)
      .map(({ name, selected }) => [name, selected]),
  );
  const { records, total, page, pageSize, pageCount } = getRfqs({
    ...query,
    q,
    attention,
    page: Number(firstValue(params.page)),
    asOf,
  });

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Requests for quotes</h1>
          <p className="muted">
            Track deadlines, supplier participation, and sourcing decisions.
          </p>
        </div>
        <span className="date-stamp">
          {statuses.reduce((count, entry) => count + entry.count, 0)} total RFQs
        </span>
      </header>
      <section className="data-panel">
        <form
          key={JSON.stringify([q, query, attention])}
          className="filters"
          action="/rfqs"
          method="get"
        >
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="RFQ number or title"
            />
          </label>
          {filters.map(({ name, label, all, options, selected }) => (
            <label key={name}>
              {label}
              <select name={name} defaultValue={selected}>
                <option value="">{all}</option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Follow-up
            <select name="attention" defaultValue={attention ?? ""}>
              <option value="">All RFQs</option>
              {attentionOptions.map(({ value, label }) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Apply filters</button>
          <Link
            className="workspace-button"
            data-variant="outline"
            href="/rfqs"
          >
            Reset
          </Link>
        </form>
        <RfqTable records={records} asOf={asOf} label="Requests for quotes" />
        <footer className="table-footer">
          <p>
            {total > pageSize
              ? `${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + records.length} of ${total} RFQs`
              : `${total} ${total === 1 ? "RFQ" : "RFQs"}`}
          </p>
          {pageCount > 1 && (
            <nav
              aria-label="RFQ pagination"
              className="flex flex-wrap items-center gap-3"
            >
              {page > 1 && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={{
                    pathname: "/rfqs",
                    query: {
                      ...query,
                      ...(q && { q }),
                      attention,
                      page: page - 1,
                    },
                  }}
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" /> Previous
                </Link>
              )}
              <span>
                Page {page} of {pageCount}
              </span>
              {page < pageCount && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={{
                    pathname: "/rfqs",
                    query: {
                      ...query,
                      ...(q && { q }),
                      attention,
                      page: page + 1,
                    },
                  }}
                >
                  Next <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              )}
            </nav>
          )}
        </footer>
      </section>
    </>
  );
}
