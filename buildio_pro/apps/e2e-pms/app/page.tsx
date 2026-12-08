import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import {
  ArrowRight,
  Layers3,
  LayoutDashboard,
  ListTodo,
  Mic,
  PanelLeft,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { exampleRfqCommand } from "@/lib/rfq-command";

const rfqs = ["Brake caliper capacity expansion", "Steering rack renewal"];

function WorkspacePreview() {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center gap-3 border-b px-4 py-3.5 text-sm font-medium text-card-foreground sm:px-5">
        <Layers3 className="size-4 text-primary" aria-hidden="true" />
        E2E PMS
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          Workspace preview
        </span>
      </div>
      <div className="flex">
        <div
          aria-hidden="true"
          className="hidden w-14 shrink-0 flex-col items-center gap-3 border-r bg-muted py-4 sm:flex"
        >
          <PanelLeft className="size-4 text-muted-foreground" />
          <LayoutDashboard className="size-8 rounded-md bg-accent p-2 text-accent-foreground" />
          <ListTodo className="size-4 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Open RFQs in Chennai
            </h2>
          </div>
          <ul className="mt-5 divide-y rounded-lg border">
            {rfqs.map((title) => (
              <li
                className="flex items-center gap-2.5 px-3 py-3 text-sm text-card-foreground"
                key={title}
              >
                <span className="flex-1">{title}</span>
                <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs leading-none text-muted-foreground">
                  Open
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2.5 rounded-lg bg-accent px-3 py-3 text-sm text-accent-foreground">
            <Mic className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>“{exampleRfqCommand}”</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export const metadata: Metadata = {
  alternates: { canonical: "https://buildio-e2e-pms.netlify.app" },
};

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-[100rem] items-center gap-2.5 px-6 py-4 text-sm font-semibold tracking-tight sm:px-10 lg:px-14">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Layers3 className="size-4" aria-hidden="true" />
          </span>
          E2E PMS
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="pms-enter flex flex-col items-start justify-center px-6 py-14 sm:px-10 sm:py-20 lg:pl-[max(3.5rem,calc((100vw-93rem)/2))] lg:pr-12">
          <h1 className="text-[clamp(2.5rem,5vw,5.5rem)] font-semibold leading-[1.04] tracking-[-0.065em]">
            Find suppliers.
            <br />
            Manage RFQs.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
            Track sourcing requests, find open RFQs by location, and get the
            details you need with a typed or spoken command.
          </p>
          <Link
            className="pms-cta mt-8 inline-flex min-h-12 items-center gap-3 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            href="/login"
          >
            Log in to the demo{" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        <section
          aria-label="Workspace preview"
          className="pms-fade flex items-center justify-center border-t bg-muted bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[18px_18px] px-4 py-12 sm:px-10 sm:py-16 lg:border-t-0 lg:border-l lg:px-12"
        >
          <WorkspacePreview />
        </section>
      </main>
      <MoreAppsFooter current="e2e-pms" />
    </div>
  );
}
