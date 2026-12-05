"use client";

import { useEffect, type RefObject } from "react";

export type LiveMicrophoneRecorderOptions = {
  active: boolean;
  fftSize: number;
  smoothingTimeConstant: number;
  enableAudioPlayback: boolean;
  onError?: (error: Error) => void;
  onReset?: () => void;
  historyRef: RefObject<number[]>;
  setDragOffset?: (offset: number) => void;
  analyserRef: RefObject<AnalyserNode | null>;
  audioContextRef: RefObject<AudioContext | null>;
  streamRef: RefObject<MediaStream | null>;
  mediaRecorderRef: RefObject<MediaRecorder | null>;
  audioChunksRef: RefObject<Blob[]>;
  audioBufferRef: RefObject<AudioBuffer | null>;
  sourceNodeRef: RefObject<AudioBufferSourceNode | null>;
  scrubSourceRef: RefObject<AudioBufferSourceNode | null>;
};

export function useLiveMicrophoneRecorder(
  options: LiveMicrophoneRecorderOptions,
) {
  const {
    active,
    fftSize,
    smoothingTimeConstant,
    enableAudioPlayback,
    onError,
    onReset,
    historyRef,
    setDragOffset,
    analyserRef,
    audioContextRef,
    streamRef,
    mediaRecorderRef,
    audioChunksRef,
    audioBufferRef,
    sourceNodeRef,
    scrubSourceRef,
  } = options;

  useEffect(() => {
    const stopRecording = () => {
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };

    if (!active) {
      stopRecording();
      if (enableAudioPlayback && audioChunksRef.current.length > 0) {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });
        void audioBlob
          .arrayBuffer()
          .then(async (arrayBuffer) => {
            if (audioContextRef.current) {
              audioBufferRef.current =
                await audioContextRef.current.decodeAudioData(arrayBuffer);
            }
          })
          .catch((error: unknown) => {
            console.error("Error processing audio:", error);
          });
      }
      return;
    }

    setDragOffset?.(0);
    historyRef.current = [];
    audioChunksRef.current = [];
    audioBufferRef.current = null;
    onReset?.();

    const setupMicrophone = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        streamRef.current = stream;

        const audioContext = new (
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext
        )();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = fftSize;
        analyser.smoothingTimeConstant = smoothingTimeConstant;

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        if (enableAudioPlayback) {
          const mediaRecorder = new MediaRecorder(stream);
          mediaRecorderRef.current = mediaRecorder;

          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.start(100);
        }
      } catch (error) {
        onError?.(error as Error);
      }
    };

    setupMicrophone();

    // Playback nodes can be replaced after recording starts. Stop the active nodes.
    const stopPlayback = () => {
      sourceNodeRef.current?.stop();
      scrubSourceRef.current?.stop();
    };

    return () => {
      stopRecording();
      stopPlayback();
    };
  }, [
    active,
    fftSize,
    smoothingTimeConstant,
    onError,
    setDragOffset,
    enableAudioPlayback,
    historyRef,
    onReset,
    analyserRef,
    audioBufferRef,
    audioChunksRef,
    audioContextRef,
    mediaRecorderRef,
    scrubSourceRef,
    sourceNodeRef,
    streamRef,
  ]);
}
