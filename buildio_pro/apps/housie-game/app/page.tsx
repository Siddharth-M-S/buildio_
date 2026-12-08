import { AppearanceDialog } from "@workspace/ui/components/appearance-dialog";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import {
  SnowfallBackground,
  SnowfallPreference,
  SnowfallShortcut,
} from "@workspace/ui/components/snowfall";
import { Dices } from "lucide-react";
import type { Metadata } from "next";

import HousieNumGenerator from "@/components/housie-num-generator";

import { ModeToggle } from "../components/mode-toggle";

const snowfallOptions = {
  storageKey: "housie:snowfall",
  startDay: 18,
} as const;

export const metadata: Metadata = {
  alternates: { canonical: "https://housie-picker.netlify.app" },
};

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="p-6 flex justify-between items-center">
        <h1 className="text-2xl flex flex-row gap-2 font-bold tracking-tight">
          <span>
            <Dices className="size-8" />
          </span>{" "}
          Housie
        </h1>
        <nav className="flex items-center gap-2">
          <SnowfallShortcut {...snowfallOptions} />
          <ModeToggle />
          <AppearanceDialog>
            <SnowfallPreference {...snowfallOptions} />
          </AppearanceDialog>
        </nav>
      </header>

      {/* Hero */}
      <main className="relative isolate flex flex-1 flex-col items-center justify-center px-4 text-center">
        <SnowfallBackground {...snowfallOptions} className="-z-10" />
        <HousieNumGenerator />
      </main>

      {/* Footer */}
      <MoreAppsFooter current="housie-game">
        <p className="mt-6 border-t border-gray-800 p-4 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} Buildio.pro — Crafted with ❤️
        </p>
      </MoreAppsFooter>
    </div>
  );
}
