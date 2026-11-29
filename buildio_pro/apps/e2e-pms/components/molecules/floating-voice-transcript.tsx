"use client";

import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { VoiceCommandExamples } from "@/components/molecules/voice-command-examples";
import {
  VoiceCommandReview,
  type TranscriptOption,
} from "@/components/molecules/voice-command-review";
import { VoiceTranscriptTrigger } from "@/components/molecules/voice-transcript-help";
import {
  VoiceTranscriptMode,
  type TranscriptMode,
} from "@/components/molecules/voice-transcript-mode";
import { VoiceTranscriptPanel } from "@/components/molecules/voice-transcript-panel";
import { useSpeechCommand } from "@/hooks/use-speech-command";
import { useVoiceRecording } from "@/hooks/use-voice-recording";
import type { VoiceSettings } from "@/lib/voice-settings";

const modelStatus = {
  idle: "",
  starting: "Starting microphone…",
  recording: "Recording…",
  transcribing: "Transcribing…",
  review: "",
};

export function FloatingVoiceTranscript({
  gatewayEnabled,
  browserSpeech,
}: {
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
}) {
  const router = useRouter();
  const {
    listen,
    cancel,
    stopAndSend,
    isStarting,
    isListening,
    isFinishing,
    speechMessage,
  } = useSpeechCommand(browserSpeech);
  const voice = useVoiceRecording(() => {
    if (window.location.pathname === "/ai-audit") router.refresh();
  });
  const [mode, setMode] = useState<TranscriptMode>(
    gatewayEnabled ? "ai" : "browser",
  );
  const [transcript, setTranscript] = useState("");
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  const recording = isStarting || isListening || isFinishing;
  const modelMode = gatewayEnabled && mode !== "browser";
  const comparing = modelMode && mode === "compare";
  const voicePhase = voice.result.phase;
  const confirmDisabled = modelMode
    ? voicePhase !== "recording"
    : isStarting || isFinishing || (!isListening && !transcript);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;

      const start =
        !open &&
        event.altKey &&
        event.shiftKey &&
        event.code === "KeyV" &&
        !event.ctrlKey &&
        !event.metaKey;
      const dismiss =
        open &&
        event.key === "Escape" &&
        !event.altKey &&
        !event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey;
      const accept =
        open &&
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey;
      const button =
        start || dismiss
          ? triggerRef.current
          : accept
            ? (runRef.current ?? (confirmDisabled ? null : confirmRef.current))
            : null;
      if (!button) return;

      event.preventDefault();
      if (start) button.focus();
      if (!button.disabled) button.click();
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [open, confirmDisabled]);

  function start() {
    setOpen(true);
    if (comparing) {
      voice.start({
        onStream: (stream) => listen(setTranscript, stream),
        onStop: () => stopAndSend(setTranscript),
      });
    } else if (modelMode) {
      voice.start();
    } else {
      listen(setTranscript);
    }
  }

  function dismiss() {
    cancel();
    voice.cancel();
    setTranscript("");
    setConfirmed(false);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function acceptTranscript(text: string) {
    setTranscript(text);
    setConfirmed(true);
    triggerRef.current?.focus();
  }

  function confirm() {
    if (modelMode) voice.stop();
    else if (recording) stopAndSend(acceptTranscript);
    else acceptTranscript(transcript);
  }

  const reviewing = confirmed || (modelMode && voicePhase === "review");
  const options: TranscriptOption[] = [];
  if (!recording) {
    if (modelMode && voice.result.phase === "review" && voice.result.text) {
      options.push({
        source: comparing ? "compare-ai" : "ai",
        label: "AI",
        text: voice.result.text,
      });
    }
    if (confirmed || (comparing && reviewing && transcript)) {
      options.push({
        source: comparing ? "compare-browser" : "browser",
        label: "Browser",
        text: transcript,
      });
    }
    if (!options.length && (reviewing || (!modelMode && speechMessage))) {
      options.push({
        source: comparing ? "compare-ai" : modelMode ? "ai" : "browser",
        label: "Type a command",
        text: "",
      });
    }
  }
  const [firstOption, ...otherOptions] = options;
  const triggerLabel = reviewing
    ? "Close"
    : open
      ? "Cancel"
      : "Start voice command";
  const confirmLabel = modelMode || recording ? "Stop" : "Review transcript";
  const browserStatus = isStarting
    ? "Starting microphone…"
    : isFinishing
      ? "Finalizing…"
      : isListening
        ? "Listening…"
        : "";
  const status = modelMode ? modelStatus[voicePhase] : browserStatus;
  const showPanel =
    !firstOption ||
    comparing ||
    speechMessage ||
    (voice.result.phase === "review" && voice.result.error);

  return (
    <section
      aria-label="Voice transcription"
      className="relative ml-auto flex shrink-0 items-center gap-1 sm:gap-2"
    >
      {!open && <VoiceCommandExamples />}
      {gatewayEnabled && !open && (
        <VoiceTranscriptMode mode={mode} onChange={setMode} />
      )}
      {open && status && (
        <span
          role="status"
          className="text-xs font-medium text-muted-foreground max-sm:sr-only"
        >
          <span key={status} className="pms-fade">
            {status}
          </span>
        </span>
      )}
      <VoiceTranscriptTrigger
        ref={triggerRef}
        open={open}
        recording={modelMode ? voicePhase === "recording" : isListening}
        label={triggerLabel}
        mode={gatewayEnabled ? mode : "browser"}
        onClick={open ? dismiss : start}
      />
      {open && !reviewing && (
        <Button
          ref={confirmRef}
          type="button"
          aria-keyshortcuts="Control+Enter Meta+Enter"
          title={`${confirmLabel} (Ctrl+Enter or ⌘+Enter)`}
          size="sm"
          onClick={confirm}
          disabled={confirmDisabled}
          focusableWhenDisabled
          className="max-sm:min-h-11 aria-disabled:opacity-50"
        >
          {confirmLabel}
        </Button>
      )}
      <FadePresence
        visible={open}
        id="workspace-voice-panel"
        className="absolute top-full right-0 mt-2 flex max-h-[calc(100dvh-4.5rem)] w-max max-w-[calc(100vw-2rem)] flex-col items-end gap-2 overflow-y-auto rounded-2xl"
      >
        {showPanel && (
          <VoiceTranscriptPanel
            transcript={transcript}
            confirmed={confirmed}
            browserStatus={browserStatus}
            recording={recording}
            speechMessage={speechMessage}
            mode={modelMode ? (comparing ? "compare" : "ai") : "browser"}
            modelResult={modelMode ? voice.result : undefined}
          />
        )}
        {firstOption && (
          <VoiceCommandReview
            options={[firstOption, ...otherOptions]}
            onDone={dismiss}
            runButtonRef={runRef}
          />
        )}
      </FadePresence>
    </section>
  );
}
