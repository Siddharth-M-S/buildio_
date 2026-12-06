"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";

import { RfqDraftFields } from "@/components/molecules/rfq-draft-fields";
import { RfqDraftHistory } from "@/components/molecules/rfq-draft-history";
import { RfqDraftVoice } from "@/components/molecules/rfq-draft-voice";
import { useRfqDraft } from "@/hooks/use-rfq-draft";
import {
  changedDraftFields,
  draftFieldLabels,
  emptyDraftFields,
  fieldsAtRevision,
  missingDraftFields,
  statusOfDraft,
  type RfqDraft,
} from "@/lib/rfq-draft";
import type { VoiceSettings } from "@/lib/voice-settings";

export function RfqDraftEditor({
  initial,
  browser,
  gatewayEnabled,
}: {
  initial: RfqDraft;
  browser: VoiceSettings["browser"];
  gatewayEnabled: boolean;
}) {
  const router = useRouter();
  const editor = useRfqDraft(initial);
  const { draft, fields, save } = editor;
  const latest = draft.events.at(-1);
  const previous = latest?.fields
    ? (fieldsAtRevision(draft, draft.revision - 1) ?? emptyDraftFields)
    : emptyDraftFields;
  const highlighted =
    latest?.kind === "voice" && latest.fields && !editor.dirty
      ? changedDraftFields(previous, fields)
      : [];
  const missing = missingDraftFields(fields).map((key) =>
    draftFieldLabels[key].toLowerCase(),
  );
  const disabled = !!draft.approvedAt || editor.busy || editor.blocked;

  return (
    <>
      <header className="page-heading gap-3">
        <div className="min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mb-2 -ml-2"
            disabled={editor.busy}
            onClick={async () => {
              if (await editor.flush()) router.push("/drafts");
            }}
          >
            <ArrowLeft aria-hidden="true" /> Drafts
          </Button>
          <h1 className="wrap-anywhere">
            {draft.fields.title.trim() || "New RFQ draft"}
          </h1>
        </div>
        <Badge variant={draft.approvedAt ? "default" : "secondary"}>
          {statusOfDraft({ fields, approvedAt: draft.approvedAt })}
        </Badge>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.7fr)]">
        <div className="grid min-w-0 gap-5">
          {!draft.approvedAt && (
            <RfqDraftVoice
              browser={browser}
              gatewayEnabled={gatewayEnabled}
              disabled={editor.blocked}
              working={editor.busy}
              feedback={editor.feedback}
              onApply={(transcript) =>
                editor.run({ kind: "voice", transcript })
              }
            />
          )}
          <section
            aria-labelledby="draft-details-heading"
            className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="draft-details-heading" className="font-semibold">
                RFQ details
              </h2>
              <span role="status" className="text-sm text-muted-foreground">
                {save.phase === "saving"
                  ? "Saving…"
                  : save.phase === "idle" &&
                    (editor.dirty
                      ? "Unsaved changes"
                      : latest
                        ? `Saved · version ${draft.revision}`
                        : "Autosave is on")}
              </span>
            </div>
            {(save.phase === "error" || save.phase === "conflict") && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className="text-sm text-destructive">
                  {save.message}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (save.phase === "conflict") window.location.reload();
                    else void editor.flush();
                  }}
                >
                  {save.phase === "conflict"
                    ? "Reload saved draft"
                    : "Retry save"}
                </Button>
              </div>
            )}
            <RfqDraftFields
              fields={fields}
              onChange={editor.change}
              disabled={disabled}
              highlighted={highlighted}
            />
            {!!missing.length && (
              <p className="text-sm text-muted-foreground">
                Needed for review · {missing.join(", ")}
              </p>
            )}
            {latest?.kind === "voice" && latest.fields && !draft.approvedAt && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="justify-self-start"
                disabled={disabled || editor.dirty}
                onClick={() =>
                  void editor.run({
                    kind: "restore",
                    revision: draft.revision - 1,
                  })
                }
              >
                <RotateCcw aria-hidden="true" /> Undo last voice edit
              </Button>
            )}
          </section>
        </div>
        <RfqDraftHistory
          draft={draft}
          disabled={disabled}
          onRestore={(revision) =>
            void editor.run({ kind: "restore", revision })
          }
        />
      </div>
    </>
  );
}
