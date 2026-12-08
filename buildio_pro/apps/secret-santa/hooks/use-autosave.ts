"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  autosaveReducer,
  autosaveState,
  sameValue,
} from "@/lib/autosave-state";

export function useAutosave<T>(
  initial: T,
  persist: (value: T) => Promise<unknown>,
  failureMessage: string,
  enabled = true,
) {
  const [state, dispatch] = useReducer(
    autosaveReducer<T>,
    initial,
    autosaveState<T>,
  );
  const saving = useRef(false);
  const dirty = !sameValue(state.draft, state.saved);

  useEffect(() => {
    if (!sameValue(initial, state.remote)) {
      dispatch({ type: "remote", value: initial });
    }
  }, [initial, state.remote]);

  const save = useCallback(async () => {
    if (!enabled || saving.current || !dirty) return;
    const snapshot = state.draft;
    saving.current = true;
    dispatch({ type: "saving" });
    try {
      await persist(snapshot);
      dispatch({ type: "saved", value: snapshot });
    } catch (error) {
      dispatch({
        type: "failed",
        value: snapshot,
        error: getErrorMessage(error, failureMessage),
      });
    } finally {
      saving.current = false;
    }
  }, [dirty, enabled, failureMessage, persist, state.draft]);

  useEffect(() => {
    if (!enabled || !dirty || state.error || state.status === "saving") return;
    const timer = setTimeout(() => void save(), 1000);
    return () => clearTimeout(timer);
  }, [dirty, enabled, save, state.error, state.status]);

  useEffect(() => {
    if (state.status !== "saved") return;
    const timer = setTimeout(() => dispatch({ type: "idle" }), 2000);
    return () => clearTimeout(timer);
  }, [state.status]);

  return {
    draft: state.draft,
    update: (value: T) => dispatch({ type: "edit", value }),
    save,
    dirty,
    error: state.error,
    status: state.status === "saved" && dirty ? "idle" : state.status,
  };
}
