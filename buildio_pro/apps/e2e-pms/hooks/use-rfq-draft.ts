import { useCallback, useEffect, useRef, useState } from "react";

import {
  draftConflict,
  draftRequestError,
  updateRfqDraft,
} from "@/api/rfq-drafts/api";
import {
  changedDraftFields,
  type DraftFields,
  type DraftMutation,
  type RfqDraft,
} from "@/lib/rfq-draft";

type VoiceOrRestore =
  { kind: "voice"; transcript: string } | { kind: "restore"; revision: number };

type SaveState =
  | { phase: "idle" | "saving" }
  | { phase: "error" | "conflict"; message: string; blocking: boolean };

type Pending = {
  change: DraftMutation;
  request?: Promise<boolean>;
};

export function useRfqDraft(initial: RfqDraft) {
  const [draft, setDraft] = useState(initial);
  const [fields, setFields] = useState(initial.fields);
  const [save, setSave] = useState<SaveState>({ phase: "idle" });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ id: string; text: string }>();
  const state = useRef({
    draft: initial,
    fields: initial.fields,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    pending: undefined as Pending | undefined,
    busy: false,
    conflict: false,
  });

  const write = useCallback((change: DraftMutation) => {
    const current = state.current;
    if (current.pending?.request) return current.pending.request;
    const job: Pending = { change };
    current.pending = job;
    setSave({ phase: "saving" });
    job.request = updateRfqDraft(change).then(
      ({ draft: saved, reply }) => {
        current.draft = saved;
        current.pending = undefined;
        setDraft(saved);
        if (change.kind !== "manual") {
          current.fields = saved.fields;
          setFields(saved.fields);
        }
        if (reply) setFeedback({ id: change.operationId, text: reply });
        setSave({ phase: "idle" });
        return true;
      },
      (error: unknown) => {
        job.request = undefined;
        current.conflict = draftConflict(error);
        setSave({
          phase: current.conflict ? "conflict" : "error",
          blocking: current.conflict || change.kind !== "manual",
          message: draftRequestError(error),
        });
        return false;
      },
    );
    return job.request;
  }, []);

  const flush = useCallback(async () => {
    const current = state.current;
    clearTimeout(current.timer);
    if (current.conflict) return false;
    if (current.pending && !(await write(current.pending.change))) return false;
    // An edit made during a write is sent with the acknowledged sequence.
    while (changedDraftFields(current.draft.fields, current.fields).length) {
      if (
        !(await write({
          id: current.draft.id,
          sequence: current.draft.events.length,
          operationId: crypto.randomUUID(),
          kind: "manual",
          fields: current.fields,
        }))
      )
        return false;
    }
    return true;
  }, [write]);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      const current = state.current;
      if (
        current.pending ||
        changedDraftFields(current.draft.fields, current.fields).length
      ) {
        event.preventDefault();
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  function change<K extends keyof DraftFields>(
    field: K,
    value: DraftFields[K],
  ) {
    const current = state.current;
    if (
      current.busy ||
      current.conflict ||
      current.pending?.change.kind === "voice" ||
      current.pending?.change.kind === "restore"
    )
      return;
    current.fields = { ...current.fields, [field]: value };
    setFields(current.fields);
    clearTimeout(current.timer);
    current.timer = setTimeout(() => void flush(), 550);
  }

  async function run(action: VoiceOrRestore) {
    const current = state.current;
    if (current.busy || current.conflict) return false;
    current.busy = true;
    setBusy(true);
    try {
      if (!(await flush())) return false;
      const operationId = crypto.randomUUID();
      if (
        !(await write({
          ...action,
          id: current.draft.id,
          sequence: current.draft.events.length,
          operationId,
        }))
      )
        return false;
      return (
        action.kind !== "voice" ||
        current.draft.events.at(-1)?.voiceOutcome !== "failed"
      );
    } finally {
      current.busy = false;
      setBusy(false);
    }
  }

  return {
    draft,
    fields,
    change,
    save,
    flush,
    getSavedDraft: () => state.current.draft,
    run,
    busy,
    feedback,
    dirty: changedDraftFields(draft.fields, fields).length > 0,
    blocked:
      (save.phase === "error" || save.phase === "conflict") && save.blocking,
  };
}
