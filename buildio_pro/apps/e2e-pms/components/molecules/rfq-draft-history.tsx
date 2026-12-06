import { Button } from "@workspace/ui/components/button";

import {
  changedDraftFields,
  draftFieldLabels,
  emptyDraftFields,
  type DraftEvent,
  type RfqDraft,
} from "@/lib/rfq-draft";

function eventLabel(event: DraftEvent) {
  switch (event.kind) {
    case "voice":
      if (event.voiceOutcome === "failed") return "Voice interpretation failed";
      if (event.voiceOutcome === "clarification")
        return "Voice turn · follow-up";
      return event.fields ? "Voice edit" : "Voice turn · no changes";
    case "manual":
      return "Manual edit";
    case "restore":
      return `Restored version ${event.restoredRevision}`;
    case "approve":
      return "Approved";
  }
}

function formatValue(value: string | string[] | boolean) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return (Array.isArray(value) ? value.join(", ") : value) || "Empty";
}

const timestamp = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function RfqDraftHistory({
  draft,
  disabled,
  onRestore,
}: {
  draft: RfqDraft;
  disabled: boolean;
  onRestore: (revision: number) => void;
}) {
  let previous = emptyDraftFields;
  const history = draft.events
    .map((event) => {
      const before = previous;
      const after = event.fields ?? before;
      previous = after;
      return {
        event,
        before,
        after,
        changed: changedDraftFields(before, after),
      };
    })
    .reverse();

  return (
    <section
      aria-labelledby="draft-history-heading"
      id="draft-history"
      className="rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2 id="draft-history-heading" className="font-semibold">
        Version history
      </h2>
      {!history.length && (
        <p className="mt-2 text-sm text-muted-foreground">
          Edits and voice turns will appear here.
        </p>
      )}
      <ol className="mt-3 divide-y">
        {history.map(({ event, before, after, changed }, index) => (
          <li key={event.operationId} className="py-2">
            <details open={index === 0 ? true : undefined} className="group">
              <summary className="cursor-pointer rounded-sm py-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
                {eventLabel(event)}{" "}
                {event.revision > 0 && (
                  <span className="text-muted-foreground">
                    · Version {event.revision}
                  </span>
                )}
                <span className="ml-4 block pl-0.5 text-xs font-normal text-muted-foreground">
                  {event.actor} ·{" "}
                  <time dateTime={event.at}>
                    {timestamp.format(new Date(event.at))} UTC
                  </time>
                </span>
              </summary>
              <div className="grid gap-2 py-2 pl-4 text-sm">
                {event.transcript && (
                  <p className="wrap-anywhere">
                    <strong>You</strong> “{event.transcript}”
                  </p>
                )}
                {event.reply && (
                  <p className="wrap-anywhere">
                    <strong>App</strong> “{event.reply}”
                  </p>
                )}
                {!!changed.length && (
                  <dl className="grid gap-2 rounded-md bg-muted/50 p-3">
                    {changed.map((key) => (
                      <div key={key} className="grid gap-0.5 wrap-anywhere">
                        <dt className="font-medium">{draftFieldLabels[key]}</dt>
                        <dd>
                          <span className="text-muted-foreground line-through">
                            {formatValue(before[key])}
                          </span>
                          <span aria-label=" changed to "> → </span>
                          <span>{formatValue(after[key])}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {event.fields &&
                  !draft.approvedAt &&
                  event.revision !== draft.revision && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disabled}
                      className="justify-self-start"
                      onClick={() => onRestore(event.revision)}
                    >
                      Restore version {event.revision}
                    </Button>
                  )}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
