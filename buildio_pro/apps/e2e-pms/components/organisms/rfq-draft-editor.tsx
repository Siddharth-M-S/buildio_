"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { createPortal } from "react-dom";

import { approveRfqDrafts, draftRequestError } from "@/api/rfq-drafts/api";
import { FloatingVoiceTranscript } from "@/components/molecules/floating-voice-transcript";
import { RfqDraftApprovalDialog } from "@/components/molecules/rfq-draft-approval-dialog";
import { RfqDraftFields } from "@/components/molecules/rfq-draft-fields";
import { RfqDraftHistory } from "@/components/molecules/rfq-draft-history";
import { WorkspaceVoiceContext } from "@/components/organisms/workspace-voice-context";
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

export function RfqDraftEditor({ initial }: { initial: RfqDraft }) {
  const router = useRouter();
  const editor = useRfqDraft(initial);
  const voice = useContext(WorkspaceVoiceContext);
  const [approval, setApproval] = useState<{
    sequence: number;
    revision: number;
    title: string;
  }>();
  const [approving, setApproving] = useState(false);
  const [approvalMessage, setApprovalMessage] = useState("");
  const [approvalSucceeded, setApprovalSucceeded] = useState(false);
  const draft = initial.approvedAt ? initial : editor.draft;
  const fields = initial.approvedAt ? initial.fields : editor.fields;
  const { save } = editor;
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
  const status = approvalSucceeded
    ? "Approved"
    : statusOfDraft({ fields, approvedAt: draft.approvedAt });
  const approved = status === "Approved";
  const disabled = approved || editor.busy || editor.blocked;
  const useWorkspaceVoice = voice && (voice.showHeader || voice.showFloating);
  const draftVoice = !approved && voice?.gatewayEnabled && (
    <FloatingVoiceTranscript
      gatewayEnabled
      browserSpeech={voice.browserSpeech}
      showHeader={voice.showHeader || !voice.showFloating}
      showFloating={voice.showFloating}
      draft={{
        blocked: editor.blocked || !!approval,
        working: editor.busy,
        feedback: editor.feedback,
        onApply: (transcript) => editor.run({ kind: "voice", transcript }),
      }}
    />
  );

  async function requestApproval() {
    if (!(await editor.flush())) return;
    const saved = editor.getSavedDraft();
    setApproval({
      sequence: saved.events.length,
      revision: saved.revision,
      title: saved.fields.title.trim(),
    });
    setApprovalMessage("");
  }

  async function confirmApproval() {
    if (!approval || approving) return;
    setApproving(true);
    try {
      const [result] = await approveRfqDrafts([
        { id: draft.id, sequence: approval.sequence },
      ]);
      setApprovalMessage(result?.message ?? "Could not approve this draft.");
      if (result?.approved) {
        setApprovalSucceeded(true);
        setApproval(undefined);
        router.refresh();
      }
    } catch (error) {
      setApprovalMessage(draftRequestError(error));
    } finally {
      setApproving(false);
    }
  }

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
        <div className="flex flex-wrap items-center gap-2">
          {useWorkspaceVoice
            ? voice.header && createPortal(draftVoice, voice.header)
            : draftVoice}
          <Badge variant={approved ? "default" : "secondary"}>{status}</Badge>
          {status === "Ready for review" && (
            <Button
              type="button"
              size="sm"
              className="max-sm:min-h-11"
              disabled={editor.busy || editor.blocked}
              onClick={() => void requestApproval()}
            >
              Approve
            </Button>
          )}
        </div>
      </header>
      {approvalMessage && !approval && (
        <p role="status" className="mb-4 text-sm text-muted-foreground">
          {approvalMessage}
        </p>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.7fr)]">
        <div className="grid min-w-0 gap-5">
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
            {latest?.kind === "voice" && latest.fields && !approved && (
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
      <RfqDraftApprovalDialog
        open={!!approval}
        title={approval?.title ?? ""}
        version={approval?.revision ?? draft.revision}
        busy={approving}
        message={approvalMessage}
        onOpenChange={(open) => {
          if (!open && !approving) setApproval(undefined);
        }}
        onConfirm={() => void confirmApproval()}
      />
    </>
  );
}
