"use client";

import { ThemeToggle as SharedThemeToggle } from "@workspace/ui/components/theme-toggle";

import { runViewTransition } from "./showcase/run-view-transition";

export function ThemeToggle() {
  return (
    <SharedThemeToggle
      className="border-border bg-background text-foreground shadow-sm"
      transition={runViewTransition}
    />
  );
}
