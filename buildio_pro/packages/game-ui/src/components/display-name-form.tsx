"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useId, useRef, useState, type SubmitEvent } from "react";
import { toast } from "sonner";

import { useRoomConfig } from "../lib/room-config";
import { displayNameSchema } from "../lib/validators";

export function DisplayNameForm({
  username,
  token,
}: Readonly<{
  username: string;
  token: string;
}>) {
  const { app } = useRoomConfig();
  const renameUser = useMutation(api.user.renameUser);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || draft === null || draft === username) return;

    const parsed = displayNameSchema.safeParse(draft);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Enter a valid display name.",
      );
      inputRef.current?.focus();
      return;
    }

    setSaving(true);
    setError("");
    try {
      await renameUser({ app, token, name: parsed.data });
      setDraft(null);
      toast.success("Display name updated");
    } catch (failure) {
      setError(
        failure instanceof ConvexError && typeof failure.data === "string"
          ? failure.data
          : "Could not update your display name. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="grid gap-2" onSubmit={submit}>
      <Label htmlFor={inputId}>Display name</Label>
      <p
        id={`${inputId}-description`}
        className="text-sm text-muted-foreground"
      >
        Your new name appears in every room that uses this guest profile.
      </p>
      <Input
        ref={inputRef}
        id={inputId}
        value={draft ?? username}
        readOnly={saving}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${inputId}-description ${errorId}` : `${inputId}-description`
        }
        onChange={(event) => {
          setDraft(event.target.value);
          setError("");
        }}
      />
      {error && (
        <p id={errorId} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="justify-self-start"
        disabled={saving || draft === null || draft === username}
      >
        {saving ? "Saving…" : "Save display name"}
      </Button>
    </form>
  );
}
