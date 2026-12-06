"use client";

import { Button } from "@workspace/ui/components/button";
import { DatabaseZap, Eye, Loader2, RotateCw, Sparkles } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";

import { useExtractionStatuses } from "@/api/extractions/query";
import { useIngestDocuments } from "@/api/ingest/query";
import { ExtractDocumentsDialog } from "@/components/documents/extract-dialog";

export function DocumentNextAction({
  documentId,
  filename,
  ingested,
  error,
}: {
  documentId: string;
  filename: string;
  ingested: boolean;
  error: string | null;
}) {
  const { data } = useExtractionStatuses([documentId]);
  const extraction = data?.extractions.find((row) => row.documentId === documentId);
  const ingest = useIngestDocuments();
  const [extractOpen, setExtractOpen] = useState(false);
  const [, setReviewId] = useQueryState("extraction", parseAsString);

  const running = extraction?.status === "pending" || extraction?.status === "processing";
  const supportsRawIndex = [".txt", ".md", ".mdx", ".csv"].includes(
    filename.slice(filename.lastIndexOf(".")).toLowerCase(),
  );
  const canIndex = extraction
    ? extraction.status === "completed" && extraction.approved
    : supportsRawIndex;
  const needsIndex = error || !ingested;
  const label = running
    ? "Review extraction"
    : canIndex
      ? error
        ? "Retry index"
        : ingested
          ? "Re-index"
          : "Index document"
      : extraction
        ? "Review extraction"
        : "Extract document";
  const Icon = running || (extraction && !canIndex)
    ? Eye
    : canIndex
      ? error || ingested
        ? RotateCw
        : DatabaseZap
      : Sparkles;

  const onAction = () => {
    if (running || (extraction && !canIndex)) {
      void setReviewId(extraction.id);
    } else if (canIndex) {
      ingest.mutate({ documentIds: [documentId] });
    } else {
      setExtractOpen(true);
    }
  };

  return (
    <>
      <Button size="sm" variant={needsIndex ? "default" : "outline"} onClick={onAction} disabled={ingest.isPending}>
        {ingest.isPending ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
        {label}
      </Button>
      {extractOpen && (
        <ExtractDocumentsDialog open={extractOpen} onOpenChange={setExtractOpen} documentIds={[documentId]} />
      )}
    </>
  );
}
