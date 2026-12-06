import { useRouter } from "next/navigation";
import { useState } from "react";

import type { TranscriptOption } from "@/components/molecules/voice-command-review";
import type { TranscriptMode } from "@/components/molecules/voice-transcript-mode";
import { useSpeechCommand } from "@/hooks/use-speech-command";
import { useVoiceRecording } from "@/hooks/use-voice-recording";
import type { VoiceSettings } from "@/lib/voice-settings";

export function useVoiceTranscript(
  gatewayEnabled: boolean,
  browserSpeech: VoiceSettings["browser"],
  purpose?: "rfq-draft",
) {
  const router = useRouter();
  const {
    listen,
    cancel,
    stopAndSend,
    isStarting,
    isListening,
    isFinishing,
    mediaStream: browserStream,
    speechMessage,
  } = useSpeechCommand(browserSpeech);
  const voice = useVoiceRecording(() => {
    if (window.location.pathname === "/ai-audit") router.refresh();
  }, purpose);
  const [mode, setMode] = useState<TranscriptMode>(
    gatewayEnabled ? "ai" : "browser",
  );
  const [transcript, setTranscript] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const recording = isStarting || isListening || isFinishing;
  const modelMode = gatewayEnabled && mode !== "browser";
  const comparing = modelMode && mode === "compare";
  const voicePhase = voice.result.phase;
  const confirmDisabled = modelMode
    ? voicePhase !== "recording"
    : isStarting || isFinishing || (!isListening && !transcript);

  function start() {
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

  function reset() {
    cancel();
    voice.cancel();
    setTranscript("");
    setConfirmed(false);
  }

  function confirm(onConfirmed: () => void) {
    function acceptTranscript(text: string) {
      setTranscript(text);
      setConfirmed(true);
      onConfirmed();
    }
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
    if (
      confirmed ||
      (comparing && reviewing && transcript) ||
      (purpose === "rfq-draft" && !modelMode && transcript)
    ) {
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

  const showPanel =
    !options.length ||
    comparing ||
    speechMessage ||
    (voice.result.phase === "review" && voice.result.error);

  return {
    mode,
    setMode,
    start,
    reset,
    confirm,
    reviewing,
    capturing: modelMode
      ? voicePhase === "starting" ||
        voicePhase === "recording" ||
        voicePhase === "transcribing"
      : recording,
    canRetry: modelMode
      ? voice.result.phase === "review" && Boolean(voice.result.error)
      : !recording && Boolean(speechMessage),
    options,
    listening: modelMode ? voicePhase === "recording" : isListening,
    mediaStream: modelMode
      ? voice.result.phase === "recording"
        ? voice.result.mediaStream
        : null
      : browserStream,
    confirmDisabled,
    confirmLabel: modelMode || recording ? "Stop" : "Review transcript",
    panel: showPanel
      ? ({
          transcript,
          confirmed,
          recording,
          speechMessage,
          mode: modelMode ? (comparing ? "compare" : "ai") : "browser",
          modelResult: modelMode ? voice.result : undefined,
        } as const)
      : null,
  };
}
