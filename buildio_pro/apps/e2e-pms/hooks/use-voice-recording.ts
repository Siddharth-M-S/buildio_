import { useEffect, useRef, useState } from "react";

import { transcribeVoice } from "@/api/voice/api";
import {
  draftVoiceClipSeconds,
  toVoiceWav,
  voiceClipSeconds,
} from "@/lib/voice-wav";

export type VoiceRecordingResult =
  | { phase: "idle" | "starting" | "transcribing" }
  | { phase: "recording"; mediaStream: MediaStream }
  | {
      phase: "review";
      text: string;
      modelLabel?: string;
      error?: string;
    };

type Capture = {
  stop: () => void;
  cancel: () => void;
};

type SharedCapture = {
  onStream: (stream: MediaStream) => void;
  onStop: () => void;
};

const recordingFormats = ["audio/webm;codecs=opus", "audio/mp4"];

function supportsSharedCapture() {
  const { userAgent } = navigator;
  const chrome = Number(/\bChrome\/(\d+)/.exec(userAgent)?.[1]);
  const firefox = Number(/\bFirefox\/(\d+)/.exec(userAgent)?.[1]);

  // Older engines can silently ignore the audioTrack argument to start().
  return !/\bAndroid\b/.test(userAgent) && (chrome >= 135 || firefox >= 160);
}

export function useVoiceRecording(
  onTranscriptionSettled?: () => void,
  purpose?: "rfq-draft",
) {
  const clipSeconds =
    purpose === "rfq-draft" ? draftVoiceClipSeconds : voiceClipSeconds;
  const [result, setResult] = useState<VoiceRecordingResult>({ phase: "idle" });
  const active = useRef<Capture | null>(null);

  useEffect(() => () => active.current?.cancel(), []);

  function start(sharedCapture?: SharedCapture) {
    if (active.current) return;
    const recordingFormat =
      typeof MediaRecorder !== "undefined" &&
      recordingFormats.find((format) => MediaRecorder.isTypeSupported(format));
    if (
      !recordingFormat ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof OfflineAudioContext === "undefined"
    ) {
      setResult({
        phase: "review",
        text: "",
        error: "Audio recording is unavailable. Try Live transcript.",
      });
      return;
    }
    if (sharedCapture && !supportsSharedCapture()) {
      setResult({
        phase: "review",
        text: "",
        error:
          "Compare both needs shared microphone capture. Try desktop Chrome or switch to AI transcript.",
      });
      return;
    }

    const request = new AbortController();
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    let timer: number | undefined;
    let stopping = false;
    const chunks: Blob[] = [];

    const capture: Capture = { stop, cancel };
    active.current = capture;
    setResult({ phase: "starting" });

    function releaseMic() {
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      stream = undefined;
    }

    function cancel() {
      active.current = null;
      request.abort();
      if (recorder?.state === "recording") recorder.stop();
      releaseMic();
    }

    function finishCapture() {
      if (stopping) return;
      stopping = true;
      window.clearTimeout(timer);
      sharedCapture?.onStop();
    }

    function stop() {
      if (stopping || recorder?.state !== "recording") return;
      setResult({ phase: "transcribing" });
      finishCapture();
      recorder.stop();
    }

    function fail(error: string) {
      if (active.current !== capture) return;
      finishCapture();
      cancel();
      setResult({ phase: "review", text: "", error });
    }

    async function upload(audio: Blob) {
      let wav: Blob | null;
      try {
        wav = await toVoiceWav(audio, clipSeconds);
      } catch {
        fail("Could not prepare the microphone recording. Try again.");
        return;
      }
      if (active.current !== capture) return;
      if (!wav) {
        fail("No speech was detected. Try recording again.");
        return;
      }
      try {
        const { text, modelLabel } = await transcribeVoice(
          wav,
          request.signal,
          purpose,
        ).finally(() => {
          if (active.current === capture) onTranscriptionSettled?.();
        });
        if (active.current !== capture) return;
        active.current = null;
        setResult({ phase: "review", text, modelLabel });
      } catch (error) {
        fail(error instanceof Error ? error.message : "Transcription failed.");
      }
    }

    void navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (mic) => {
        stream = mic;
        if (active.current !== capture) {
          releaseMic();
          return;
        }

        try {
          recorder = new MediaRecorder(mic, { mimeType: recordingFormat });
          recorder.ondataavailable = ({ data }) => {
            if (active.current === capture && data.size) chunks.push(data);
          };
          recorder.onerror = () => fail("The microphone recording failed.");
          recorder.onstop = () => {
            if (active.current !== capture) return;
            const audio = new Blob(chunks, { type: recordingFormat });
            releaseMic();
            if (!stopping || !audio.size) {
              fail("No audio was recorded. Try again.");
              return;
            }
            void upload(audio);
          };
          recorder.start();
          sharedCapture?.onStream(mic);
          timer = window.setTimeout(stop, clipSeconds * 1000);
          setResult({ phase: "recording", mediaStream: mic });
        } catch {
          fail("Could not start microphone recording. Try Live transcript.");
        }
      },
      (error: unknown) => {
        const denied =
          error instanceof DOMException && error.name === "NotAllowedError";
        fail(
          denied
            ? "Allow microphone access and try again."
            : "Could not access the microphone.",
        );
      },
    );
  }

  return {
    result,
    start,
    stop: () => active.current?.stop(),
    cancel: () => {
      active.current?.cancel();
      setResult({ phase: "idle" });
    },
  };
}
