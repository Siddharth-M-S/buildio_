import { Button } from "@workspace/ui/components/button";
import { Mic, Square } from "lucide-react";
import type { RefObject } from "react";

import {
  type DraftVoice,
  RfqDraftVoice,
} from "@/components/molecules/rfq-draft-voice";
import { VoiceAgentPanel } from "@/components/molecules/voice-agent-panel";
import { VoiceCommandReview } from "@/components/molecules/voice-command-review";
import { VoiceTranscriptMode } from "@/components/molecules/voice-transcript-mode";
import { VoiceTranscriptPanel } from "@/components/molecules/voice-transcript-panel";
import type { useVoiceTranscript } from "@/hooks/use-voice-transcript";
import { draftVoiceClipSeconds } from "@/lib/voice-wav";

export function WorkspaceVoicePanel({
  voice,
  draft,
  gatewayEnabled,
  active,
  sessionOpen,
  pending,
  idleSeconds,
  muted,
  onMute,
  onDismiss,
  onRetry,
  onStart,
  onType,
  focusTrigger,
  confirmRef,
  runRef,
}: {
  voice: ReturnType<typeof useVoiceTranscript>;
  draft?: DraftVoice;
  gatewayEnabled: boolean;
  active: boolean;
  sessionOpen: boolean;
  pending: boolean;
  idleSeconds: number;
  muted: boolean;
  onMute: () => void;
  onDismiss: () => void;
  onRetry: () => void;
  onStart: () => void;
  onType: () => void;
  focusTrigger: () => void;
  confirmRef: RefObject<HTMLButtonElement | null>;
  runRef: RefObject<HTMLButtonElement | null>;
}) {
  const [firstOption, ...otherOptions] = voice.options;
  const draftDisabled = draft?.blocked || draft?.working;
  const canRetry = active && voice.canRetry && !draftDisabled;
  const confirmButton = !voice.reviewing && (
    <Button
      ref={confirmRef}
      type="button"
      aria-keyshortcuts="Control+Enter Meta+Enter"
      title={`${voice.confirmLabel} (Ctrl+Enter or ⌘+Enter)`}
      size="sm"
      onClick={() => voice.confirm(focusTrigger)}
      disabled={voice.confirmDisabled}
      focusableWhenDisabled
      className="max-sm:min-h-11 aria-disabled:opacity-50"
    >
      {voice.confirmLabel}
      {voice.confirmLabel === "Stop" && <Square aria-hidden="true" />}
    </Button>
  );

  return (
    <VoiceAgentPanel
      title={draft ? "Fill by voice" : undefined}
      wide={gatewayEnabled && voice.mode === "compare"}
      idleMessage={
        active
          ? undefined
          : sessionOpen
            ? "A voice command is active in the header."
            : `Microphone starts in ${idleSeconds} seconds. Click to start now.`
      }
      mediaStream={active ? voice.mediaStream : null}
      onRetry={canRetry ? onRetry : undefined}
      onStart={pending && !sessionOpen ? onStart : undefined}
      modeControl={
        gatewayEnabled && (
          <VoiceTranscriptMode
            mode={voice.mode}
            allowCompare={!draft}
            onChange={(mode) => {
              if (draft) voice.reset();
              voice.setMode(mode);
            }}
            disabled={draft ? voice.capturing || draftDisabled : sessionOpen}
            className="w-full"
          />
        )
      }
      action={
        active &&
        (draft && !voice.capturing ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={draftDisabled}
            onClick={onRetry}
          >
            <Mic aria-hidden="true" /> Record
          </Button>
        ) : (
          confirmButton
        ))
      }
    >
      {draft && active && pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Recording starts in {idleSeconds} seconds. Type to cancel.
        </p>
      )}
      {active &&
        voice.panel &&
        (!draft || voice.capturing || voice.canRetry) && (
          <VoiceTranscriptPanel
            {...voice.panel}
            clipSeconds={draft ? draftVoiceClipSeconds : undefined}
            embedded
          />
        )}
      {active &&
        (draft ? (
          <RfqDraftVoice
            draft={draft}
            transcript={firstOption?.text ?? ""}
            capturing={voice.capturing}
            muted={muted}
            onMute={onMute}
            onType={onType}
            onApplied={voice.reset}
            submitRef={runRef}
          />
        ) : (
          firstOption && (
            <VoiceCommandReview
              options={[firstOption, ...otherOptions]}
              onDone={onDismiss}
              runButtonRef={runRef}
              embedded
            />
          )
        ))}
    </VoiceAgentPanel>
  );
}
