import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import Link from "next/link";

import { AiAuditConfig } from "@/components/molecules/ai-audit-config";
import { AiAuditDetails } from "@/components/molecules/ai-audit-details";
import { getAiAudit } from "@/lib/ai-audit";
import { requireSession } from "@/lib/session";
import { getVoiceModelOptions } from "@/lib/voice-model-catalog";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";
import { firstValue, type SearchParams } from "@/lib/workspace-filters";

function latencyStatus(ms: number) {
  if (ms < 1000) return { label: "Low latency", color: "bg-green-500" };
  if (ms < 3000) return { label: "Moderate latency", color: "bg-yellow-400" };
  if (ms < 5000) return { label: "High latency", color: "bg-orange-500" };
  return { label: "Very high latency", color: "bg-red-500" };
}

function AuditLatency({ ms }: { ms: number | null }) {
  if (ms === null) return "—";

  const { label, color } = latencyStatus(ms);

  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`size-2.5 shrink-0 rounded-full ${color}`}
      />
      <span className="sr-only">{label}: </span>
      {ms} ms
    </span>
  );
}

export default async function AiAuditPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { user } = await requireSession();
  const settings = await getVoiceSettings(user.id);
  const { options, updatedAt } = await getVoiceModelOptions();
  const params = await searchParams;
  const { rows, total, page, pageCount } = getAiAudit(
    user.id,
    Number(firstValue(params.page)),
  );

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>AI audit</h1>
          <p className="muted">
            Model calls from this account. Usage and cost appear when reported
            by the Gateway.
          </p>
          {process.env.E2E_PMS_DATABASE_PATH === ":memory:" && (
            <p className="muted">
              This deployment keeps audit records in memory for the current
              server instance.
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="date-stamp">
            {total} {total === 1 ? "call" : "calls"}
          </span>
          <AiAuditConfig
            settings={settings}
            options={options}
            updatedAt={updatedAt}
          />
        </div>
      </header>
      <section className="data-panel" aria-label="AI call history">
        <Table className="min-w-[850px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Started (UTC)</TableHead>
              <TableHead scope="col">Operation</TableHead>
              <TableHead scope="col">Outcome</TableHead>
              <TableHead scope="col">Model / provider</TableHead>
              <TableHead scope="col">Latency</TableHead>
              <TableHead scope="col">Tokens in / out / total</TableHead>
              <TableHead scope="col">Cost (USD)</TableHead>
              <TableHead scope="col">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const operationLabel =
                row.operation === "transcription"
                  ? "Transcription"
                  : "Voice command";

              return (
                <TableRow key={row.id}>
                  <TableCell>
                    {row.started_at.replace("T", " ").replace("Z", "")}
                  </TableCell>
                  <TableCell>{operationLabel}</TableCell>
                  <TableCell>{row.outcome}</TableCell>
                  <TableCell>
                    <span className="table-primary">{row.model}</span>
                    <span className="table-secondary">
                      {row.provider ?? "Provider unavailable"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <AuditLatency ms={row.latency_ms} />
                  </TableCell>
                  <TableCell>
                    {row.input_tokens === null &&
                    row.output_tokens === null &&
                    row.total_tokens === null
                      ? "Not reported"
                      : [row.input_tokens, row.output_tokens, row.total_tokens]
                          .map((count) => count ?? "—")
                          .join(" / ")}
                  </TableCell>
                  <TableCell>
                    {row.cost_usd === null ? "—" : `$${row.cost_usd}`}
                  </TableCell>
                  <TableCell>
                    <AiAuditDetails
                      callId={row.id}
                      operation={operationLabel}
                      details={row.details}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-8 text-center text-muted-foreground"
                >
                  No AI calls recorded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {pageCount > 1 && (
          <footer className="table-footer">
            <span>
              Page {page} of {pageCount}
            </span>
            <nav aria-label="Audit pagination" className="flex gap-2">
              {page > 1 && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={`/ai-audit?page=${page - 1}`}
                >
                  Previous
                </Link>
              )}
              {page < pageCount && (
                <Link
                  className="workspace-button"
                  data-variant="outline"
                  href={`/ai-audit?page=${page + 1}`}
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
