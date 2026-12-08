import { AppearanceDialog } from "@workspace/ui/components/appearance-dialog";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import {
  SnowfallBackground,
  SnowfallPreference,
  SnowfallShortcut,
} from "@workspace/ui/components/snowfall";
import { ThemeToggle } from "@workspace/ui/components/theme-toggle";
import type { Metadata } from "next";
import Link from "next/link";

import { AppGrid } from "@/components/app-grid";

const GITHUB_URL = "https://github.com/varunteja007006/buildio";
const snowfallOptions = {
  storageKey: "buildio:snowfall",
  startDay: 18,
} as const;

export const metadata: Metadata = {
  title: "Buildio | Apps for work and play",
  alternates: { canonical: "https://buildio.pro" },
};

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-violet-50 via-white to-slate-100 text-foreground dark:from-gray-900 dark:via-black dark:to-gray-900">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
        <p className="text-2xl font-bold tracking-tight">
          <span className="bg-linear-to-r from-purple-700 via-pink-700 to-red-600 bg-clip-text text-transparent dark:from-purple-400 dark:via-pink-500 dark:to-red-500">
            Buildio.pro
          </span>
        </p>
        <nav className="flex flex-wrap items-center gap-3 text-sm sm:gap-4">
          <a
            href="#apps"
            className="text-muted-foreground transition hover:text-foreground"
          >
            Apps
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground transition hover:text-foreground"
          >
            GitHub
          </a>
          <SnowfallShortcut {...snowfallOptions} />
          <ThemeToggle size="icon-sm" />
          <AppearanceDialog>
            <SnowfallPreference {...snowfallOptions} />
          </AppearanceDialog>
        </nav>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="relative isolate flex flex-col items-center px-4 pt-12 pb-10 text-center sm:pt-14">
          <SnowfallBackground {...snowfallOptions} className="-z-10" />
          <h1 className="mb-3 text-4xl font-extrabold sm:text-5xl lg:text-6xl">
            <span className="bg-linear-to-r from-purple-700 via-pink-700 to-red-600 bg-clip-text text-transparent dark:from-purple-400 dark:via-pink-500 dark:to-red-500">
              Buildio — apps for work and play
            </span>
          </h1>
          <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
            Buildio brings together free, ad-free tools for planning poker,
            splitting bills, drawing games, gift exchanges, and Housie number
            calling. Explore each app below; this directory is available without
            an account.
          </p>
        </section>

        {/* Apps */}
        <section id="apps" className="mx-auto w-full max-w-7xl px-4 pb-16">
          <AppGrid />
        </section>
      </main>

      {/* Footer */}
      <MoreAppsFooter current="web">
        <nav
          aria-label="Legal and support"
          className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 text-sm text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-foreground"
        >
          <Link href="/privacy-policy">Privacy policy</Link>
          <Link href="/terms-and-conditions">Terms and conditions</Link>
          <a href="mailto:varunteja007006@gmail.com">Contact support</a>
        </nav>
        <p className="mt-6 border-t border-border p-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Buildio.pro — Crafted with ❤️
        </p>
      </MoreAppsFooter>
    </div>
  );
}
