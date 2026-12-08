"use client";

import { Button } from "@workspace/ui/components/button";
import { Check, LoaderCircle } from "lucide-react";

export function AutosaveStatus({
  status,
  dirty,
  error,
  onRetry,
}: Readonly<{
  status: string;
  dirty: boolean;
  error: string;
  onRetry: () => void;
}>) {
  return (
    <div className="flex min-h-9 min-w-0 items-center gap-2 text-xs text-muted-foreground">
      {error ? (
        <>
          <p role="alert" className="min-w-0 flex-1 text-destructive">
            {error}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </>
      ) : (
        <p role="status" aria-live="polite" className="flex items-center gap-2">
          {status === "saving" ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-3.5 animate-spin motion-reduce:animate-none"
            />
          ) : !dirty ? (
            <Check aria-hidden="true" className="size-3.5" />
          ) : null}
          {status === "saving"
            ? "Saving…"
            : dirty
              ? "Changes save automatically"
              : status === "saved"
                ? "Saved"
                : "All changes saved"}
        </p>
      )}
    </div>
  );
}
