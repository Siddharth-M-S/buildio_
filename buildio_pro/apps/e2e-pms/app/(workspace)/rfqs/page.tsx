import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

import { RfqFilterForm } from "@/components/molecules/rfq-filter-form";
import { RfqTable } from "@/components/molecules/rfq-table";
import { WorkspaceResults } from "@/components/molecules/workspace-results";
import { readRfqView } from "@/lib/rfq-filter-views";
import { readRfqFilters } from "@/lib/rfq-filters";
import { getRfqs, getRfqStatusCounts } from "@/lib/rfqs";
import { requireSession } from "@/lib/session";
import { todayUtc } from "@/lib/sourcing-format";
import {
  firstValue,
  getRfqFilters,
  type SearchParams,
} from "@/lib/workspace-filters";

import { applyRfqFilterForm } from "./filter-actions";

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
  const viewId = firstValue(params.view);
  const view = viewId === undefined ? undefined : await readRfqView(viewId);
  const query =
    view ?? (viewId === undefined ? readRfqFilters(params, filters) : {});
  const pageFilters = view
    ? { view: viewId }
    : viewId === undefined
      ? query
      : {};
  const plantFilter = filters.find(({ name }) => name === "plant");
  const { records, total, page, pageSize, pageCount } = getRfqs({
    ...query,
    page: Number(firstValue(params.page)),
    asOf,
  });

  return (
    <>
      <header className="page-heading">
        <h1 className="max-sm:text-2xl">Requests for quotes</h1>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">
            {total} {total === 1 ? "RFQ" : "RFQs"}
          </span>
          <Link
            href="/drafts/new"
            prefetch={false}
            className="workspace-button"
          >
            <Plus className="size-4" aria-hidden="true" /> New RFQ
          </Link>
        </div>
      </header>
      <section className="data-panel rfq-listing">
        <RfqFilterForm
          key={JSON.stringify([viewId, query])}
          filters={filters.filter(
            ({ name }) => name !== "plant" && name !== "q",
          )}
          values={query}
          plants={
            plantFilter?.name === "plant"
              ? plantFilter.options.map(({ value }) => value)
              : []
          }
          action={applyRfqFilterForm}
          viewId={view ? viewId : undefined}
        />
        {viewId !== undefined && !view && (
          <p className="px-4 pb-3 text-sm text-muted-foreground" role="status">
            This RFQ view is unavailable. Apply filters to create a new view.
          </p>
        )}
        <WorkspaceResults version={JSON.stringify([viewId, query, page])}>
          <RfqTable
            records={records}
            asOf={asOf}
            label="Requests for quotes"
            mobileCards
          />
        </WorkspaceResults>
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
                      ...pageFilters,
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
                      ...pageFilters,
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
