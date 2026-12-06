"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { cn } from "@workspace/ui/lib/utils";

const modeItems = [
  { value: "browser", label: "Live transcript", shortLabel: "Live" },
  { value: "ai", label: "AI transcript", shortLabel: "AI" },
  { value: "compare", label: "Compare both", shortLabel: "Compare" },
] as const;

export type TranscriptMode = (typeof modeItems)[number]["value"];

export function VoiceTranscriptMode({
  mode,
  onChange,
  disabled,
  className,
  allowCompare = true,
}: {
  mode: TranscriptMode;
  onChange: (mode: TranscriptMode) => void;
  disabled?: boolean;
  className?: string;
  allowCompare?: boolean;
}) {
  const selected = modeItems.find((item) => item.value === mode);
  const items = allowCompare ? modeItems : modeItems.slice(0, 2);

  return (
    <Select
      animated
      items={items}
      value={mode}
      onValueChange={onChange}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={`Transcription mode: ${selected?.label ?? ""}`}
        className={cn(
          "text-xs hover:bg-accent max-sm:min-h-11 max-sm:gap-1 max-sm:px-2 sm:text-sm dark:hover:bg-accent",
          className,
        )}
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
        {items.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
