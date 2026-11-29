"use client";

import { Button } from "@workspace/ui/components/button";
import { VoiceButton } from "@workspace/ui/components/elevenlabs/voice-button";
import { Kbd } from "@workspace/ui/components/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { Check, Mic, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useSpeechCommand } from "@/hooks/use-speech-command";

export function FloatingVoiceTranscript() {
  const {
    listen,
    cancel,
    stopAndSend,
    isListening,
    isFinishing,
    speechMessage,
  } = useSpeechCommand();
  const [transcript, setTranscript] = useState("");
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const recording = isListening || isFinishing;
  const confirmDisabled = isFinishing || (!recording && !transcript);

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
      const confirm =
        open &&
        !confirmDisabled &&
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey;
      const button =
        start || dismiss
          ? triggerRef.current
          : confirm
            ? confirmRef.current
            : null;
      if (!button) return;

      event.preventDefault();
      if (start) button.focus();
      button.click();
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [open, confirmDisabled]);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript]);

  function start() {
    setOpen(true);
    listen(setTranscript);
  }

  function dismiss() {
    cancel();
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
    if (recording) stopAndSend(acceptTranscript);
    else acceptTranscript(transcript);
  }

  const triggerLabel = confirmed
    ? "Close"
    : open
      ? "Cancel"
      : "Start voice transcription";

  return (
    <section
      aria-label="Voice transcription"
      className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6"
    >
      <div className="flex items-center gap-2 rounded-full border border-white/25 bg-[#12392f] p-1 text-white shadow-lg">
        <Tooltip>
          <TooltipTrigger
            delay={200}
            disabled={open}
            render={
              <VoiceButton
                ref={triggerRef}
                aria-label={triggerLabel}
                aria-controls={open ? "floating-voice-panel" : undefined}
                aria-expanded={open}
                aria-keyshortcuts={open ? "Escape" : "Alt+Shift+V"}
                title={open ? `${triggerLabel} (Esc)` : undefined}
                icon={
                  open ? (
                    <X aria-hidden="true" className="size-4" />
                  ) : (
                    <Mic aria-hidden="true" className="size-5" />
                  )
                }
                onPress={open ? dismiss : start}
                size="icon"
                variant="ghost"
                className="size-10 rounded-full text-white hover:bg-white/20 hover:text-white"
                waveformClassName="rounded-full bg-transparent"
              />
            }
          />
          {!open && (
            <TooltipContent
              side="top"
              align="end"
              sideOffset={12}
              className="max-w-60 rounded-lg px-3 py-2 text-left"
            >
              <p className="text-sm font-semibold">Voice transcription</p>
              <p className="mt-1">Speak to see a live transcript.</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1">
                <dt>Start</dt>
                <dd>
                  <Kbd>Alt + Shift + V</Kbd>
                </dd>
                <dt>Cancel</dt>
                <dd>
                  <Kbd>Esc</Kbd>
                </dd>
                <dt>Confirm</dt>
                <dd className="flex items-center gap-1">
                  <Kbd>Ctrl + Enter</Kbd>
                  <Kbd>⌘ + Enter</Kbd>
                </dd>
              </dl>
            </TooltipContent>
          )}
        </Tooltip>
        {open &&
          (confirmed ? (
            <span
              role="status"
              className="flex items-center gap-1.5 pr-3 text-xs font-medium text-[#c5eadc]"
            >
              <Check aria-hidden="true" className="size-4" />
              Confirmed
            </span>
          ) : (
            <>
              {recording && (
                <span className="px-1 text-xs font-medium text-[#c5eadc]">
                  {isFinishing ? "Finalizing…" : "Listening…"}
                </span>
              )}
              <Button
                ref={confirmRef}
                type="button"
                aria-label="Okay"
                aria-keyshortcuts="Control+Enter Meta+Enter"
                title="Okay (Ctrl+Enter or ⌘+Enter)"
                size="icon"
                onClick={confirm}
                disabled={confirmDisabled}
                focusableWhenDisabled
                className="size-10 rounded-full bg-[#c5eadc] text-[#12392f] hover:bg-[#d9f4ea] aria-disabled:opacity-50"
              >
                <Check aria-hidden="true" className="size-5" />
              </Button>
            </>
          ))}
      </div>
      {open && (
        <div
          id="floating-voice-panel"
          className="order-first w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[#beddd1] bg-[#f2faf6] px-3.5 py-2.5 text-[#12392f] shadow-md"
        >
          <div
            ref={transcriptRef}
            aria-label={confirmed ? "Confirmed transcript" : "Live transcript"}
            className="max-h-[3lh] overflow-y-auto whitespace-pre-wrap wrap-anywhere text-sm leading-5"
            role="log"
            tabIndex={0}
          >
            {transcript || (
              <span className="text-[#47685d]">
                {isListening ? "Listening…" : "No transcript yet."}
              </span>
            )}
          </div>
          {recording && (
            <p className="sr-only" role="status">
              {speechMessage}
            </p>
          )}
          {speechMessage && !recording && !confirmed && (
            <p className="mt-1.5 text-xs text-[#8d3028]" role="alert">
              {speechMessage}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
