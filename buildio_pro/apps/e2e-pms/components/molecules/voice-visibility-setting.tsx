"use client";

import { Switch } from "@workspace/ui/components/switch";
import { Check, LoaderCircle } from "lucide-react";
import { useId, useOptimistic, useState, useTransition } from "react";

import { saveVoiceVisibility } from "@/actions/voice-visibility-preference";
import type { VoiceSurface } from "@/lib/voice-visibility-preference";

const settings: {
  surface: VoiceSurface;
  label: string;
  description: string;
}[] = [
  {
    surface: "header",
    label: "Voice command in header",
    description: "Show voice command controls in the workspace header.",
  },
  {
    surface: "floating",
    label: "Floating Voice agent",
    description: "Show the draggable Voice agent button on workspace pages.",
  },
];

export function VoiceVisibilitySetting({
  initialValues,
}: {
  initialValues: Record<VoiceSurface, boolean>;
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-xl border bg-card"
    >
      <header className="border-b px-5 py-4 sm:px-6">
        <h2 id={headingId}>Voice controls</h2>
      </header>
      <div className="divide-y px-5 sm:px-6">
        {settings.map((setting) => (
          <VoiceVisibilityRow
            key={setting.surface}
            {...setting}
            initialValue={initialValues[setting.surface]}
          />
        ))}
      </div>
    </section>
  );
}

function VoiceVisibilityRow({
  surface,
  label,
  description,
  initialValue,
}: (typeof settings)[number] & { initialValue: boolean }) {
  const switchId = useId();
  const descriptionId = useId();
  const [value, setValue] = useOptimistic(initialValue);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  function update(nextValue: boolean) {
    setError("");
    setStatus("");
    startTransition(async () => {
      setValue(nextValue);
      const saved = await saveVoiceVisibility(surface, nextValue).catch(
        () => false,
      );
      if (!saved) {
        setError("Could not save. Try again.");
        return;
      }
      setStatus("Saved");
    });
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 py-4">
      <label className="cursor-pointer" htmlFor={switchId}>
        <span className="block text-sm font-medium">{label}</span>
        <span
          id={descriptionId}
          className="mt-1 block text-sm text-muted-foreground"
        >
          {description}
        </span>
      </label>
      <p role="status" className="flex size-4 items-center justify-center">
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin text-muted-foreground"
          />
        ) : status ? (
          <Check
            aria-hidden="true"
            className="size-4 text-green-600 dark:text-green-400"
          />
        ) : null}
        <span className="sr-only">{pending ? "Saving…" : status}</span>
      </p>
      <Switch
        id={switchId}
        aria-label={label}
        aria-describedby={descriptionId}
        checked={value}
        disabled={pending}
        onCheckedChange={update}
      />
      <p
        role="alert"
        className="col-span-full text-sm text-destructive not-empty:mt-2"
      >
        {error}
      </p>
    </div>
  );
}
