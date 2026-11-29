import { CountingNumber } from "@workspace/ui/components/animate-ui/primitives/texts/counting-number";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarClock,
  ClipboardList,
  FileText,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";

import { RfqTable } from "@/components/molecules/rfq-table";
import {
  getRfqAttentionCounts,
  getRfqPlants,
  getRfqs,
  getRfqStatusCounts,
} from "@/lib/rfqs";
import { requireSession } from "@/lib/session";
import { formatSourcingDate, todayUtc } from "@/lib/sourcing-format";
import { getWeeklyRfqActivity } from "@/lib/sourcing-overview";
import { getContractRenewalCount } from "@/lib/sourcing-registers";

const pipelineColors: Record<string, string> = {
  Open: "var(--primary)",
  Awarded: "var(--chart-2)",
  Closed: "var(--muted-foreground)",
  Draft: "var(--chart-5)",
  Cancelled: "var(--destructive)",
};

export default async function DashboardPage() {
  await requireSession();
  const asOf = todayUtc();
  const plants = getRfqPlants();
  const statusCounts = getRfqStatusCounts().sort((a, b) => b.count - a.count);
  const total = statusCounts.reduce((sum, { count }) => sum + count, 0);
  const open = statusCounts.find(({ status }) => status === "Open")?.count ?? 0;
  const { overdue, dueSoon, noResponse } = getRfqAttentionCounts(asOf);
  const priority = getRfqs({ attention: "priority", asOf });
  const activity = getWeeklyRfqActivity(asOf);
  const peak = Math.max(1, ...activity.map(({ count }) => count));
  const issued = activity.reduce((sum, { count }) => sum + count, 0);

  const metrics = [
    {
      label: "Open RFQs",
      value: open,
      hint: `${total} RFQs across ${plants.length} plants`,
      icon: ClipboardList,
      href: "/rfqs?status=Open",
      tone: "featured",
    },
    {
      label: "Due within 7 days",
      value: dueSoon,
      hint: "Open RFQs with upcoming deadlines",
      icon: CalendarClock,
      href: "/rfqs?attention=due-soon",
      tone: "warning",
    },
    {
      label: "Awaiting first response",
      value: noResponse,
      hint: "Open RFQs with zero supplier quotes",
      icon: MessageSquare,
      href: "/rfqs?attention=no-response",
      tone: "info",
    },
    {
      label: "Renewals due in 30 days",
      value: getContractRenewalCount(asOf),
      hint: "Signed contracts nearing expiry",
      icon: FileText,
      href: "/contracts?expiry=soon",
      tone: "good",
    },
  ];

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Sourcing overview</h1>
          <p className="muted">
            Track RFQ deadlines, supplier responses, and contract renewals.
          </p>
        </div>
        <span className="date-stamp">
          <CalendarDays aria-hidden="true" className="size-4" />{" "}
          <time dateTime={asOf}>{formatSourcingDate(asOf)}</time>
        </span>
      </header>

      <div className="pms-fade metric-grid" aria-label="Sourcing metrics">
        {metrics.map(({ label, value, hint, icon: Icon, href, tone }) => (
          <Link
            href={href}
            className="metric-card"
            data-tone={tone}
            key={label}
          >
            <span className="metric-head">
              <span className="metric-icon">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowUpRight className="size-4 opacity-65" aria-hidden="true" />
            </span>
            <span className="metric-label">{label}</span>
            <strong className="metric-value">
              <span className="motion-safe:sr-only">
                {value.toLocaleString("en-IN")}
              </span>
              <CountingNumber
                aria-hidden="true"
                className="motion-reduce:hidden"
                number={value}
                transition={{ stiffness: 240, damping: 32 }}
              />
            </strong>
            <span className="metric-note">{hint}</span>
          </Link>
        ))}
      </div>

      <div className="pms-fade overview-grid">
        <section className="data-panel">
          <header className="panel-heading">
            <div>
              <h2>RFQ activity</h2>
              <p className="muted">Requests issued by week</p>
            </div>
            <span className="date-stamp">Last 8 weeks</span>
          </header>
          <div className="activity-body">
            <p className="activity-total">
              <strong>{issued.toLocaleString("en-IN")}</strong> RFQs issued
            </p>
            <ol className="activity-chart" aria-label="RFQs issued each week">
              {activity.map(({ start, count }, index) => (
                <li key={start}>
                  <div className="chart-track">
                    <span
                      className="chart-value"
                      style={
                        {
                          "--bar-size": `${(count / peak) * 75}%`,
                        } as React.CSSProperties
                      }
                      data-current={index === activity.length - 1}
                    >
                      <span>{count}</span>
                    </span>
                  </div>
                  <time dateTime={start} className="chart-date">
                    {formatSourcingDate(start, true)}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="data-panel">
          <header className="panel-heading">
            <div>
              <h2>RFQ pipeline</h2>
              <p className="muted">
                {total.toLocaleString("en-IN")} requests across all statuses
              </p>
            </div>
            <Link
              href="/rfqs"
              className="panel-link"
              aria-label="View all RFQs"
            >
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </header>
          <ul className="pipeline-list">
            {statusCounts.map(({ status, count }) => (
              <li key={status}>
                <Link href={{ pathname: "/rfqs", query: { status } }}>
                  <span className="pipeline-label">
                    <span
                      className="pipeline-dot"
                      style={{ backgroundColor: pipelineColors[status] }}
                      aria-hidden="true"
                    />
                    {status}
                  </span>
                  <strong>{count}</strong>
                </Link>
                <span className="pipeline-track" aria-hidden="true">
                  <span
                    style={{
                      width: `${(count / total) * 100}%`,
                      backgroundColor: pipelineColors[status],
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="pms-fade data-panel">
        <header className="panel-heading">
          <div>
            <h2>
              Needs attention{" "}
              <span className="tag" data-tone="neutral">
                {priority.total}
              </span>
            </h2>
            <p className="muted">
              Open RFQs that are overdue, due within 7 days, or have no supplier
              response.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {overdue > 0 && (
              <Link
                href="/rfqs?attention=overdue"
                className="tag"
                data-tone="danger"
              >
                {overdue} overdue
              </Link>
            )}
            <Link
              href="/rfqs?attention=priority"
              className="workspace-button"
              data-variant="outline"
            >
              View queue <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </header>
        <RfqTable
          compact
          records={priority.records.slice(0, 5)}
          asOf={asOf}
          label="RFQs needing attention"
          emptyMessage="No open RFQs need attention."
        />
      </section>
    </>
  );
}
