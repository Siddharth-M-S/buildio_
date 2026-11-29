"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";

export function AiAuditDetails({
  callId,
  operation,
  details,
}: {
  callId: number | string;
  operation: string;
  details: string;
}) {
  return (
    <Dialog animated>
      <DialogTrigger
        render={
          <Button
            variant="link"
            className="h-auto p-0"
            aria-label={`View details for call #${callId}, ${operation}`}
          />
        }
      >
        View details
      </DialogTrigger>
      <DialogContent className="max-h-[min(80dvh,48rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden sm:max-w-[min(48rem,calc(100%_-_2rem))]">
        <DialogHeader>
          <DialogTitle>
            Call #{callId} · {operation}
          </DialogTitle>
        </DialogHeader>
        <pre
          role="region"
          tabIndex={0}
          aria-label="JSON call details"
          className="min-h-0 min-w-0 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {JSON.stringify(JSON.parse(details), null, 2)}
        </pre>
      </DialogContent>
    </Dialog>
  );
}
