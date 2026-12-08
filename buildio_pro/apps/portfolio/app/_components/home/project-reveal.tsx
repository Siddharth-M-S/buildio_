"use client";

import { Card } from "@workspace/ui/components/card";
import { useInView } from "motion/react";
import { type ReactNode, useRef } from "react";

export default function ProjectReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const revealed = useInView(ref, { once: true });

  return (
    <Card
      ref={ref}
      data-revealed={revealed}
      className="relative motion-safe:transition-[opacity,translate] motion-safe:duration-250 motion-safe:ease-out motion-safe:data-[revealed=false]:translate-y-2 motion-safe:data-[revealed=false]:opacity-80"
    >
      {children}
    </Card>
  );
}
