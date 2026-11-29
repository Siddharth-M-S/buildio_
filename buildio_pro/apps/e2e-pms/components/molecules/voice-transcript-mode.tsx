"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";

const modeItems = [
  { value: "browser", label: "Live transcript" },
  { value: "ai", label: "AI transcript" },
  { value: "compare", label: "Compare both" },
] as const;

export type TranscriptMode = (typeof modeItems)[number]["value"];

export function VoiceTranscriptMode({
  mode,
  onChange,
}: {
  mode: TranscriptMode;
  onChange: (mode: TranscriptMode) => void;
}) {
  return (
    <Select items={modeItems} value={mode} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Transcription mode"
        className="text-xs hover:bg-accent sm:text-sm dark:hover:bg-accent"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        side="bottom"
        sideOffset={8}
        align="start"
        alignItemWithTrigger={false}
        className="min-w-(--anchor-width)"
      >
        {modeItems.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
