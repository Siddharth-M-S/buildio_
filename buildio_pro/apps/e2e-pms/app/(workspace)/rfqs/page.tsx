import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { RfqTable } from "@/components/molecules/rfq-table";
import { WorkspaceFilterFields } from "@/components/molecules/workspace-filter-fields";
import { getRfqs, getRfqStatusCounts } from "@/lib/rfqs";
import { requireSession } from "@/lib/session";
import { todayUtc } from "@/lib/sourcing-format";
import {
  firstValue,
  getRfqFilters,
  readFilters,
  type SearchParams,
} from "@/lib/workspace-filters";

export default async function RfqsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSession();
  const params = await searchParams;
  const asOf = todayUtc();
  const statuses = getRfqStatusCounts();
  const filters = getRfqFilters(statuses);
  const query = readFilters(filters, params);
  const { records, total, page, pageSize, pageCount } = getRfqs({
    ...query,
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
          key={JSON.stringify(query)}
          className="filters"
          action="/rfqs"
          method="get"
        >
          <WorkspaceFilterFields filters={filters} values={query} />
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
