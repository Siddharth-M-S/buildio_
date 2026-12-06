import { Button } from "@workspace/ui/components/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card";
import { Kbd } from "@workspace/ui/components/kbd";
import { Mic, X } from "lucide-react";
import { type Ref, useState } from "react";

import type { TranscriptMode } from "@/components/molecules/voice-transcript-mode";
import { voiceClipSeconds } from "@/lib/voice-wav";

const descriptions = {
  browser: "Speak to see a live transcript.",
  ai: `Speak once. AI transcribes after Stop or ${voiceClipSeconds} seconds.`,
  compare: `Browser and AI transcripts appear side by side. Recording sends after Stop or ${voiceClipSeconds} seconds.`,
};

export function VoiceTranscriptTrigger({
  ref,
  open,
  recording,
  label,
  mode,
  disabled,
  draft = false,
  onClick,
}: {
  ref: Ref<HTMLButtonElement>;
  open: boolean;
  recording: boolean;
  label: string;
  mode: TranscriptMode;
  disabled?: boolean;
  draft?: boolean;
  onClick: () => void;
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const Icon = open ? X : Mic;

  return (
    <HoverCard
      openDelay={200}
      open={helpOpen && !open}
      onOpenChange={(nextOpen) => setHelpOpen(nextOpen && !open)}
    >
      <HoverCardTrigger asChild>
        <Button
          ref={ref}
          type="button"
          disabled={disabled}
          aria-label={recording ? `Recording. ${label}` : label}
          aria-controls={open ? "workspace-voice-panel" : undefined}
          aria-expanded={open}
          data-recording={recording}
          aria-keyshortcuts={open ? "Escape" : "Alt+Shift+V"}
          title={open ? `${label} (Esc)` : `${label} (Alt+Shift+V)`}
          onClick={() => {
            setHelpOpen(false);
            onClick();
          }}
          // Radix prevents the touchstart default, which would swallow the tap.
          onTouchStartCapture={(event) => event.stopPropagation()}
          variant={open ? "outline" : "default"}
          className={`pms-voice-trigger max-sm:min-h-11 max-sm:min-w-11 ${open ? "" : "max-[380px]:px-0"}`}
        >
          <Icon aria-hidden="true" />
          {open ? (
            <span>{label}</span>
          ) : (
            <>
              <span className="max-[380px]:hidden sm:hidden">
                {draft ? "Fill" : "Start"}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </>
          )}
        </Button>
      </HoverCardTrigger>
      {!open && <VoiceTranscriptHelp mode={mode} retry draft={draft} />}
    </HoverCard>
  );
}

export function VoiceTranscriptHelp({
  mode,
  retry = false,
  note,
  side = "bottom",
  align = "end",
  draft = false,
}: {
  mode: TranscriptMode;
  retry?: boolean;
  note?: string;
  side?: "top" | "bottom";
  align?: "start" | "end";
  draft?: boolean;
}) {
  return (
    <HoverCardContent
      side={side}
      align={align}
      sideOffset={12}
      className="w-72 max-w-[calc(100vw-2rem)] rounded-lg p-3 text-left text-sm"
    >
      <p className="mb-3">
        {draft
          ? "Record or type a request for this RFQ draft."
          : descriptions[mode]}
      </p>
      {note && <p className="mb-3 text-muted-foreground">{note}</p>}
      <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2">
        <dt>{draft ? "Open" : "Start"}</dt>
        <dd>
          <Kbd>Alt + Shift + V</Kbd>
        </dd>
        <dt>Cancel</dt>
        <dd>
          <Kbd>Esc</Kbd>
        </dd>
        <dt>{draft ? "Stop / Apply" : "Stop / Run"}</dt>
        <dd className="flex flex-wrap items-center gap-1">
          <Kbd>Ctrl + Enter</Kbd>
          <span>or</span>
          <Kbd>⌘ + Enter</Kbd>
        </dd>
        {retry && (
          <>
            <dt>Retry after an error</dt>
            <dd>
              <Kbd>Alt + Shift + R</Kbd>
            </dd>
          </>
        )}
      </dl>
    </HoverCardContent>
  );
}
