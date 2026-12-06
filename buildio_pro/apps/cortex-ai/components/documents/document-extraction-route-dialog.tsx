"use client";

import { parseAsString, useQueryState } from "nuqs";

import { ExtractionReviewDialog } from "@/components/documents/extraction-review-dialog";

export function DocumentExtractionRouteDialog() {
  const [extractionId, setExtractionId] = useQueryState("extraction", parseAsString);
  if (!extractionId) return null;

  return (
    <ExtractionReviewDialog
      extractionId={extractionId}
      open
      onOpenChange={(open) => { if (!open) void setExtractionId(null); }}
    />
  );
}
