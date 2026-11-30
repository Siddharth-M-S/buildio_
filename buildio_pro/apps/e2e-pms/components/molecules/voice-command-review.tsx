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
import { Play, X } from "lucide-react";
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

const autoRunDelaySeconds = 3;

export type TranscriptOption = {
  source: VoiceSource;
  label: string;
  text: string;
};

export function VoiceCommandReview({
  options,
  onDone,
  runButtonRef,
  embedded = false,
}: {
  options: [TranscriptOption, ...TranscriptOption[]];
  onDone: () => void;
  runButtonRef: { current: HTMLButtonElement | null };
  embedded?: boolean;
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
    const timer = window.setTimeout(
      () => runAfterIdle(text, source),
      autoRunDelaySeconds * 1000,
    );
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
        if (pathname === "/command-history") router.refresh();
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not run the voice command.",
        );
        if (pathname === "/command-history") router.refresh();
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <form
      className={`pms-fade grid max-w-full shrink-0 gap-2 ${embedded ? "w-full" : "w-[26rem] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-md"}`}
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
          Runs after {autoRunDelaySeconds} seconds without changes. Select Run
          or press Ctrl+Enter / ⌘+Enter to run now. Press Esc to cancel.
        </p>
      )}
      {message && (
        <p className="pms-fade text-sm" role="status">
          {message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-keyshortcuts="Escape"
          title="Cancel (Esc)"
          onClick={() => {
            setAutoArmed(false);
            pending.current?.abort();
            onDone();
          }}
        >
          Cancel <X aria-hidden="true" />
        </Button>
        <Button
          ref={runButtonRef}
          type="submit"
          aria-keyshortcuts="Control+Enter Meta+Enter"
          title="Run (Ctrl+Enter or ⌘+Enter)"
          size="sm"
          disabled={busy || !text.trim()}
        >
          {busy ? "Interpreting…" : "Run"}
          {!busy && <Play aria-hidden="true" />}
        </Button>
      </div>
    </form>
  );
}
