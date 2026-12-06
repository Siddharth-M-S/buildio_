"use client";

import { DatabaseZap } from "lucide-react";

import { useIngestDocuments } from "@/api/ingest/query";
import { ActionButton } from "@/components/documents/action-button";

/**
 * Per-document "Ingest" action (E3): chunks + embeds the document's latest
 * approved extraction content (or the raw file) into chat retrieval.
 */
export function DocumentIngestButton({
  documentId,
  ingested = false,
}: {
  documentId: string;
  ingested?: boolean;
}) {
  const ingest = useIngestDocuments();

  return (
    <ActionButton
      label={ingested ? "Re-index document" : "Index document"}
      icon={DatabaseZap}
      onClick={() => ingest.mutate({ documentIds: [documentId] })}
      disabled={ingest.isPending}
    />
  );
}
