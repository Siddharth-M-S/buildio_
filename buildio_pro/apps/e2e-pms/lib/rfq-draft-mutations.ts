import { randomUUID } from "node:crypto";

import { readStoredDraft, writeStoredDraft } from "./rfq-draft-store.ts";
import {
  appendDraftEvent,
  blankDraft,
  changedDraftFields,
  fieldsAtRevision,
  type ApprovalResult,
  type ApprovalTarget,
  type DraftEvent,
  type DraftMutation,
  type RfqDraft,
  statusOfDraft,
} from "./rfq-draft.ts";

type Actor = { id: string; name: string };
type InterpretTurn = (
  draft: RfqDraft,
  transcript: string,
) => Promise<
  Pick<DraftEvent, "reply" | "question" | "voiceOutcome"> & {
    fields: RfqDraft["fields"];
  }
>;

export const draftConflictMessage =
  "This draft changed in another tab. Open the saved draft to review the newer version.";

export async function mutateDraft(
  actor: Actor,
  change: DraftMutation,
  interpret: InterpretTurn,
) {
  const saved = await readStoredDraft(actor.id, change.id);
  const draft = saved?.draft ?? blankDraft(change.id);
  const existing = draft.events.at(-1);
  if (existing?.operationId === change.operationId)
    return { draft, reply: existing.reply };
  if (draft.events.length !== change.sequence)
    return { error: draftConflictMessage, status: 409 };
  if (draft.approvedAt)
    return { error: "This draft has already been approved.", status: 409 };

  const event = { operationId: change.operationId, actor: actor.name };
  let updated: RfqDraft;
  let reply: string | undefined;
  if (change.kind === "manual") {
    if (!changedDraftFields(draft.fields, change.fields).length)
      return { draft };
    updated = appendDraftEvent(
      draft,
      { ...event, kind: "manual" },
      change.fields,
    );
  } else if (change.kind === "restore") {
    const fields = fieldsAtRevision(draft, change.revision);
    if (!fields || !saved)
      return { error: "That version is unavailable.", status: 404 };
    if (!changedDraftFields(draft.fields, fields).length) return { draft };
    updated = appendDraftEvent(
      draft,
      {
        ...event,
        kind: "restore",
        restoredRevision: change.revision,
      },
      fields,
    );
  } else {
    const { fields, ...turn } = await interpret(draft, change.transcript);
    reply = turn.reply;
    updated = appendDraftEvent(
      draft,
      {
        ...event,
        kind: "voice",
        transcript: change.transcript,
        ...turn,
      },
      fields,
    );
  }
  if (await writeStoredDraft(actor.id, updated, saved))
    return { draft: updated, reply };
  const latest = (await readStoredDraft(actor.id, change.id))?.draft;
  const repeatedEvent = latest?.events.at(-1);
  if (latest && repeatedEvent?.operationId === change.operationId)
    return { draft: latest, reply: repeatedEvent.reply };
  return { error: draftConflictMessage, status: 409 };
}

export async function approveDraft(
  actor: Actor,
  target: ApprovalTarget,
): Promise<ApprovalResult> {
  const result = (approved: boolean, message: string) => ({
    id: target.id,
    approved,
    message,
  });
  const saved = await readStoredDraft(actor.id, target.id);
  if (!saved) return result(false, "Draft unavailable.");
  const { draft } = saved;
  if (draft.approvedAt && draft.events.length === target.sequence + 1)
    return result(true, "Already approved at this version.");
  if (target.sequence !== draft.events.length)
    return result(false, "Draft changed. Review the latest version.");
  if (statusOfDraft(draft) !== "Ready for review")
    return result(
      false,
      draft.approvedAt ? "Already approved." : "Required fields are missing.",
    );

  const approved = appendDraftEvent(draft, {
    operationId: randomUUID(),
    kind: "approve",
    actor: actor.name,
  });
  return (await writeStoredDraft(actor.id, approved, saved))
    ? result(true, "Approved.")
    : result(false, "Draft changed. Review the latest version.");
}
