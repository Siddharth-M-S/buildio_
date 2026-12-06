import { categories, plants } from "./sourcing-catalog.ts";

export const draftCategories = categories.map(([name]) => name);
export const draftPlants = plants.map(([, city]) => city).sort();

export const draftFieldLabels = {
  title: "Title",
  category: "Category",
  plants: "Plants",
  dueDate: "Quote deadline",
  urgent: "Urgent",
  instructions: "Supplier instructions",
};

export type DraftField = keyof typeof draftFieldLabels;
export const draftFieldNames = Object.keys(draftFieldLabels) as DraftField[];

export const draftTitleLimit = 180;
export const draftInstructionsLimit = 2000;
export const draftTranscriptLimit = 4000;

export const emptyDraftFields = {
  title: "",
  category: "",
  plants: [] as string[],
  dueDate: "",
  urgent: false,
  instructions: "",
};

export type DraftFields = typeof emptyDraftFields;

export type DraftEvent = {
  operationId: string;
  kind: "manual" | "voice" | "restore" | "approve";
  at: string;
  actor: string;
  revision: number;
  fields?: DraftFields;
  transcript?: string;
  reply?: string;
  question?: string;
  voiceOutcome?: "applied" | "clarification" | "failed" | "no-change";
  restoredRevision?: number;
};

export type RfqDraft = {
  id: string;
  revision: number;
  fields: DraftFields;
  updatedAt: string;
  approvedAt?: string;
  events: DraftEvent[];
};

export type DraftSummary = Omit<RfqDraft, "events"> & { sequence: number };
export type ApprovalTarget = { id: string; sequence: number };

export type DraftMutation = {
  id: string;
  sequence: number;
  operationId: string;
} & (
  | { kind: "manual"; fields: DraftFields }
  | { kind: "voice"; transcript: string }
  | { kind: "restore"; revision: number }
);

export type ApprovalResult = { id: string; approved: boolean; message: string };

export function isDraftId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      value,
    )
  );
}

export function isSequence(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function isDraftFieldValue<K extends DraftField>(
  field: K,
  value: unknown,
): value is DraftFields[K] {
  switch (field) {
    case "urgent":
      return typeof value === "boolean";
    case "plants":
      return (
        Array.isArray(value) &&
        value.length <= draftPlants.length &&
        value.every(
          (plant) => typeof plant === "string" && draftPlants.includes(plant),
        )
      );
    case "category":
      return (
        typeof value === "string" &&
        (value === "" || draftCategories.includes(value))
      );
    case "dueDate": {
      if (value === "") return true;
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
        return false;
      const date = new Date(value + "T00:00:00.000Z");
      return (
        Number.isFinite(date.valueOf()) &&
        date.toISOString().slice(0, 10) === value
      );
    }
    case "title":
      return typeof value === "string" && value.length <= draftTitleLimit;
    case "instructions":
      return (
        typeof value === "string" && value.length <= draftInstructionsLimit
      );
    default:
      return false;
  }
}

function setValidatedField<K extends DraftField>(
  fields: Partial<DraftFields>,
  key: K,
  value: unknown,
) {
  if (!isDraftFieldValue(key, value)) return false;
  fields[key] = value;
  return true;
}

export function readDraftFields(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return;
  const fields = { ...emptyDraftFields };
  const input = value as Record<string, unknown>;
  if (
    !draftFieldNames.every((key) => setValidatedField(fields, key, input[key]))
  )
    return;
  return { ...fields, plants: [...new Set(fields.plants)].sort() };
}

export function changedDraftFields(before: DraftFields, after: DraftFields) {
  return draftFieldNames.filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
}

export function missingDraftFields(fields: DraftFields) {
  return [
    !fields.title.trim() && "title",
    !fields.category && "category",
    !fields.plants.length && "plants",
    !fields.dueDate && "dueDate",
  ].filter((field): field is "title" | "category" | "plants" | "dueDate" =>
    Boolean(field),
  );
}

export function statusOfDraft(draft: Pick<RfqDraft, "fields" | "approvedAt">) {
  if (draft.approvedAt) return "Approved";
  return missingDraftFields(draft.fields).length
    ? "Needs input"
    : "Ready for review";
}

export function blankDraft(id: string): RfqDraft {
  return {
    id,
    revision: 0,
    fields: emptyDraftFields,
    updatedAt: "",
    events: [],
  };
}

export function fieldsAtRevision(draft: RfqDraft, revision: number) {
  if (revision === 0) return emptyDraftFields;
  return draft.events.find(
    (event) => event.revision === revision && event.fields,
  )?.fields;
}

export function appendDraftEvent(
  draft: RfqDraft,
  event: Omit<DraftEvent, "at" | "revision" | "fields">,
  fields = draft.fields,
): RfqDraft {
  const changed = changedDraftFields(draft.fields, fields).length > 0;
  const revision = draft.revision + Number(changed);
  const at = new Date().toISOString();
  return {
    ...draft,
    updatedAt: at,
    approvedAt: event.kind === "approve" ? at : draft.approvedAt,
    revision,
    fields,
    events: [
      ...draft.events,
      { ...event, at, revision, fields: changed ? fields : undefined },
    ],
  };
}
