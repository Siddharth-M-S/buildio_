import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Layers3,
  LayoutDashboard,
  ListTodo,
  Mic,
  PanelLeft,
} from "lucide-react";
import Link from "next/link";

const tasks = [
  { title: "Write launch checklist", status: "Done", icon: CheckCircle2 },
  { title: "Connect analytics events", status: "In review", icon: Circle },
];

function WorkspacePreview() {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#c8d8d3] bg-white shadow-[0_22px_55px_-24px_#21493c55]">
      <div className="flex items-center gap-3 border-b px-4 py-3.5 text-sm font-medium text-[#24423a] sm:px-5">
        <Layers3 className="size-4 text-[#125d52]" aria-hidden="true" />
        E2E PMS
        <span className="ml-auto text-xs font-normal text-[#526b63]">
          Workspace preview
        </span>
      </div>
      <div className="flex">
        <div
          aria-hidden="true"
          className="hidden w-14 shrink-0 flex-col items-center gap-3 border-r bg-[#f6f9f8] py-4 sm:flex"
        >
          <PanelLeft className="size-4 text-[#60736d]" />
          <LayoutDashboard className="size-8 rounded-md bg-[#deede7] p-2 text-[#125d52]" />
          <ListTodo className="size-4 text-[#60736d]" />
        </div>
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-[#192f28]">
              Product launch
            </h2>
            <p className="text-xs font-medium text-[#526b63]">
              1 of 2 complete
            </p>
          </div>
          <div
            aria-hidden="true"
            className="mt-3 h-1 overflow-hidden rounded-full bg-[#e5eee9]"
          >
            <div className="h-full w-1/2 rounded-full bg-[#33846e]" />
          </div>
          <ul className="mt-5 divide-y rounded-lg border border-[#e2ebe6]">
            {tasks.map(({ title, status, icon: Icon }) => (
              <li
                className="flex items-center gap-2.5 px-3 py-3 text-sm text-[#273f36]"
                key={title}
              >
                <Icon
                  className="size-4 shrink-0 text-[#4b786a]"
                  aria-hidden="true"
                />
                <span className="flex-1">{title}</span>
                <span className="shrink-0 rounded-full bg-[#eef4f0] px-2 py-1 text-xs leading-none text-[#3f5b50]">
                  {status}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2.5 rounded-lg bg-[#edf5f1] px-3 py-3 text-sm text-[#34594d]">
            <Mic className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>“Show completed tasks for Product launch.”</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col bg-[#fbfcfa] text-[#172d25]">
      <header className="border-b border-[#e3ebe5]">
        <div className="mx-auto flex max-w-[100rem] items-center gap-2.5 px-6 py-4 text-sm font-semibold tracking-tight sm:px-10 lg:px-14">
          <span className="grid size-8 place-items-center rounded-lg bg-[#125d52] text-white">
            <Layers3 className="size-4" aria-hidden="true" />
          </span>
          E2E PMS
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="flex flex-col items-start justify-center px-6 py-14 sm:px-10 sm:py-20 lg:pl-[max(3.5rem,calc((100vw-93rem)/2))] lg:pr-12">
          <h1 className="text-[clamp(2.5rem,5vw,5.5rem)] font-semibold leading-[1.04] tracking-[-0.065em]">
            Track projects.
            <br />
            Find your next task.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-[#4a655a] sm:text-lg">
            See what’s moving across projects, filter tasks by status, or ask
            for what you need with a typed or spoken command.
          </p>
          <Link
            className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#125d52] px-5 text-sm font-semibold text-white hover:bg-[#0d4a40] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#125d52]"
            href="/login"
          >
            Log in to the demo{" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        <section
          aria-label="Workspace preview"
          className="flex items-center justify-center border-t border-[#dbe8e0] bg-[#eaf2ed] bg-[radial-gradient(#a6c0b333_1px,transparent_1px)] bg-size-[18px_18px] px-4 py-12 sm:px-10 sm:py-16 lg:border-t-0 lg:border-l lg:px-12"
        >
          <WorkspacePreview />
        </section>
      </main>
    </div>
  );
}
