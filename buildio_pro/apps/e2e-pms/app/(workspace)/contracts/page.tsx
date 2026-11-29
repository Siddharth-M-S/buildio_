import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import Link from "next/link";

import { requireSession } from "@/lib/session";
import {
  formatPrice,
  formatSourcingDate,
  todayUtc,
} from "@/lib/sourcing-format";
import {
  getContractRenewalCount,
  getContracts,
} from "@/lib/sourcing-registers";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSession();
  const params = await searchParams;
  const q = (first(params.q) ?? "").trim();
  const expiry = first(params.expiry) === "soon" ? "soon" : "";
  const asOf = todayUtc();
  const result = getContracts({
    q,
    expiry,
    page: Number(first(params.page)),
    asOf,
  });
  const query = { ...(q ? { q } : {}), ...(expiry ? { expiry } : {}) };
  const range =
    result.total > result.pageSize
      ? `${(result.page - 1) * result.pageSize + 1}–${(result.page - 1) * result.pageSize + result.records.length} of ${result.total}`
      : `${result.total} ${result.total === 1 ? "contract" : "contracts"}`;

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Contracts</h1>
          <p className="muted">
            Review annual commitments and upcoming contract renewals.
          </p>
        </div>
        <Link className="tag" data-tone="warning" href="/contracts?expiry=soon">
          {getContractRenewalCount(asOf)} renewals due in 30 days
        </Link>
      </header>
      <section className="data-panel" aria-label="Contract register">
        <form
          key={JSON.stringify(query)}
          className="filters"
          action="/contracts"
          method="get"
        >
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Number or supplier"
            />
          </label>
          <label>
            Expiry
            <select name="expiry" defaultValue={expiry}>
              <option value="">All contracts</option>
              <option value="soon">Signed · due in 30 days</option>
            </select>
          </label>
          <button className="workspace-button" type="submit">
            Apply
          </button>
          {(q || expiry) && (
            <Link
              className="workspace-button"
              data-variant="outline"
              href="/contracts"
            >
              Reset
            </Link>
          )}
        </form>
        <Table aria-label="Contracts" className="min-w-[770px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Contract</TableHead>
              <TableHead scope="col">Supplier</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Starts</TableHead>
              <TableHead scope="col">Ends</TableHead>
              <TableHead scope="col">Lines</TableHead>
              <TableHead scope="col">Annual amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.records.map((contract) => (
              <TableRow key={contract.id}>
                <TableCell>
                  <span className="table-primary">{contract.number}</span>
                </TableCell>
                <TableCell>
                  <Link
                    className="table-primary"
                    href={{
                      pathname: "/suppliers",
                      query: { q: contract.supplierCode },
                    }}
                  >
                    {contract.supplier}
                  </Link>
                  <span className="table-secondary">
                    {contract.supplierCode}
                  </span>
                </TableCell>
                <TableCell>
                  <span
                    className="tag"
                    data-tone={
                      contract.status === "Signed"
                        ? "good"
                        : contract.status === "Draft"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {contract.status}
                  </span>
                </TableCell>
                <TableCell>
                  <time dateTime={contract.startsOn}>
                    {formatSourcingDate(contract.startsOn)}
                  </time>
                </TableCell>
                <TableCell>
                  <time dateTime={contract.endsOn}>
                    {formatSourcingDate(contract.endsOn)}
                  </time>
                  {Boolean(contract.renewsSoon) && (
                    <span className="table-secondary">
                      <span className="tag" data-tone="warning">
                        Renewal due
                      </span>
                    </span>
                  )}
                </TableCell>
                <TableCell>{contract.lineCount}</TableCell>
                <TableCell>
                  {formatPrice(contract.annualAmountMinor, contract.currency)}
                </TableCell>
              </TableRow>
            ))}
            {!result.records.length && (
              <TableRow>
                <TableCell colSpan={7}>
                  <p className="empty-state">
                    No contracts match these filters.
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <footer className="table-footer">
          <span>{range}</span>
          {result.pageCount > 1 && (
            <nav aria-label="Contract pages">
              <span>
                Page {result.page} of {result.pageCount}
              </span>
              {result.page > 1 && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={{
                    pathname: "/contracts",
                    query: { ...query, page: result.page - 1 },
                  }}
                >
                  Previous
                </Link>
              )}
              {result.page < result.pageCount && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={{
                    pathname: "/contracts",
                    query: { ...query, page: result.page + 1 },
                  }}
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </footer>
      </section>
    </>
  );
}
