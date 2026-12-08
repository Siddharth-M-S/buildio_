"use client";

import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useId } from "react";

import type { useProfileAutosave } from "../hooks/use-profile-autosave";
import { displayNameSchema } from "../lib/validators";
import { ProfileEmojiPreference, RolePreference } from "./profile-preferences";

export function ProfileForm({
  id,
  profile,
  roomNoun,
  showRole,
}: {
  id: string;
  profile: ReturnType<typeof useProfileAutosave>;
  roomNoun: string;
  showRole: boolean;
}) {
  const inputId = useId();
  const invalidName =
    Boolean(profile.error) &&
    !displayNameSchema.safeParse(profile.draft.name).success;

  return (
    <form
      id={id}
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void profile.save();
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor={inputId}>Display name</Label>
        <p
          id={`${inputId}-description`}
          className="text-sm text-muted-foreground"
        >
          Your new name appears in every room that uses this guest profile.
        </p>
        <Input
          id={inputId}
          value={profile.draft.name}
          aria-invalid={invalidName}
          aria-describedby={`${inputId}-description${invalidName ? ` ${id}-error` : ""}`}
          onChange={(event) => profile.update({ name: event.target.value })}
          onCompositionStart={() => profile.setComposing(true)}
          onCompositionEnd={() => profile.setComposing(false)}
        />
      </div>
      <ProfileEmojiPreference
        emoji={profile.draft.emoji}
        roomNoun={roomNoun}
        onChange={(emoji) => profile.update({ emoji })}
      />
      {showRole && (
        <RolePreference
          role={profile.draft.role}
          onChange={(role) => profile.update({ role })}
        />
      )}
      {profile.error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {profile.error}
        </p>
      )}
    </form>
  );
}
