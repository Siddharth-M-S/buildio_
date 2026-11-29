"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";

const modeItems = [
  { value: "browser", label: "Live transcript", shortLabel: "Live" },
  { value: "ai", label: "AI transcript", shortLabel: "AI" },
  { value: "compare", label: "Compare both", shortLabel: "Compare" },
] as const;

export type TranscriptMode = (typeof modeItems)[number]["value"];

export function VoiceTranscriptMode({
  mode,
  onChange,
}: {
  mode: TranscriptMode;
  onChange: (mode: TranscriptMode) => void;
}) {
  const selected = modeItems.find((item) => item.value === mode);

  return (
    <Select animated items={modeItems} value={mode} onValueChange={onChange}>
      <SelectTrigger
        aria-label={`Transcription mode: ${selected?.label ?? ""}`}
        className="text-xs hover:bg-accent max-sm:min-h-11 max-sm:gap-1 max-sm:px-2 sm:text-sm dark:hover:bg-accent"
      >
        <SelectValue>
          <span className="sm:hidden">{selected?.shortLabel}</span>
          <span className="hidden sm:inline">{selected?.label}</span>
        </SelectValue>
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
