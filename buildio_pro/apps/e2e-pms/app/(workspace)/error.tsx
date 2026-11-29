"use client";

import { Button } from "@workspace/ui/components/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="pms-enter data-panel space-y-3 p-5">
      <p role="alert">This workspace page could not load.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
