"use client";

import { Button } from "@workspace/ui/components/button";
import { Textarea } from "@workspace/ui/components/textarea";
import { Mic, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";

import { OptionPicker } from "@/components/molecules/option-picker";
import { RfqDraftVoiceHelp } from "@/components/molecules/rfq-draft-voice-help";
import { useSpeechCommand } from "@/hooks/use-speech-command";
import { useVoiceRecording } from "@/hooks/use-voice-recording";
import { draftTranscriptLimit } from "@/lib/rfq-draft";
import type { VoiceSettings } from "@/lib/voice-settings";
import { draftVoiceClipSeconds } from "@/lib/voice-wav";

const transcriptItems = [
  { value: "ai", label: "AI transcript" },
  { value: "browser", label: "Browser transcript" },
] as const;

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
  browser,
  gatewayEnabled,
  disabled,
  working,
  feedback,
  onApply,
}: {
  browser: VoiceSettings["browser"];
  gatewayEnabled: boolean;
  disabled: boolean;
  working: boolean;
  feedback?: { id: string; text: string };
  onApply: (transcript: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"ai" | "browser">(
    gatewayEnabled ? "ai" : "browser",
  );
  const [edited, setEdited] = useState<string>();
  const [liveText, setLiveText] = useState("");
  const [muted, setMuted] = useState(false);
  const browserSpeech = useSpeechCommand(browser);
  const recording = useVoiceRecording(undefined, "rfq-draft");
  const ai = mode === "ai";
  const result = recording.result;
  const listening = ai
    ? result.phase === "recording"
    : browserSpeech.isListening;
  const starting = ai ? result.phase === "starting" : browserSpeech.isStarting;
  const transcribing = ai
    ? result.phase === "transcribing"
    : browserSpeech.isFinishing;
  const capturing = listening || starting || transcribing;
  const text = (
    edited ?? (ai && result.phase === "review" ? result.text : liveText)
  ).slice(0, draftTranscriptLimit);
  const error =
    !capturing &&
    (ai
      ? result.phase === "review" && result.error
      : browserSpeech.speechMessage);
  const notice = error || feedback?.text;

  useEffect(() => {
    // Only speak finalized replies. Starting another turn cancels playback first.
    if (notice && !muted && !capturing) speak(notice);
    // Capture transitions and mute have their own handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice, feedback?.id]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function reset() {
    recording.cancel();
    browserSpeech.cancel();
    setLiveText("");
    setEdited(undefined);
  }

  function start() {
    window.speechSynthesis?.cancel();
    reset();
    if (ai) recording.start();
    else browserSpeech.listen(setLiveText);
  }

  return (
    <section
      aria-labelledby="rfq-draft-voice-title"
      className="grid gap-3 rounded-xl border bg-muted/35 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Mic className="size-4 text-primary" aria-hidden="true" />
        <h2 id="rfq-draft-voice-title" className="font-semibold">
          Fill by voice
        </h2>
        <RfqDraftVoiceHelp />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="ml-auto"
          aria-label={muted ? "Unmute spoken replies" : "Mute spoken replies"}
          onClick={() => {
            window.speechSynthesis?.cancel();
            setMuted(!muted);
          }}
        >
          {muted ? (
            <VolumeX aria-hidden="true" />
          ) : (
            <Volume2 aria-hidden="true" />
          )}
        </Button>
      </div>
      {!gatewayEnabled && (
        <p className="text-sm text-muted-foreground">
          Voice editing requires AI Gateway. You can still fill the RFQ
          manually.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {gatewayEnabled && (
          <OptionPicker
            label="Transcription mode"
            items={transcriptItems}
            value={mode}
            disabled={capturing || working}
            size="sm"
            onValueChange={(value) => {
              if (value !== "ai" && value !== "browser") return;
              reset();
              setMode(value);
            }}
          />
        )}
        {listening ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              ai ? recording.stop() : browserSpeech.stopAndSend(setLiveText)
            }
          >
            <Square aria-hidden="true" /> Stop recording
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!gatewayEnabled || disabled || capturing || working}
            onClick={start}
          >
            <Mic aria-hidden="true" /> Record
          </Button>
        )}
        {capturing && (
          <Button type="button" size="sm" variant="ghost" onClick={reset}>
            Cancel
          </Button>
        )}
        <span role="status" className="text-xs text-muted-foreground">
          {starting
            ? "Starting microphone…"
            : transcribing
              ? "Transcribing…"
              : listening
                ? ai
                  ? `Recording · up to ${draftVoiceClipSeconds} seconds`
                  : "Listening…"
                : ""}
        </span>
      </div>
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (
            !gatewayEnabled ||
            disabled ||
            working ||
            capturing ||
            !text.trim()
          )
            return;
          void onApply(text).then((success) => {
            if (success) reset();
          });
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium">
          Transcript or typed request
          <Textarea
            rows={2}
            value={text}
            maxLength={draftTranscriptLimit}
            placeholder="Describe the RFQ or tell me what to change."
            disabled={!gatewayEnabled || capturing || working || disabled}
            onChange={(event) => setEdited(event.target.value)}
          />
        </label>
        <Button
          type="submit"
          size="sm"
          className="justify-self-start"
          disabled={
            !gatewayEnabled || disabled || working || capturing || !text.trim()
          }
        >
          {working ? "Applying…" : "Apply to draft"}
        </Button>
      </form>
      {(error || feedback) && (
        <div className="flex items-center gap-2 rounded-md border bg-background p-2.5">
          <p role={error ? "alert" : "status"} className="grow text-sm">
            {notice}
          </p>
          {!muted && !capturing && !!notice && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Replay spoken reply"
              onClick={() => speak(notice)}
            >
              <Volume2 aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
