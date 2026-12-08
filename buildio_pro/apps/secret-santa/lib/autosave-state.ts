export type AutosaveState<T> = {
  draft: T;
  saved: T;
  remote: T;
  status: "idle" | "saving" | "saved";
  error: string;
};

type AutosaveEvent<T> =
  | { type: "edit" | "remote" | "saved"; value: T }
  | { type: "failed"; value: T; error: string }
  | { type: "saving" | "idle" };

export function sameValue<T>(left: T, right: T) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function autosaveState<T>(value: T): AutosaveState<T> {
  return {
    draft: value,
    saved: value,
    remote: value,
    status: "idle",
    error: "",
  };
}

export function autosaveReducer<T>(
  state: AutosaveState<T>,
  event: AutosaveEvent<T>,
): AutosaveState<T> {
  switch (event.type) {
    case "edit":
      return {
        ...state,
        draft: event.value,
        error: "",
        status: state.status === "saving" ? "saving" : "idle",
      };
    case "remote":
      return {
        ...state,
        remote: event.value,
        saved: event.value,
        error: sameValue(state.draft, event.value) ? "" : state.error,
        draft:
          state.status !== "saving" && sameValue(state.draft, state.saved)
            ? event.value
            : state.draft,
      };
    case "saving":
      return { ...state, status: "saving", error: "" };
    case "saved":
      return { ...state, saved: event.value, status: "saved", error: "" };
    case "failed":
      return {
        ...state,
        status: "idle",
        error: sameValue(state.draft, event.value) ? event.error : "",
      };
    case "idle":
      return { ...state, status: "idle" };
  }
}
