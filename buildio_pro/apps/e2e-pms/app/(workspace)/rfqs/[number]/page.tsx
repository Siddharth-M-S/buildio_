import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RfqStatus } from "@/components/molecules/rfq-table";
import { getRfqDetail } from "@/lib/rfq-detail";
import { requireSession } from "@/lib/session";
import { formatPrice, formatSourcingDate } from "@/lib/sourcing-format";

export default async function RfqDetailPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  await requireSession();
  const { number } = await params;
  const detail = getRfqDetail(number);
  if (!detail) notFound();
  const { rfq, lines, quotes, contracts } = detail;

  return (
    <>
      <header className="pms-fade page-heading">
        <div>
          <Link href="/rfqs" className="back-link">
            <ArrowLeft className="size-4" aria-hidden="true" /> Requests for
            quotes
          </Link>
          <p className="table-secondary font-mono">{rfq.number}</p>
          <h1 className="pms-rfq-detail-title">{rfq.title}</h1>
          <p className="muted">
            {rfq.plant} · Buyer {rfq.buyer}
          </p>
        </div>
        <RfqStatus status={rfq.status} />
      </header>
      <dl className="data-panel detail-facts">
        <div>
          <dt>Due date</dt>
          <dd>
            <time dateTime={rfq.dueOn}>{formatSourcingDate(rfq.dueOn)}</time>
          </dd>
        </div>
        <div>
          <dt>Issued</dt>
          <dd>
            <time dateTime={rfq.issuedOn}>
              {formatSourcingDate(rfq.issuedOn)}
            </time>
          </dd>
        </div>
        <div>
          <dt>Suppliers responded</dt>
          <dd>
            {rfq.supplierResponses} of {rfq.invitedSuppliers}
          </dd>
        </div>
        <div>
          <dt>Part lines</dt>
          <dd>{lines.length}</dd>
        </div>
      </dl>

      <section className="pms-fade data-panel">
        <header className="panel-heading">
          <h2>Requested parts</h2>
        </header>
        <Table aria-label="Requested parts" className="min-w-[460px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Part</TableHead>
              <TableHead scope="col">Category</TableHead>
              <TableHead scope="col">Quantity</TableHead>
              <TableHead scope="col">Target unit price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line) => (
              <TableRow key={line.code}>
                <TableCell>
                  <span className="table-primary">{line.name}</span>
                  <span className="table-secondary font-mono">{line.code}</span>
                </TableCell>
                <TableCell>{line.category}</TableCell>
                <TableCell>{line.quantity.toLocaleString("en-IN")}</TableCell>
                <TableCell>
                  {formatPrice(line.targetPriceMinor, rfq.currency)}
                </TableCell>
              </TableRow>
            ))}
            {lines.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>
                  <p className="empty-state">No parts listed.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>

      <section className="pms-fade data-panel">
        <header className="panel-heading">
          <div>
            <h2>Supplier quotes</h2>
            <p className="muted">Compare unit prices and lead times by part.</p>
          </div>
        </header>
        <Table aria-label="Supplier quotes" className="min-w-[680px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Supplier</TableHead>
              <TableHead scope="col">Part</TableHead>
              <TableHead scope="col">Unit price</TableHead>
              <TableHead scope="col">Vs. target</TableHead>
              <TableHead scope="col">Lead time</TableHead>
              <TableHead scope="col">Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quotes.map((quote) => {
              const change = quote.unitPriceMinor / quote.targetPriceMinor - 1;
              return (
                <TableRow key={`${quote.part}-${quote.supplierCode}`}>
                  <TableCell>
                    <Link
                      href={{
                        pathname: "/suppliers",
                        query: { q: quote.supplierCode },
                      }}
                      className="table-primary"
                    >
                      {quote.supplier}
                    </Link>
                    {quote.awardedOn && (
                      <span className="tag mt-1.5" data-tone="good">
                        Awarded
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono">{quote.part}</TableCell>
                  <TableCell>
                    {formatPrice(quote.unitPriceMinor, rfq.currency)}
                  </TableCell>
                  <TableCell>
                    <span
                      className="tag"
                      data-tone={change > 0 ? "warning" : "good"}
                    >
                      {new Intl.NumberFormat("en-IN", {
                        style: "percent",
                        maximumFractionDigits: 1,
                        signDisplay: "exceptZero",
                      }).format(change)}
                    </span>
                  </TableCell>
                  <TableCell>{quote.leadTimeDays} days</TableCell>
                  <TableCell>
                    <time dateTime={quote.submittedOn}>
                      {formatSourcingDate(quote.submittedOn)}
                    </time>
                  </TableCell>
                </TableRow>
              );
            })}
            {quotes.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>
                  <p className="empty-state">No supplier quotes received.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>

      <section className="pms-fade data-panel">
        <header className="panel-heading">
          <div>
            <h2>Related contracts</h2>
            <p className="muted">
              Contracts covering requested parts at this plant from invited
              suppliers.
            </p>
          </div>
        </header>
        <Table aria-label="Related contracts" className="min-w-[530px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Contract</TableHead>
              <TableHead scope="col">Supplier</TableHead>
              <TableHead scope="col">Matching parts</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Ends</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contracts.map((contract) => (
              <TableRow key={contract.number}>
                <TableCell>
                  <Link
                    href={{
                      pathname: "/contracts",
                      query: { q: contract.number },
                    }}
                    className="table-primary font-mono"
                  >
                    {contract.number}
                  </Link>
                </TableCell>
                <TableCell>{contract.supplier}</TableCell>
                <TableCell>{contract.matchingParts}</TableCell>
                <TableCell>{contract.status}</TableCell>
                <TableCell>
                  <time dateTime={contract.endsOn}>
                    {formatSourcingDate(contract.endsOn)}
                  </time>
                </TableCell>
              </TableRow>
            ))}
            {contracts.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <p className="empty-state">
                    No contracts match these parts and invited suppliers at this
                    plant.
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </>
  );
}
