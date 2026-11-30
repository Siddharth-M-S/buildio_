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
import { getVoiceCommandHistory } from "@/lib/voice-command-history";
import { firstValue, type SearchParams } from "@/lib/workspace-filters";

const outcomes = {
  success: "Completed",
  clarification: "Needs clarification",
  error: "Failed",
  timeout: "Timed out",
  cancelled: "Cancelled",
} as const;

function localDateHeading(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function localTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}

export default async function CommandHistoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { user } = await requireSession();
  const params = await searchParams;
  const { rows, total, page, pageCount } = await getVoiceCommandHistory(
    user.id,
    Number(firstValue(params.page)),
  );
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const group = groups.get(row.localDate);
    if (group) group.push(row);
    else groups.set(row.localDate, [row]);
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Command history</h1>
          <p className="muted">Voice commands submitted from this account.</p>
        </div>
        <span className="date-stamp">
          {total} {total === 1 ? "command" : "commands"}
        </span>
      </header>
      <section className="data-panel" aria-label="Voice command history">
        {groups.size === 0 ? (
          <p className="px-5 py-8 text-center text-muted-foreground">
            No voice commands recorded yet.
          </p>
        ) : (
          Array.from(groups, ([date, group]) => (
            <section
              key={date}
              className="border-b last:border-b-0"
              aria-labelledby={`history-${date}`}
            >
              <h2
                id={`history-${date}`}
                className="px-5 pt-5 pb-2 text-sm font-semibold"
              >
                <time dateTime={date}>{localDateHeading(date)}</time>
              </h2>
              <Table className="min-w-[620px]">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Time</TableHead>
                    <TableHead scope="col">Submitted command</TableHead>
                    <TableHead scope="col">Outcome</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <time dateTime={row.submittedAt}>
                          {localTime(row.submittedAt, row.timeZone)}
                        </time>
                      </TableCell>
                      <TableCell className="wrap-anywhere whitespace-pre-wrap">
                        {row.text}
                      </TableCell>
                      <TableCell>{outcomes[row.outcome]}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          ))
        )}
        {pageCount > 1 && (
          <footer className="table-footer">
            <span>
              Page {page} of {pageCount}
            </span>
            <nav aria-label="Command history pagination" className="flex gap-2">
              {page > 1 && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={`/command-history?page=${page - 1}`}
                >
                  Previous
                </Link>
              )}
              {page < pageCount && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={`/command-history?page=${page + 1}`}
                >
                  Next
                </Link>
              )}
            </nav>
          </footer>
        )}
      </section>
    </>
  );
}
