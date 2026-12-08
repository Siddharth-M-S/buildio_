import Link from "next/link";
import type { ReactNode } from "react";

export function LegalPage({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <main className="min-h-screen bg-linear-to-br from-violet-50 via-white to-slate-100 px-4 py-10 text-foreground dark:from-gray-900 dark:via-black dark:to-gray-900 sm:px-6 sm:py-16">
      <article className="mx-auto w-full max-w-3xl">
        <header className="mb-10 text-center">
          <Link
            className="mb-5 inline-block text-lg font-bold tracking-tight text-primary"
            href="/"
          >
            Buildio.pro
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Effective 8 December 2026
          </p>
        </header>
        <div className="space-y-8 rounded-2xl border border-border/70 bg-card/90 p-5 shadow-sm sm:p-9 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_p]:leading-7 [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ul]:leading-7 [&_ul]:text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
        <nav
          aria-label="Legal pages"
          className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm"
        >
          <Link className="font-semibold text-primary underline" href="/">
            Home
          </Link>
          <Link
            className="font-semibold text-primary underline"
            href="/privacy-policy"
          >
            Privacy Policy
          </Link>
          <Link
            className="font-semibold text-primary underline"
            href="/terms-and-conditions"
          >
            Terms and Conditions
          </Link>
        </nav>
      </article>
    </main>
  );
}
