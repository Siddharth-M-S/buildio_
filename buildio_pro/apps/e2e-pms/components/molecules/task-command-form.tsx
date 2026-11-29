"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { useSpeechCommand } from "@/hooks/use-speech-command";
import { parseTaskCommand } from "@/lib/task-command";

const example = "Show completed tasks for Product launch";

export function TaskCommandForm() {
  const router = useRouter();
  const {
    listen,
    cancel,
    stopAndSend,
    isListening,
    isFinishing,
    inputLevel,
    speechMessage,
  } = useSpeechCommand();
  const [command, setCommand] = useState("");
  const [error, setError] = useState("");
  const recording = isListening || isFinishing;

  function runCommand(text: string) {
    const result = parseTaskCommand(text);
    if ("error" in result) {
      setError(result.error);
      return;
    }

    setError("");
    router.push(result.href);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recording) return;
    cancel();
    runCommand(command);
  }

  function startRecording() {
    setError("");
    listen((transcript) => {
      setCommand(transcript);
    });
  }

  function stopAndSubmit() {
    stopAndSend((transcript) => {
      setCommand(transcript);
      runCommand(transcript);
    });
  }

  return (
    <form className="panel filters command-form" onSubmit={submit}>
      <label>
        Task command
        <input
          aria-describedby={
            error ? "task-command-help task-command-error" : "task-command-help"
          }
          aria-invalid={Boolean(error)}
          value={command}
          readOnly={recording}
          onChange={(event) => {
            cancel();
            setError("");
            setCommand(event.target.value);
          }}
        />
      </label>
      <button type="submit" disabled={recording}>
        Run command
      </button>
      <button
        type="button"
        onClick={isListening ? stopAndSubmit : startRecording}
        disabled={isFinishing}
      >
        {isFinishing
          ? "Finishing…"
          : isListening
            ? "Stop & Send"
            : "Start recording"}
      </button>
      {recording && (
        <button type="button" onClick={cancel}>
          Cancel recording
        </button>
      )}
      <div className="command-help">
        <p id="task-command-help" className="muted">
          Try this example
        </p>
        <button
          className="command-example"
          type="button"
          onClick={() => runCommand(example)}
          disabled={recording}
        >
          {example}
        </button>
        {error ? (
          <p id="task-command-error" className="command-error" role="alert">
            {error}
          </p>
        ) : (
          <p role="status">{speechMessage}</p>
        )}
        {inputLevel !== null && (
          <div className="mic-meter">
            <span>Mic level</span>
            <meter
              className="mic-meter-track"
              min={0}
              max={1}
              value={inputLevel}
              aria-label="Microphone input level"
            />
          </div>
        )}
      </div>
    </form>
  );
}
