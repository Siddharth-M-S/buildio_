import { Badge } from "@workspace/ui/components/badge";

import type { VoiceModelOption } from "@/lib/voice-settings";

export function AiAuditModelOptions({
  options,
  label,
  selected,
  disabled,
  showModelIds,
  onSelect,
}: {
  options: readonly VoiceModelOption[];
  label?: string;
  selected: string;
  disabled: boolean;
  showModelIds: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="min-h-0 overflow-y-auto [scrollbar-gutter:stable]">
      <fieldset
        aria-label={label}
        disabled={disabled}
        className="min-w-0 space-y-2 pr-2"
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer gap-3 rounded-md border p-3 motion-safe:transition-colors has-[:checked]:border-primary has-[:checked]:bg-muted/50"
          >
            <input
              type="radio"
              name="voice-setting-option"
              value={option.value}
              checked={selected === option.value}
              onChange={() => onSelect(option.value)}
              className="mt-1 accent-primary"
            />
            <span className="min-w-0 space-y-1">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-sm font-medium">
                  {option.free
                    ? option.label.replace(/\s*\(free\)$/i, "")
                    : option.label}
                </span>
                {option.free ? (
                  <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                    Free
                  </Badge>
                ) : (
                  showModelIds && (
                    <Badge
                      variant="secondary"
                      className="max-w-full wrap-anywhere whitespace-normal tabular-nums"
                    >
                      {option.price ?? "Price unavailable"}
                    </Badge>
                  )
                )}
              </span>
              {showModelIds && (
                <span className="block wrap-anywhere text-xs text-muted-foreground">
                  {option.value}
                </span>
              )}
              {option.description && (
                <span className="block text-sm text-muted-foreground">
                  {option.description}
                </span>
              )}
              {option.fast && (
                <span className="flex flex-wrap gap-2 pt-1">
                  <Badge variant="outline">Fast</Badge>
                </span>
              )}
            </span>
          </label>
        ))}
        {options.length === 0 && (
          <p className="pms-fade py-5 text-center text-sm text-muted-foreground">
            No models match this search.
          </p>
        )}
      </fieldset>
    </div>
  );
}
