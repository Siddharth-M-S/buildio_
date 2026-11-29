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
import { formatSourcingDate, todayUtc } from "@/lib/sourcing-format";
import { getSupplierRiskCounts, getSuppliers } from "@/lib/sourcing-registers";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;
const tone = (value: string) =>
  value === "Approved" || value === "Low"
    ? "good"
    : value === "High" || value === "Suspended"
      ? "danger"
      : value === "Medium" || value === "Conditional"
        ? "warning"
        : "neutral";

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSession();
  const params = await searchParams;
  const q = (first(params.q) ?? "").trim();
  const riskCounts = getSupplierRiskCounts();
  const risks = riskCounts.map(({ risk }) => risk);
  const highRisk = riskCounts.find(({ risk }) => risk === "High")?.count ?? 0;
  const asOf = todayUtc();
  const cutoff = new Date(`${asOf}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() + 30);
  const upcoming = cutoff.toISOString().slice(0, 10);
  const requestedRisk = first(params.risk) ?? "";
  const risk = risks.includes(requestedRisk) ? requestedRisk : "";
  const result = getSuppliers({
    q,
    risk,
    page: Number(first(params.page)),
    asOf,
  });
  const query = { ...(q ? { q } : {}), ...(risk ? { risk } : {}) };
  const range =
    result.total > result.pageSize
      ? `${(result.page - 1) * result.pageSize + 1}–${(result.page - 1) * result.pageSize + result.records.length} of ${result.total}`
      : `${result.total} ${result.total === 1 ? "supplier" : "suppliers"}`;

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Suppliers</h1>
          <p className="muted">
            Review supplier approvals, risk, and certification status.
          </p>
        </div>
        <Link className="tag" data-tone="danger" href="/suppliers?risk=High">
          {highRisk} high-risk suppliers
        </Link>
      </header>
      <section className="data-panel" aria-label="Supplier directory">
        <form
          key={JSON.stringify(query)}
          className="filters"
          action="/suppliers"
          method="get"
        >
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Name or supplier code"
            />
          </label>
          <label>
            Risk
            <select name="risk" defaultValue={risk}>
              <option value="">All risk levels</option>
              {risks.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <button className="workspace-button" type="submit">
            Apply
          </button>
          {(q || risk) && (
            <Link
              className="workspace-button"
              data-variant="outline"
              href="/suppliers"
            >
              Reset
            </Link>
          )}
        </form>
        <Table aria-label="Suppliers" className="min-w-[710px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Supplier</TableHead>
              <TableHead scope="col">Group</TableHead>
              <TableHead scope="col">Region</TableHead>
              <TableHead scope="col">Approval</TableHead>
              <TableHead scope="col">Risk</TableHead>
              <TableHead scope="col">Nearest certification</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.records.map((supplier) => {
              const certTone =
                !supplier.validThrough || supplier.validThrough < asOf
                  ? "danger"
                  : supplier.validThrough <= upcoming
                    ? "warning"
                    : "good";
              return (
                <TableRow key={supplier.id}>
                  <TableCell>
                    <span className="table-primary">{supplier.name}</span>
                    <span className="table-secondary">{supplier.code}</span>
                  </TableCell>
                  <TableCell>{supplier.groupName}</TableCell>
                  <TableCell>{supplier.region}</TableCell>
                  <TableCell>
                    <span className="tag" data-tone={tone(supplier.approval)}>
                      {supplier.approval}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="tag" data-tone={tone(supplier.risk)}>
                      {supplier.risk}
                    </span>
                  </TableCell>
                  <TableCell>
                    {supplier.certification && supplier.validThrough ? (
                      <>
                        <span className="table-primary">
                          {supplier.certification}
                        </span>
                        <span className="table-secondary">
                          <time dateTime={supplier.validThrough}>
                            {formatSourcingDate(supplier.validThrough)}
                          </time>{" "}
                          ·{" "}
                          <span className="tag" data-tone={certTone}>
                            {certTone === "danger"
                              ? "Expired"
                              : certTone === "warning"
                                ? "Due soon"
                                : "Valid"}
                          </span>
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!result.records.length && (
              <TableRow>
                <TableCell colSpan={6}>
                  <p className="empty-state">
                    No suppliers match these filters.
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <footer className="table-footer">
          <span>{range}</span>
          {result.pageCount > 1 && (
            <nav aria-label="Supplier pages">
              <span>
                Page {result.page} of {result.pageCount}
              </span>
              {result.page > 1 && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={{
                    pathname: "/suppliers",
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
                    pathname: "/suppliers",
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
