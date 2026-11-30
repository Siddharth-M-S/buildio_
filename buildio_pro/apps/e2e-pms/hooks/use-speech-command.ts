import { useEffect, useRef, useState } from "react";

import {
  getSpeechRecognition,
  onDeviceSpeechLanguage,
} from "../lib/browser-speech.ts";
import type { VoiceSettings } from "../lib/voice-settings.ts";

const noSpeech = "No speech was recognized. Try again or type your command.";
const speechFailed =
  "Speech recognition failed. Try again or type your command.";
const micDenied =
  "Microphone access was denied. Allow it in your browser or type your command.";
const speechPackRequired =
  "Install the English speech pack in Settings → Browser transcript to use on-device recognition.";

type OnTranscript = (transcript: string) => void;

type Recording = {
  dispose: () => void;
  send: (onSend: OnTranscript) => void;
};

export function useSpeechCommand(
  browser: VoiceSettings["browser"] = "default",
) {
  const active = useRef<Recording | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "starting" | "listening" | "finishing"
  >("idle");
  const [speechMessage, setSpeechMessage] = useState("");
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  useEffect(() => () => active.current?.dispose(), []);

  function finish(message: string) {
    active.current?.dispose();
    setPhase("idle");
    setSpeechMessage(message);
    setMediaStream(null);
  }

  function listen(onTranscript: OnTranscript, sharedStream?: MediaStream) {
    if (active.current) return;

    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setSpeechMessage(
        "Speech recognition is unavailable in this browser. Type your command instead.",
      );
      return;
    }

    const recognition = new Recognition();
    if (browser === "on-device") {
      if (!("processLocally" in recognition)) {
        setSpeechMessage(
          "On-device recognition is unavailable in this browser. Choose Browser default in Settings → Browser transcript.",
        );
        return;
      }
      recognition.processLocally = true;
      recognition.lang = onDeviceSpeechLanguage;
    }
    recognition.continuous = true;
    recognition.interimResults = true;

    let track: MediaStreamTrack | undefined;
    let releaseAudio: (() => void) | undefined;
    let restartTimer: number | undefined;
    let finalizeTimer: number | undefined;
    let running = false;
    let previousText = "";
    let currentText = "";
    let onSend: OnTranscript | undefined;

    const recording: Recording = { dispose, send };
    active.current = recording;
    setPhase("starting");
    setSpeechMessage("Requesting microphone access…");

    function dispose() {
      active.current = null;
      window.clearTimeout(restartTimer);
      window.clearTimeout(finalizeTimer);
      if (running) recognition.abort();
      releaseAudio?.();
    }

    function getTranscript() {
      return [previousText, currentText].filter(Boolean).join(" ");
    }

    function sendTranscript() {
      const transcript = getTranscript();
      finish(transcript ? "" : noSpeech);
      if (transcript) onSend?.(transcript);
    }

    function send(callback: OnTranscript) {
      if (onSend) return;
      onSend = callback;
      if (!running) {
        sendTranscript();
        return;
      }

      setPhase("finishing");
      setSpeechMessage("Finalizing transcript…");
      try {
        if (sharedStream) {
          finalizeTimer = window.setTimeout(() => {
            finish("Browser transcription did not finish.");
          }, 2500);
        }
        recognition.stop();
      } catch {
        finish(speechFailed);
      }
    }

    function startRecognition() {
      if (track) recognition.start(track);
      else recognition.start();
      running = true;
    }

    recognition.onstart = () => {
      if (active.current !== recording || onSend) return;
      setPhase("listening");
      setSpeechMessage("Microphone active. Speak your command.");
    };
    recognition.onresult = ({ results }) => {
      if (active.current !== recording) return;

      // Each update includes the full result list for this recognition session.
      const segments = [];
      for (let index = 0; index < results.length; index++) {
        const segment = results[index]?.[0]?.transcript.trim();
        if (segment) segments.push(segment);
      }
      currentText = segments.join(" ");
      onTranscript(getTranscript());
    };
    recognition.onerror = ({ error }) => {
      if (active.current !== recording || error === "no-speech") return;
      running = false;
      if (error === "not-allowed") finish(micDenied);
      else if (error === "language-not-supported" && browser === "on-device") {
        finish(speechPackRequired);
      } else finish(speechFailed);
    };
    recognition.onend = () => {
      if (active.current !== recording) return;
      running = false;
      if (onSend) {
        sendTranscript();
        return;
      }

      previousText = getTranscript();
      currentText = "";
      setSpeechMessage("Reconnecting speech recognition…");
      restartTimer = window.setTimeout(() => {
        if (active.current === recording) tryStartRecognition();
      }, 250);
    };

    function tryStartRecognition() {
      try {
        startRecognition();
      } catch {
        finish(speechFailed);
      }
    }

    if (sharedStream) {
      track = sharedStream.getAudioTracks()[0];
      if (track) tryStartRecognition();
      else finish(speechFailed);
      return;
    }

    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.getUserMedia) {
      tryStartRecognition();
      return;
    }

    void mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (active.current !== recording) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        releaseAudio = () =>
          stream.getTracks().forEach((track) => track.stop());
        track = stream.getAudioTracks()[0];
        if (!track) {
          finish(speechFailed);
          return;
        }

        try {
          startRecognition();
          if (active.current === recording) setMediaStream(stream);
        } catch {
          if (active.current !== recording) return;
          releaseAudio();
          releaseAudio = undefined;
          track = undefined;
          tryStartRecognition();
        }
      })
      .catch((error: unknown) => {
        if (active.current !== recording) return;
        const name = error instanceof DOMException ? error.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          finish(micDenied);
        } else if (name === "NotFoundError") {
          finish("No microphone was found. Connect one or type your command.");
        } else {
          finish(speechFailed);
        }
      });
  }

  return {
    listen,
    cancel: () => finish(""),
    stopAndSend: (onSend: OnTranscript) => active.current?.send(onSend),
    isStarting: phase === "starting",
    isListening: phase === "listening",
    isFinishing: phase === "finishing",
    mediaStream: phase === "listening" ? mediaStream : null,
    speechMessage,
  };
}
