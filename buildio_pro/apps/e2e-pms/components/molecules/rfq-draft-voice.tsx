"use client";

import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { Volume2, VolumeX } from "lucide-react";
import { type Ref, useEffect, useRef, useState } from "react";

import { RfqDraftVoiceHelp } from "@/components/molecules/rfq-draft-voice-help";
import { draftTranscriptLimit } from "@/lib/rfq-draft";

export type DraftVoice = {
  blocked: boolean;
  working: boolean;
  feedback?: { id: string; text: string };
  onApply: (transcript: string) => Promise<boolean>;
};

function speak(message: string) {
  if (
    !window.speechSynthesis ||
    typeof SpeechSynthesisUtterance === "undefined"
  )
    return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(message));
}

export function RfqDraftVoice({
  draft,
  transcript,
  capturing,
  muted,
  onMute,
  onType,
  onApplied,
  submitRef,
}: {
  draft: DraftVoice;
  transcript: string;
  capturing: boolean;
  muted: boolean;
  onMute: () => void;
  onType: () => void;
  onApplied: () => void;
  submitRef: Ref<HTMLButtonElement>;
}) {
  const { feedback } = draft;
  const lastReply = useRef(feedback?.id);

  useEffect(() => {
    if (!feedback || lastReply.current === feedback.id) return;
    lastReply.current = feedback.id;
    if (!muted && !capturing) speak(feedback.text);
  }, [feedback, muted, capturing]);

  useEffect(() => {
    if (capturing || muted) window.speechSynthesis?.cancel();
  }, [capturing, muted]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const muteLabel = muted ? "Unmute spoken replies" : "Mute spoken replies";

  return (
    <TooltipProvider>
      <div className="flex items-center justify-between gap-2">
        <RfqDraftVoiceHelp />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={muteLabel}
                className="max-sm:size-11"
                onClick={onMute}
              >
                {muted ? (
                  <VolumeX aria-hidden="true" />
                ) : (
                  <Volume2 aria-hidden="true" />
                )}
              </Button>
            }
          />
          <TooltipContent>{muteLabel}</TooltipContent>
        </Tooltip>
      </div>
      {!capturing && (
        <DraftTranscript
          draft={draft}
          transcript={transcript}
          onType={onType}
          onApplied={onApplied}
          submitRef={submitRef}
        />
      )}
      {feedback && (
        <div className="flex items-center gap-2 rounded-md border bg-background p-2.5">
          <p role="status" className="grow text-sm">
            {feedback.text}
          </p>
          {!muted && !capturing && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Replay spoken reply"
                    onClick={() => speak(feedback.text)}
                  >
                    <Volume2 aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Replay spoken reply</TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
    </TooltipProvider>
  );
}

function DraftTranscript({
  draft,
  transcript,
  onType,
  onApplied,
  submitRef,
}: {
  draft: DraftVoice;
  transcript: string;
  onType: () => void;
  onApplied: () => void;
  submitRef: Ref<HTMLButtonElement>;
}) {
  const [edited, setEdited] = useState<string>();
  const input = useRef<HTMLTextAreaElement>(null);
  const text = (edited ?? transcript).slice(0, draftTranscriptLimit);
  const disabled = draft.blocked || draft.working;
  const canApply = !disabled && !!text.trim();

  useEffect(() => {
    input.current?.focus();
  }, []);

  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!canApply) return;
        if (await draft.onApply(text)) {
          setEdited(undefined);
          onApplied();
        }
        input.current?.focus();
      }}
    >
      <label className="grid gap-1.5 text-sm font-medium">
        Transcript or typed request
        <Textarea
          ref={input}
          rows={3}
          value={text}
          maxLength={draftTranscriptLimit}
          placeholder="Describe the RFQ or tell me what to change."
          readOnly={disabled}
          onCompositionStart={onType}
          onChange={(event) => {
            onType();
            setEdited(event.target.value);
          }}
        />
      </label>
      <Button
        ref={submitRef}
        type="submit"
        size="sm"
        className="justify-self-start"
        aria-keyshortcuts="Control+Enter Meta+Enter"
        title="Apply to draft (Ctrl+Enter or ⌘+Enter)"
        disabled={!canApply}
      >
        {draft.working ? "Applying…" : "Apply to draft"}
      </Button>
    </form>
  );
}
