import assert from "node:assert/strict";
import test from "node:test";

import {
  autosaveReducer,
  autosaveState,
  sameValue,
} from "../lib/autosave-state.ts";

test("autosave keeps newer edits through the server echo and save completion", () => {
  let state = autosaveState([0, 1000]);
  assert.ok(sameValue(state.draft, state.saved));
  state = autosaveReducer(state, { type: "edit", value: [0, 2000] });
  state = autosaveReducer(state, { type: "saving" });
  state = autosaveReducer(state, { type: "edit", value: [0, 3000] });
  state = autosaveReducer(state, { type: "remote", value: [0, 2000] });
  state = autosaveReducer(state, { type: "saved", value: [0, 2000] });
  assert.deepEqual(state.draft, [0, 3000]);
  assert.equal(sameValue(state.draft, state.saved), false);
  state = autosaveReducer(state, { type: "saved", value: [0, 3000] });
  state = autosaveReducer(state, { type: "remote", value: [500, 4000] });
  assert.deepEqual(state.draft, [500, 4000]);
});

test("failed date saves keep the draft for retry and clearing stays a real edit", () => {
  let state = autosaveState("2026-12-10");
  state = autosaveReducer(state, { type: "edit", value: "" });
  state = autosaveReducer(state, { type: "saving" });
  state = autosaveReducer(state, {
    type: "failed",
    value: "",
    error: "Offline",
  });
  assert.equal(state.draft, "");
  assert.equal(state.saved, "2026-12-10");
  assert.equal(state.error, "Offline");
  state = autosaveReducer(state, { type: "saving" });
  assert.equal(state.error, "");
  state = autosaveReducer(state, { type: "saved", value: "" });
  assert.ok(sameValue(state.draft, state.saved));
});

test("a failure for an older draft does not block the latest edit", () => {
  let state = autosaveState("2026-12-10");
  state = autosaveReducer(state, { type: "edit", value: "2026-12-11" });
  state = autosaveReducer(state, { type: "saving" });
  state = autosaveReducer(state, { type: "edit", value: "2026-12-12" });
  state = autosaveReducer(state, {
    type: "failed",
    value: "2026-12-11",
    error: "Old failure",
  });
  assert.equal(state.error, "");
  assert.equal(state.draft, "2026-12-12");
  assert.equal(state.status, "idle");
});

test("reverting while a save is running survives its server echo", () => {
  let state = autosaveState("2026-12-10");
  state = autosaveReducer(state, { type: "edit", value: "2026-12-11" });
  state = autosaveReducer(state, { type: "saving" });
  state = autosaveReducer(state, { type: "edit", value: "2026-12-10" });
  state = autosaveReducer(state, { type: "remote", value: "2026-12-11" });
  state = autosaveReducer(state, { type: "saved", value: "2026-12-11" });
  assert.equal(state.draft, "2026-12-10");
  assert.equal(sameValue(state.draft, state.saved), false);
});
