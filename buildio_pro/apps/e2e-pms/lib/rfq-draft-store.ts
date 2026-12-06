import { createHash } from "node:crypto";

import { db } from "./database.ts";
import type { DraftSummary, RfqDraft } from "./rfq-draft.ts";
import { getSharedStore } from "./shared-storage.ts";

db.exec(`
  CREATE TABLE IF NOT EXISTS rfq_drafts (
    owner TEXT NOT NULL,
    id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (owner, id)
  )
`);

const storeName = "e2e-pms-rfq-drafts";

function ownerPrefix(owner: string) {
  return createHash("sha256").update(owner).digest("hex") + "/";
}

function summarize(draft: RfqDraft): DraftSummary {
  const { id, revision, fields, updatedAt, approvedAt, events } = draft;
  return {
    id,
    revision,
    fields,
    updatedAt,
    approvedAt,
    sequence: events.length,
  };
}

export async function readStoredDraft(owner: string, id: string) {
  const store = getSharedStore(storeName);
  if (store) {
    const key = ownerPrefix(owner) + id;
    // Follow the saved RFQ views' missing-key lookup to avoid waiting on absent blobs.
    const { blobs } = await store.list({ prefix: key });
    if (!blobs.some((blob) => blob.key === key)) return;
    const result = await store.getWithMetadata(key, { type: "json" });
    if (result?.data && result.etag)
      return { draft: result.data as RfqDraft, etag: result.etag };
    return;
  }
  const row = db
    .prepare("SELECT data FROM rfq_drafts WHERE owner = ? AND id = ?")
    .get(owner, id);
  if (typeof row?.data === "string")
    return { draft: JSON.parse(row.data) as RfqDraft };
}

export async function writeStoredDraft(
  owner: string,
  draft: RfqDraft,
  previous?: Awaited<ReturnType<typeof readStoredDraft>>,
) {
  const store = getSharedStore(storeName);
  const sequence = draft.events.length;
  if (store) {
    const key = ownerPrefix(owner) + draft.id;
    const result = await store.setJSON(
      key,
      draft,
      previous?.etag ? { onlyIfMatch: previous.etag } : { onlyIfNew: true },
    );
    return result.modified;
  }
  const data = JSON.stringify(draft);
  const result = previous
    ? db
        .prepare(
          "UPDATE rfq_drafts SET sequence = ?, data = ? WHERE owner = ? AND id = ? AND sequence = ?",
        )
        .run(sequence, data, owner, draft.id, previous.draft.events.length)
    : db
        .prepare(
          "INSERT INTO rfq_drafts VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
        )
        .run(owner, draft.id, sequence, data);
  return result.changes === 1;
}

export async function listStoredDrafts(owner: string) {
  const store = getSharedStore(storeName);
  let drafts: DraftSummary[];
  if (store) {
    const { blobs } = await store.list({ prefix: ownerPrefix(owner) });
    // ponytail: one aggregate per draft with conditional writes. Store summary rows
    // separately if the queue grows beyond the demo's small collection.
    drafts = [];
    for (let offset = 0; offset < blobs.length; offset += 10) {
      const records = await Promise.all(
        blobs
          .slice(offset, offset + 10)
          .map(
            async ({ key }) =>
              (await store.get(key, { type: "json" })) as RfqDraft | null,
          ),
      );
      drafts.push(
        ...records.flatMap((draft) => (draft ? [summarize(draft)] : [])),
      );
    }
  } else {
    drafts = db
      .prepare("SELECT data FROM rfq_drafts WHERE owner = ?")
      .all(owner)
      .map(({ data }) => summarize(JSON.parse(data as string) as RfqDraft));
  }
  return drafts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
