"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useCallback, useEffect, useRef, useState } from "react";

import type { PROFILE_EMOJIS } from "../lib/emoji";
import { useRoomConfig } from "../lib/room-config";
import { displayNameSchema, type Role } from "../lib/validators";

type Profile = {
  name: string;
  emoji?: (typeof PROFILE_EMOJIS)[number];
  role?: Role;
};

export function useProfileAutosave(
  initial: Profile,
  token: string,
  showRole: boolean,
) {
  const { app } = useRoomConfig();
  const rename = useMutation(api.user.renameUser);
  const setEmoji = useMutation(api.user.setProfileEmoji);
  const setRole = useMutation(api.user.setUserRole);
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const remote = useRef(initial);
  const saving = useRef(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const [composing, setComposing] = useState(false);
  const dirty =
    draft.name.trim() !== saved.name ||
    draft.emoji !== saved.emoji ||
    (showRole && draft.role !== saved.role);

  function update(patch: Partial<Profile>) {
    setDraft((current) => ({ ...current, ...patch }));
    setError("");
    setStatus((current) => (current === "saving" ? current : "idle"));
  }

  useEffect(() => {
    const previous = remote.current;
    const next = {
      name: initial.name,
      emoji: initial.emoji,
      role: initial.role,
    };
    if (
      previous.name === next.name &&
      previous.emoji === next.emoji &&
      previous.role === next.role
    )
      return;
    remote.current = next;
    setSaved(next);
    setDraft((current) => ({
      name: current.name.trim() === previous.name ? next.name : current.name,
      emoji: current.emoji === previous.emoji ? next.emoji : current.emoji,
      role: current.role === previous.role ? next.role : current.role,
    }));
  }, [initial.emoji, initial.name, initial.role]);

  const save = useCallback(async () => {
    if (saving.current || composing || !dirty) return;
    const parsed = displayNameSchema.safeParse(draft.name);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Enter a valid display name.",
      );
      return;
    }
    const snapshot = { ...draft, name: parsed.data };
    saving.current = true;
    setStatus("saving");
    setError("");
    try {
      if (snapshot.name !== saved.name) {
        await rename({ app, token, name: snapshot.name });
        setSaved((current) => ({ ...current, name: snapshot.name }));
      }
      if (snapshot.emoji && snapshot.emoji !== saved.emoji) {
        await setEmoji({ app, token, emoji: snapshot.emoji });
        setSaved((current) => ({ ...current, emoji: snapshot.emoji }));
      }
      if (showRole && snapshot.role !== saved.role) {
        await setRole({ app, token, role: snapshot.role });
        setSaved((current) => ({ ...current, role: snapshot.role }));
      }
      setStatus("saved");
    } catch (failure) {
      setError(
        failure instanceof ConvexError && typeof failure.data === "string"
          ? failure.data
          : "Could not save your profile. Try again.",
      );
      setStatus("idle");
    } finally {
      saving.current = false;
    }
  }, [
    app,
    composing,
    dirty,
    draft,
    rename,
    saved,
    setEmoji,
    setRole,
    showRole,
    token,
  ]);

  useEffect(() => {
    if (!dirty || composing || error || status === "saving") return;
    const timeout = setTimeout(() => void save(), 1000);
    return () => clearTimeout(timeout);
  }, [composing, dirty, error, save, status]);

  useEffect(() => {
    if (status !== "saved") return;
    const timeout = setTimeout(
      () => setStatus((current) => (current === "saved" ? "idle" : current)),
      2000,
    );
    return () => clearTimeout(timeout);
  }, [status]);

  return {
    draft,
    update,
    save,
    dirty,
    error,
    setComposing,
    status: status === "saved" && dirty ? "idle" : status,
  };
}
