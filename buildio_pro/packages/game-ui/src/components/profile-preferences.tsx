"use client";

import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { useId } from "react";

import { PROFILE_EMOJIS } from "../lib/emoji";
import { ROLES, ROLE_LABELS } from "../lib/validators";
import { useClickEffect } from "./click-effect-provider";

type ProfileEmoji = (typeof PROFILE_EMOJIS)[number];
type Role = (typeof ROLES)[number];

const CLICK_EFFECTS = [
  "ripple",
  "ring",
  "crosshair",
  "burst",
  "particles",
] as const;

export function ProfileEmojiPreference({
  emoji,
  roomNoun,
  onChange,
}: {
  emoji?: ProfileEmoji;
  roomNoun: string;
  onChange: (emoji: ProfileEmoji) => void;
}) {
  const selectedEmoji = emoji ?? PROFILE_EMOJIS[0];

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium">Profile emoji</legend>
      <p className="mt-2 text-sm text-muted-foreground">
        This emoji appears beside your name in the {roomNoun}.
      </p>
      <div className="my-2 grid grid-cols-5 gap-2 sm:grid-cols-8">
        {PROFILE_EMOJIS.map((option) => (
          <Button
            key={option}
            type="button"
            variant={selectedEmoji === option ? "default" : "outline"}
            aria-label={`Choose ${option}`}
            aria-pressed={selectedEmoji === option}
            className="h-11 px-0 text-2xl"
            onClick={() => onChange(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

export function RolePreference({
  role,
  onChange,
}: {
  role?: Role;
  onChange: (role: Role | undefined) => void;
}) {
  const selectId = useId();

  return (
    <div className="grid gap-2">
      <Label htmlFor={selectId}>Role</Label>
      <NativeSelect
        id={selectId}
        value={role ?? ""}
        onChange={(event) =>
          onChange(
            event.target.value ? (event.target.value as Role) : undefined,
          )
        }
      >
        <NativeSelectOption value="">None</NativeSelectOption>
        {ROLES.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {ROLE_LABELS[option]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}

export function ClickEffectPreference() {
  const { effect, setEffect } = useClickEffect();
  const groupId = useId();

  return (
    <section className="grid gap-3">
      <h2 id={groupId} className="text-sm font-medium">
        Click effect
      </h2>
      <RadioGroup
        aria-labelledby={groupId}
        value={effect}
        onValueChange={(value) =>
          setEffect(value as (typeof CLICK_EFFECTS)[number])
        }
      >
        {CLICK_EFFECTS.map((name) => (
          <Label
            key={name}
            className="flex min-h-8 cursor-pointer items-center gap-2"
          >
            <RadioGroupItem value={name} />
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </Label>
        ))}
      </RadioGroup>
    </section>
  );
}
