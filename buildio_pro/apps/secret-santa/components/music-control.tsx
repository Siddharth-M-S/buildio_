"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { Volume2, VolumeX } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export function MusicControl() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    try {
      if (audio.error) audio.load();
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error("Could not play Christmas music. Try again.");
      }
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        src="/jingle-bells.mp3"
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={
                playing ? "Mute Christmas music" : "Play Christmas music"
              }
              onClick={togglePlayback}
            >
              {playing ? (
                <Volume2 aria-hidden="true" />
              ) : (
                <VolumeX aria-hidden="true" />
              )}
            </Button>
          }
        />
        <TooltipContent>
          {playing ? "Mute Christmas music" : "Play Christmas music"}
        </TooltipContent>
      </Tooltip>
    </>
  );
}
