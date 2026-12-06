import { useEffect, useRef } from "react";

import type { VoiceRecordingResult } from "@/hooks/use-voice-recording";
import { voiceClipSeconds } from "@/lib/voice-wav";

export function VoiceTranscriptPanel({
  transcript,
  confirmed,
  recording,
  speechMessage,
  mode,
  modelResult,
  embedded = false,
  clipSeconds = voiceClipSeconds,
}: {
  transcript: string;
  confirmed: boolean;
  recording: boolean;
  speechMessage: string;
  mode: "browser" | "ai" | "compare";
  modelResult?: VoiceRecordingResult;
  embedded?: boolean;
  clipSeconds?: number;
}) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const showBrowser = mode !== "ai";
  const showModel = mode !== "browser";
  const result = modelResult;
  const modelLabel = result?.phase === "review" && result.modelLabel;
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript]);

  return (
    <div
      className={`max-w-full shrink-0 ${embedded ? "w-full" : `rounded-2xl border bg-popover px-3.5 py-2.5 text-popover-foreground shadow-md ${mode === "compare" ? "w-[34rem]" : "w-80"}`} ${mode === "compare" ? "grid grid-cols-2 gap-3" : ""}`}
    >
      {showBrowser && (
        <div className="min-w-0">
          {mode === "compare" && (
            <p className="mb-1 text-xs font-semibold">Browser</p>
          )}
          {recording && (
            <p className="text-sm text-muted-foreground" role="status">
              {speechMessage}
            </p>
          )}
          <div
            ref={transcriptRef}
            aria-label={confirmed ? "Confirmed transcript" : "Live transcript"}
            className="max-h-[3lh] overflow-y-auto whitespace-pre-wrap wrap-anywhere text-sm leading-5"
            role="log"
            tabIndex={transcript ? 0 : undefined}
          >
            {transcript ||
              (!recording && (
                <span className="text-muted-foreground">
                  No transcript yet.
                </span>
              ))}
          </div>
          {speechMessage && !recording && !confirmed && (
            <p
              className="pms-fade mt-1.5 text-xs text-destructive"
              role="alert"
            >
              {speechMessage}
            </p>
          )}
        </div>
      )}
      {showModel && result && (
        <div className={`min-w-0 ${mode === "compare" ? "border-l pl-3" : ""}`}>
          <p className="mb-1 text-xs font-semibold">
            {modelLabel ? `AI · ${modelLabel}` : "AI transcript"}
          </p>
          {result.phase === "review" && result.error ? (
            <p className="pms-fade text-xs text-destructive" role="alert">
              {result.error}
            </p>
          ) : (
            <p
              className="max-h-[6lh] overflow-y-auto wrap-anywhere text-sm"
              aria-live="polite"
            >
              {result.phase === "review"
                ? result.text
                : result.phase === "transcribing"
                  ? "Transcribing…"
                  : result.phase === "starting"
                    ? "Starting microphone…"
                    : result.phase === "recording"
                      ? `Recording… Stop or wait ${clipSeconds} seconds to transcribe.`
                      : "No transcript yet."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
