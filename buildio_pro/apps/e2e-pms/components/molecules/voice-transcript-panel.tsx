import { useEffect, useRef } from "react";

import type { VoiceRecordingResult } from "@/hooks/use-voice-recording";
import { voiceClipSeconds } from "@/lib/voice-wav";

export function VoiceTranscriptPanel({
  transcript,
  confirmed,
  browserStatus,
  recording,
  speechMessage,
  mode,
  modelResult,
}: {
  transcript: string;
  confirmed: boolean;
  browserStatus: string;
  recording: boolean;
  speechMessage: string;
  mode: "browser" | "ai" | "compare";
  modelResult?: VoiceRecordingResult;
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
      className={`max-w-full shrink-0 rounded-2xl border bg-popover px-3.5 py-2.5 text-popover-foreground shadow-md ${mode === "compare" ? "grid w-[34rem] grid-cols-2 gap-3" : "w-80"}`}
    >
      {showBrowser && (
        <div className="min-w-0">
          {mode === "compare" && (
            <p className="mb-1 text-xs font-semibold">Browser</p>
          )}
          <div
            ref={transcriptRef}
            aria-label={confirmed ? "Confirmed transcript" : "Live transcript"}
            className="max-h-[3lh] overflow-y-auto whitespace-pre-wrap wrap-anywhere text-sm leading-5"
            role="log"
            tabIndex={0}
          >
            {transcript || (
              <span className="text-muted-foreground">
                {browserStatus || "No transcript yet."}
              </span>
            )}
          </div>
          {recording && (
            <p className="sr-only" role="status">
              {speechMessage}
            </p>
          )}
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
                      ? `Recording… Stop or wait ${voiceClipSeconds} seconds to transcribe.`
                      : "No transcript yet."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
