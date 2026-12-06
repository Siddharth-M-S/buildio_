import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { test } from "node:test";

process.env.E2E_PMS_DATABASE_PATH = ":memory:";

const { blankDraft, changedDraftFields, readDraftFields, statusOfDraft } =
  await import("./rfq-draft.ts");
const { approveDraft, mutateDraft } = await import("./rfq-draft-mutations.ts");
const { listStoredDrafts, readStoredDraft } =
  await import("./rfq-draft-store.ts");

test("RFQ voice turns, version restore, and approval use the same account-scoped draft", async () => {
  const actor = { id: "buyer", name: "Buyer" };
  const otherActor = { id: "other", name: "Other" };
  const id = randomUUID();
  const base = { id, sequence: 0, operationId: randomUUID() };
  const initial = {
    ...blankDraft(id).fields,
    title: "Control Panel Assemblies",
    category: "Electrical",
    plants: ["Chennai", "Pune"],
  };
  assert.equal(
    readDraftFields({ ...initial, dueDate: "2027-02-29" }),
    undefined,
  );
  assert.equal(readDraftFields({ ...initial, plants: ["Unknown"] }), undefined);

  const first = await mutateDraft(actor, {
    ...base,
    kind: "manual",
    fields: initial,
  });
  assert.equal(first.draft.revision, 1);
  assert.equal(statusOfDraft(first.draft), "Needs input");
  assert.equal(
    (await approveDraft(actor, { id, sequence: 1 })).approved,
    false,
  );

  const followUp = {
    ...base,
    sequence: 1,
    operationId: randomUUID(),
    kind: "voice",
    transcript: "Sometime in January.",
  };
  const clarify = async () => ({
    fields: initial,
    reply: "When are quotes due?",
    question: "When are quotes due?",
    voiceOutcome: "clarification",
  });
  const clarified = await mutateDraft(actor, followUp, clarify);
  assert.equal(clarified.draft.revision, 1);
  assert.equal(clarified.draft.events.length, 2);
  assert.equal(clarified.draft.events[1].transcript, followUp.transcript);
  assert.equal(clarified.draft.events[1].question, "When are quotes due?");

  const correction = {
    ...followUp,
    sequence: 2,
    operationId: randomUUID(),
    transcript: "January 15, 2027. Remove Chennai and mark it urgent.",
  };
  const interpret = async (draft) => ({
    fields: {
      ...draft.fields,
      plants: ["Pune"],
      urgent: true,
      dueDate: "2027-01-15",
    },
    reply: "Updated three fields.",
    voiceOutcome: "applied",
  });
  const saved = await mutateDraft(actor, correction, interpret);
  assert.equal(saved.draft.revision, 2);
  assert.deepEqual(changedDraftFields(initial, saved.draft.fields), [
    "plants",
    "dueDate",
    "urgent",
  ]);
  const repeated = await mutateDraft(actor, correction, () =>
    assert.fail("should reuse saved result"),
  );
  assert.equal(repeated.draft.events.length, 3);

  const edit = {
    ...base,
    sequence: 3,
    operationId: randomUUID(),
    kind: "manual",
    fields: { ...saved.draft.fields, title: "Another title" },
  };
  const restore = {
    ...base,
    sequence: 3,
    operationId: randomUUID(),
    kind: "restore",
    revision: 1,
  };
  const writes = await Promise.all([
    mutateDraft(actor, restore),
    mutateDraft(actor, edit),
  ]);
  assert.equal(writes.filter(({ draft }) => draft).length, 1);
  assert.equal(writes.filter(({ status }) => status === 409).length, 1);
  assert.equal(writes[0].draft.revision, 3);
  assert.deepEqual(writes[0].draft.fields, initial);

  const restored = await mutateDraft(actor, {
    ...restore,
    sequence: 4,
    revision: 2,
    operationId: randomUUID(),
  });
  assert.equal(restored.draft.revision, 4);
  assert.equal(statusOfDraft(restored.draft), "Ready for review");
  assert.equal(await readStoredDraft(otherActor.id, id), undefined);
  assert.deepEqual(await listStoredDrafts(otherActor.id), []);
  assert.equal(
    (await approveDraft(otherActor, { id, sequence: 5 })).approved,
    false,
  );
  assert.equal(
    (await approveDraft(actor, { id, sequence: 3 })).approved,
    false,
  );

  assert.equal((await approveDraft(actor, { id, sequence: 5 })).approved, true);
  assert.equal((await listStoredDrafts(actor.id))[0].sequence, 6);
  const approved = (await readStoredDraft(actor.id, id)).draft;
  assert.equal(statusOfDraft(approved), "Approved");
  assert.equal(approved.events.at(-1).revision, 4);
  assert.equal(
    (await mutateDraft(actor, { ...edit, sequence: 6 })).status,
    409,
  );
});
