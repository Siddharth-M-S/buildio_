"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { approveRfqDrafts, draftRequestError } from "@/api/rfq-drafts/api";
import {
  statusOfDraft,
  type ApprovalResult,
  type DraftSummary,
} from "@/lib/rfq-draft";

export function RfqDraftQueue({ drafts }: { drafts: DraftSummary[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [confirmation, setConfirmation] = useState<DraftSummary[]>();
  const [results, setResults] = useState<ApprovalResult[]>([]);
  const [busy, setBusy] = useState(false);
  const approvedIds = new Set(
    results.filter((item) => item.approved).map(({ id }) => id),
  );
  const ready = drafts.filter(
    (draft) =>
      statusOfDraft(draft) === "Ready for review" && !approvedIds.has(draft.id),
  );
  const selection = ready.filter(
    ({ id, sequence }) => selected[id] === sequence,
  );
  const byId = new Map(drafts.map((draft) => [draft.id, draft]));
  const approvedCount = results.filter(({ approved }) => approved).length;

  async function approve() {
    if (!confirmation || busy) return;
    setBusy(true);
    const outcomes: ApprovalResult[] = [];
    for (let offset = 0; offset < confirmation.length; offset += 25) {
      const targets = confirmation
        .slice(offset, offset + 25)
        .map(({ id, sequence }) => ({ id, sequence }));
      try {
        outcomes.push(...(await approveRfqDrafts(targets)));
      } catch (error) {
        outcomes.push(
          ...targets.map(({ id }) => ({
            id,
            approved: false,
            message: draftRequestError(error),
          })),
        );
      }
    }
    setResults(outcomes);
    setSelected({});
    setConfirmation(undefined);
    router.refresh();
    setBusy(false);
  }

  return (
    <>
      {!!drafts.length && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm text-muted-foreground">
            {ready.length} ready for review
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!selection.length || busy}
            onClick={() => setConfirmation(selection)}
          >
            Approve selected{selection.length ? ` (${selection.length})` : ""}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!ready.length || busy}
            onClick={() => setConfirmation(ready)}
          >
            Approve all ready{ready.length ? ` (${ready.length})` : ""}
          </Button>
        </div>
      )}

      {!!results.length && (
        <div
          role="status"
          className="mb-4 rounded-lg border bg-muted/35 p-4 text-sm"
        >
          <p className="font-medium">
            {approvedCount} approved · {results.length - approvedCount} need
            attention
          </p>
          <ul className="mt-1 space-y-1">
            {results.map(({ id, message }) => (
              <li key={id} className="wrap-anywhere">
                {byId.get(id)?.fields.title || "Untitled RFQ"} · {message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!drafts.length ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
          No drafts yet. Start a new RFQ to fill it by voice or by hand.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {drafts.map((draft) => {
            const { id, fields, sequence, revision } = draft;
            const status = approvedIds.has(id)
              ? "Approved"
              : statusOfDraft(draft);
            const title = fields.title.trim() || "Untitled RFQ";
            return (
              <li
                key={id}
                className="grid gap-x-3 gap-y-2 p-4 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto] sm:items-start"
              >
                <div className="pt-0.5">
                  {status === "Ready for review" && (
                    <Checkbox
                      aria-label={`Select ${title}`}
                      checked={selected[id] === sequence}
                      disabled={busy}
                      onCheckedChange={(checked) =>
                        setSelected((previous) => ({
                          ...previous,
                          [id]: checked ? sequence : -1,
                        }))
                      }
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <Link
                    href={`/drafts/${id}`}
                    className="font-semibold wrap-anywhere underline-offset-4 hover:underline"
                  >
                    {title}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground wrap-anywhere">
                    {[
                      `Version ${revision}`,
                      fields.category,
                      fields.plants.join(", "),
                      fields.dueDate ? `Due ${fields.dueDate}` : "",
                      fields.urgent ? "Urgent" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {fields.instructions && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-muted-foreground">
                        Supplier instructions
                      </summary>
                      <p className="mt-1 whitespace-pre-wrap wrap-anywhere">
                        {fields.instructions}
                      </p>
                    </details>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={status === "Approved" ? "default" : "secondary"}
                  >
                    {status}
                  </Badge>
                  {status === "Ready for review" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      aria-label={`Approve ${title}`}
                      onClick={() => setConfirmation([draft])}
                    >
                      Approve
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={!!confirmation}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirmation(undefined);
        }}
      >
        <DialogContent
          showCloseButton={!busy}
          className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto]"
        >
          <DialogHeader>
            <DialogTitle>
              Approve {confirmation?.length}{" "}
              {confirmation?.length === 1 ? "draft" : "drafts"}?
            </DialogTitle>
            <DialogDescription>
              Internal sign-off applies to the versions listed below.
            </DialogDescription>
          </DialogHeader>
          <ul className="min-h-0 space-y-2 overflow-y-auto text-sm">
            {confirmation?.map(({ id, fields, revision }) => (
              <li
                key={id}
                className="rounded-md border px-3 py-2 wrap-anywhere"
              >
                {fields.title} · Version {revision}
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmation(undefined)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => void approve()}
            >
              {busy ? "Approving…" : "Confirm approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
