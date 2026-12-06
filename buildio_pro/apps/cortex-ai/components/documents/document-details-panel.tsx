"use client";

import { Badge } from "@workspace/ui/components/badge";
import { FileText } from "lucide-react";

import { formatDate, truncateHash } from "@/api/documents/helpers";
import type { Document } from "@/api/documents/types";
import { DocumentExtractionBadge } from "@/components/documents/document-extraction-badge";
import { DocumentIngestErrorBadge } from "@/components/documents/document-ingest-error-badge";
import { DocumentNextAction } from "@/components/documents/document-next-action";

export function DocumentDetailsPanel({ document }: { document: Document | null }) {
  if (!document) {
    return (
      <aside className="flex min-h-56 items-center justify-center rounded-lg border bg-muted/15 p-6 text-sm text-muted-foreground">
        Select a document to see its details.
      </aside>
    );
  }

  return (
    <aside className="min-w-0 rounded-lg border bg-background p-4 lg:sticky lg:top-4 lg:self-start">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-semibold">{document.filename}</h2>
          <p className="mt-1 break-all text-xs text-muted-foreground">{document.filepath}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge variant={document.ingested ? "default" : "secondary"}>
          {document.ingested ? "Indexed" : "Not indexed"}
        </Badge>
        <DocumentExtractionBadge documentId={document.id} reviewOwner={false} />
        {document.lastIngestError && (
          <DocumentIngestErrorBadge
            documentId={document.id}
            filename={document.filename}
            error={document.lastIngestError}
            showRetry={false}
            previousIndexAvailable={document.ingested}
          />
        )}
      </div>
      <div className="mt-4 grid gap-3 border-t pt-4 text-sm">
        <Detail label="Created" value={formatDate(document.createdAt)} />
        <Detail label="File hash" value={truncateHash(document.fileHash)} mono />
      </div>
      {!document.deletedAt && (
        <div className="mt-4 border-t pt-4">
          <DocumentNextAction
            documentId={document.id}
            filename={document.filename}
            ingested={document.ingested}
            error={document.lastIngestError}
          />
        </div>
      )}
    </aside>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={mono ? "font-mono text-xs" : "text-right"}>{value}</span>
    </div>
  );
}
