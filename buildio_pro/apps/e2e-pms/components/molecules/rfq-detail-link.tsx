"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";

export function RfqDetailLink({
  number,
  title,
  className,
  children,
}: {
  number: string;
  title: string;
  className: string;
  children: ReactNode;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  return (
    <Link
      ref={link}
      href={`/rfqs/${number}`}
      className={className}
      transitionTypes={["rfq-detail"]}
      onNavigate={() => link.current?.focus({ preventScroll: true })}
    >
      <span className="pms-rfq-link-title">{title}</span>
      {children}
    </Link>
  );
}
