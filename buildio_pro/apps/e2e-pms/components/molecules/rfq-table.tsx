import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { ArrowUpRight } from "lucide-react";

import { RfqDetailLink } from "@/components/molecules/rfq-detail-link";
import type { Rfq } from "@/lib/rfqs";
import { formatSourcingDate } from "@/lib/sourcing-format";

export function RfqStatus({ status }: { status: string }) {
  const tones: Record<string, string> = {
    Open: "info",
    Awarded: "good",
    Cancelled: "danger",
  };
  return (
    <span className="tag" data-tone={tones[status] ?? "neutral"}>
      {status}
    </span>
  );
}

export function RfqTable({
  records,
  asOf,
  label,
  emptyMessage = "No RFQs match these filters.",
  compact = false,
  mobileCards = false,
}: {
  records: Rfq[];
  asOf: string;
  label: string;
  emptyMessage?: string;
  compact?: boolean;
  mobileCards?: boolean;
}) {
  return (
    <div className={`rfq-results${mobileCards ? " rfq-mobile-enabled" : ""}`}>
      <Table
        aria-label={label}
        className={`rfq-desktop-table ${compact ? "priority-table" : "min-w-[680px]"}`}
      >
        <TableHeader>
          <TableRow>
            <TableHead scope="col">RFQ</TableHead>
            <TableHead scope="col">Plant / Buyer</TableHead>
            <TableHead scope="col">Due date</TableHead>
            <TableHead scope="col">Responses</TableHead>
            <TableHead scope="col">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((rfq) => {
            const overdue = rfq.status === "Open" && rfq.dueOn < asOf;
            return (
              <TableRow key={rfq.id}>
                <TableCell>
                  <RfqDetailLink
                    number={rfq.number}
                    title={rfq.title}
                    className="table-primary inline-flex items-center gap-1.5 whitespace-normal"
                  >
                    <ArrowUpRight
                      className="size-3 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </RfqDetailLink>
                  <span className="table-secondary font-mono">
                    {rfq.number}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="table-primary">{rfq.plant}</span>
                  <span className="table-secondary">{rfq.buyer}</span>
                </TableCell>
                <TableCell>
                  <time
                    className={
                      overdue ? "font-medium text-destructive" : undefined
                    }
                    dateTime={rfq.dueOn}
                  >
                    {formatSourcingDate(rfq.dueOn)}
                  </time>
                  {overdue && (
                    <span className="table-secondary text-destructive">
                      Overdue
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <span className="font-semibold tabular-nums">
                    {rfq.supplierResponses}
                  </span>
                  <span className="muted tabular-nums">
                    {" "}
                    / {rfq.invitedSuppliers}
                  </span>
                  <span className="sr-only"> suppliers responded</span>
                </TableCell>
                <TableCell>
                  <RfqStatus status={rfq.status} />
                </TableCell>
              </TableRow>
            );
          })}
          {records.length === 0 && (
            <TableRow>
              <TableCell colSpan={5}>
                <p className="empty-state">{emptyMessage}</p>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {mobileCards && (
        <ul className="rfq-mobile-cards" aria-label={label}>
          {records.map((rfq) => {
            const overdue = rfq.status === "Open" && rfq.dueOn < asOf;
            return (
              <li key={rfq.id}>
                <RfqDetailLink
                  number={rfq.number}
                  title={rfq.title}
                  className="rfq-mobile-title"
                >
                  <ArrowUpRight
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                </RfqDetailLink>
                <div className="flex items-center justify-between gap-2">
                  <span className="rfq-mobile-number">{rfq.number}</span>
                  <RfqStatus status={rfq.status} />
                </div>
                <div className="rfq-mobile-meta">
                  <span>
                    {rfq.plant} · {rfq.buyer}
                  </span>
                  <span>
                    <time
                      className={overdue ? "text-destructive" : undefined}
                      dateTime={rfq.dueOn}
                    >
                      Due {formatSourcingDate(rfq.dueOn)}
                    </time>
                    {overdue && " · Overdue"}
                  </span>
                  <span>
                    {rfq.supplierResponses} / {rfq.invitedSuppliers} responses
                  </span>
                </div>
              </li>
            );
          })}
          {records.length === 0 && (
            <li className="empty-state">{emptyMessage}</li>
          )}
        </ul>
      )}
    </div>
  );
}
