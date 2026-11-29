"use client";

import { TableBody } from "@workspace/ui/components/table";
import { useEffect, useRef, type ReactNode } from "react";

export function WorkspaceResults({
  version,
  tableBody,
  children,
}: {
  version: string;
  tableBody?: boolean;
  children: ReactNode;
}) {
  const results = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = results.current?.animate(
      [{ opacity: 0.65 }, { opacity: 1 }],
      { duration: 160, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [version]);

  if (tableBody) {
    return (
      <TableBody
        ref={(node) => {
          results.current = node;
        }}
      >
        {children}
      </TableBody>
    );
  }

  return (
    <div
      ref={(node) => {
        results.current = node;
      }}
    >
      {children}
    </div>
  );
}
