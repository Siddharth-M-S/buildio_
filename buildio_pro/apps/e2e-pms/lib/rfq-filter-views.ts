import { randomUUID } from "node:crypto";

import { db } from "./database.ts";
import { hasAdvancedRfqFilters, type RfqFilters } from "./rfq-filters.ts";
import { getSharedStore } from "./shared-storage.ts";

db.exec(`
  CREATE TABLE IF NOT EXISTS rfq_filter_views (
    id TEXT PRIMARY KEY,
    version INTEGER NOT NULL,
    filters TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

type SavedView = { version: number; filters: RfqFilters; createdAt: string };

export async function applyRfqFilters(filters: RfqFilters) {
  if (!hasAdvancedRfqFilters(filters)) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (typeof value === "string") params.set(key, value);
    }
    return params.size ? `/rfqs?${params}` : "/rfqs";
  }

  const id = randomUUID();
  const view: SavedView = {
    version: 1,
    filters,
    createdAt: new Date().toISOString(),
  };
  const store = getSharedStore("e2e-pms-rfq-views");
  if (store) {
    const result = await store.setJSON(id, view, { onlyIfNew: true });
    if (!result.modified) throw new Error("The RFQ view ID is already in use.");
  } else {
    db.prepare("INSERT INTO rfq_filter_views VALUES (?, ?, ?, ?)").run(
      id,
      view.version,
      JSON.stringify(view.filters),
      view.createdAt,
    );
  }
  return `/rfqs?view=${id}`;
}

export async function readRfqView(id: string) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      id,
    )
  )
    return;
  const store = getSharedStore("e2e-pms-rfq-views");
  if (store) {
    // A direct lookup of a missing blob can exhaust the function's timeout.
    const { blobs } = await store.list({ prefix: id });
    if (!blobs.some(({ key }) => key === id)) return;
    const view = (await store.get(id, { type: "json" })) as SavedView | null;
    return view?.version === 1 ? view.filters : undefined;
  }
  const row = db
    .prepare(
      "SELECT filters FROM rfq_filter_views WHERE id = ? AND version = 1",
    )
    .get(id);
  if (typeof row?.filters === "string")
    return JSON.parse(row.filters) as RfqFilters;
}
