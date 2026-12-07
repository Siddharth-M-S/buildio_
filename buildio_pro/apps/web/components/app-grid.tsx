import { BUILDIO_APPS } from "@workspace/ui/apps";
import Image from "next/image";

export function AppGrid() {
  const apps = BUILDIO_APPS.filter((app) => app.slug !== "web");
  const liveApps = apps.filter((app) => app.note !== "source");
  const sourceApps = apps.filter((app) => app.note === "source");

  return (
    <div className="space-y-12">
      <AppGroup title="Live apps" apps={liveApps} />
      <AppGroup title="Source code" apps={sourceApps} />
    </div>
  );
}

function AppGroup({
  title,
  apps,
}: {
  title: string;
  apps: typeof BUILDIO_APPS;
}) {
  const headingId = `${title.toLowerCase().replaceAll(" ", "-")}-heading`;

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-4 text-xl font-semibold">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {apps.map((app) => {
          const isSourceOnly = app.note === "source";

          return (
            <a
              key={app.slug}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full min-h-52 flex-col rounded-2xl border border-border bg-card/60 p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-purple-500/40 hover:bg-card hover:shadow-lg hover:shadow-purple-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:border-white/10 dark:bg-white/5 dark:hover:border-white/25 dark:hover:bg-white/10"
            >
              {app.icon && (
                <Image
                  src={app.icon}
                  alt=""
                  width={40}
                  height={40}
                  className="object-contain"
                  unoptimized
                />
              )}
              <h3 className="mt-3 flex items-center gap-2 text-lg font-semibold">
                {app.name}
                {app.note && !isSourceOnly ? (
                  <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted-foreground">
                    {app.note}
                  </span>
                ) : null}
              </h3>
              {app.description ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {app.description}
                </p>
              ) : null}
              <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-medium text-purple-700 transition group-hover:text-purple-900 dark:text-purple-300 dark:group-hover:text-purple-200">
                {isSourceOnly ? "View source" : "Open app"}
                <span aria-hidden="true">↗</span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
