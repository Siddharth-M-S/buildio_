import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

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
}: {
  records: Rfq[];
  asOf: string;
  label: string;
  emptyMessage?: string;
  compact?: boolean;
}) {
  return (
    <Table
      aria-label={label}
      className={compact ? "priority-table" : "min-w-[680px]"}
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
                <Link
                  href={`/rfqs/${rfq.number}`}
                  className="table-primary inline-flex items-center gap-1.5 whitespace-normal"
                >
                  {rfq.title}
                  <ArrowUpRight
                    className="size-3 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
                <span className="table-secondary font-mono">{rfq.number}</span>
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
  );
}
