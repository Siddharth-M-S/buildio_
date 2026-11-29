"use client";

import { useIsPresent } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Textarea } from "@workspace/ui/components/textarea";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { runVoiceCommand } from "@/api/voice/api";
import type { VoiceSource } from "@/lib/voice-command";

export type TranscriptOption = {
  source: VoiceSource;
  label: string;
  text: string;
};

export function VoiceCommandReview({
  options,
  onDone,
  runButtonRef,
}: {
  options: [TranscriptOption, ...TranscriptOption[]];
  onDone: () => void;
  runButtonRef: { current: HTMLButtonElement | null };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const present = useIsPresent();
  const [source, setSource] = useState(options[0].source);
  const [edits, setEdits] = useState<Partial<Record<VoiceSource, string>>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [composing, setComposing] = useState(false);
  const [autoArmed, setAutoArmed] = useState(true);
  const pending = useRef<AbortController | null>(null);
  const text =
    edits[source] ??
    options.find((option) => option.source === source)?.text ??
    "";
  const items = options.map(({ source, label }) => ({ value: source, label }));

  useEffect(() => () => pending.current?.abort(), []);
  useLayoutEffect(() => {
    if (!present) pending.current?.abort();
  }, [present]);

  const runAfterIdle = useEffectEvent(
    (draft: string, selected: VoiceSource) => {
      if (autoArmed && text === draft && source === selected) void submit();
    },
  );

  useEffect(() => {
    if (!present || !autoArmed || !text.trim() || composing) return;
    const timer = window.setTimeout(() => runAfterIdle(text, source), 5_000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are excluded from dependencies.
  }, [present, autoArmed, composing, source, text]);

  async function submit() {
    if (!present || composing || !text.trim() || pending.current) return;
    setAutoArmed(false);
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage("");
    try {
      const result = await runVoiceCommand(
        { text, source, pathname },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if ("href" in result) {
        router.push(result.href);
        onDone();
      } else {
        setMessage(result.clarification);
      }
    } catch (error) {
      if (!controller.signal.aborted)
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not run the voice command.",
        );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <form
      className="pms-fade grid w-[26rem] max-w-full shrink-0 gap-2 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-md"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {items.length > 1 && (
        <Select
          animated
          items={items}
          value={source}
          disabled={busy}
          onValueChange={(value) => {
            setSource(value);
            setAutoArmed(true);
            setMessage("");
          }}
        >
          <SelectTrigger size="sm" aria-label="Transcript source">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <label className="grid gap-1 text-sm font-medium">
        Voice command
        <Textarea
          value={text}
          maxLength={1500}
          disabled={busy}
          onChange={(event) => {
            const draft = event.target.value;
            setEdits((existing) => ({ ...existing, [source]: draft }));
            setAutoArmed(true);
            setMessage("");
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          rows={2}
        />
      </label>
      {autoArmed && text.trim() && (
        <p className="text-xs text-muted-foreground" role="note">
          Runs after 5 seconds without changes. Run command or Ctrl+Enter /
          ⌘+Enter to run now.
        </p>
      )}
      {message && (
        <p className="pms-fade text-sm" role="status">
          {message}
        </p>
      )}
      <Button
        ref={runButtonRef}
        type="submit"
        aria-keyshortcuts="Control+Enter Meta+Enter"
        title="Run command (Ctrl+Enter or ⌘+Enter)"
        size="sm"
        className="justify-self-end"
        disabled={busy || !text.trim()}
      >
        {busy ? "Interpreting…" : "Run command"}
      </Button>
    </form>
  );
}
