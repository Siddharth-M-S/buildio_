import { useEffect, useRef, useState } from "react";

type Recognition = {
  start(track?: MediaStreamTrack): void;
  stop(): void;
  abort(): void;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const noSpeech = "No speech was recognized. Try again or type your command.";
const speechFailed =
  "Speech recognition failed. Try again or type your command.";
const micDenied =
  "Microphone access was denied. Allow it in your browser or type your command.";
const meterUnavailable = "Listening. Live microphone level is unavailable.";

type OnTranscript = (transcript: string) => void;

type Recording = {
  dispose: () => void;
  send: (onSend: OnTranscript) => void;
};

export function useSpeechCommand() {
  const active = useRef<Recording | null>(null);
  const [phase, setPhase] = useState<"idle" | "listening" | "finishing">(
    "idle",
  );
  const [inputLevel, setInputLevel] = useState<number | null>(null);
  const [speechMessage, setSpeechMessage] = useState("");

  useEffect(() => () => active.current?.dispose(), []);

  function finish(message: string) {
    active.current?.dispose();
    setPhase("idle");
    setInputLevel(null);
    setSpeechMessage(message);
  }

  function listen(onTranscript: OnTranscript) {
    if (active.current) return;

    const { SpeechRecognition, webkitSpeechRecognition } =
      window as SpeechWindow;
    const Recognition = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechMessage(
        "Speech recognition is unavailable in this browser. Type your command instead.",
      );
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    let track: MediaStreamTrack | undefined;
    let releaseAudio: (() => void) | undefined;
    let restartTimer: number | undefined;
    let running = false;
    let started = false;
    let meterAvailable = false;
    let previousText = "";
    let currentText = "";
    let onSend: OnTranscript | undefined;

    const recording: Recording = { dispose, send };
    active.current = recording;
    setPhase("listening");
    setSpeechMessage("Requesting microphone access…");

    function dispose() {
      active.current = null;
      window.clearTimeout(restartTimer);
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
      setInputLevel(null);
      setSpeechMessage("Finalizing transcript…");
      try {
        recognition.stop();
      } catch {
        finish(speechFailed);
      }
    }

    function startRecognition() {
      started = false;
      if (track) recognition.start(track);
      else recognition.start();
      running = true;
    }

    function showListening() {
      setSpeechMessage(
        meterAvailable
          ? "Microphone active. Speak your command."
          : meterUnavailable,
      );
    }

    recognition.onstart = () => {
      if (active.current !== recording || onSend) return;
      started = true;
      showListening();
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
      else finish(speechFailed);
    };
    recognition.onend = () => {
      if (active.current !== recording) return;
      running = false;
      started = false;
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

    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.getUserMedia || !window.AudioContext) {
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

        let context: AudioContext | null = null;
        let frame = 0;
        releaseAudio = () => {
          cancelAnimationFrame(frame);
          stream.getTracks().forEach((track) => track.stop());
          if (context) void context.close().catch(() => {});
        };

        try {
          context = new AudioContext();
          const analyser = context.createAnalyser();
          analyser.fftSize = 1024;
          context.createMediaStreamSource(stream).connect(analyser);
          const samples = new Float32Array(analyser.fftSize);
          const sample = () => {
            if (active.current !== recording || onSend) return;
            analyser.getFloatTimeDomainData(samples);
            let energy = 0;
            for (const amplitude of samples) {
              energy += amplitude * amplitude;
            }
            const level = Math.min(1, Math.sqrt(energy / samples.length) * 5);
            setInputLevel(Math.round(level * 100) / 100);
            frame = requestAnimationFrame(sample);
          };
          track = stream.getAudioTracks()[0];
          if (!track) {
            finish(speechFailed);
            return;
          }

          meterAvailable = true;
          startRecognition();
          void context.resume().then(sample, () => {
            if (active.current === recording && !onSend) {
              meterAvailable = false;
              if (started) showListening();
            }
          });
        } catch {
          if (active.current !== recording) return;
          releaseAudio?.();
          releaseAudio = undefined;
          track = undefined;
          meterAvailable = false;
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
    isListening: phase === "listening",
    isFinishing: phase === "finishing",
    inputLevel,
    speechMessage,
  };
}
