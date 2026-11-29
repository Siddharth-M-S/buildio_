import assert from "node:assert/strict";
import process from "node:process";
import { DatabaseSync } from "node:sqlite";

import { seedSourcing } from "./sourcing-seed.ts";

process.env.E2E_PMS_DATABASE_PATH = ":memory:";
const { db: appDb } = await import("./database.ts");
const { getRfqDetail } = await import("./rfq-detail.ts");
const {
  getRfqAttentionCounts,
  getRfqCategories,
  getRfqPlants,
  getRfqs,
  getRfqStatusCounts,
} = await import("./rfqs.ts");
const { todayUtc } = await import("./sourcing-format.ts");
const { getWeeklyRfqActivity } = await import("./sourcing-overview.ts");
const { getContracts, getContractRenewalCount, getSuppliers } =
  await import("./sourcing-registers.ts");

const counts = {
  supplier_groups: 60,
  suppliers: 360,
  supplier_certifications: 550,
  plants: 40,
  parts: 900,
  contracts: 480,
  contract_lines: 1_800,
  rfqs: 800,
  rfq_lines: 1_700,
  rfq_suppliers: 3_200,
  quotes: 3_000,
};
for (const [table, expected] of Object.entries(counts)) {
  assert.equal(
    appDb.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count,
    expected,
    table,
  );
}
assert.deepEqual(appDb.prepare("PRAGMA foreign_key_check").all(), []);
assert.equal(
  appDb.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'tasks'").get(),
  undefined,
);
assert.equal(
  getRfqStatusCounts().reduce((total, { count }) => total + count, 0),
  800,
);
assert.equal(getRfqPlants().length, 40);
assert.ok(getRfqCategories().includes("Brakes"));

const firstPage = getRfqs();
assert.equal(firstPage.total, 800);
assert.equal(firstPage.records.length, 50);
assert.equal(getRfqs({ page: 2 }).records[0]?.number, "RFQ-0051");
assert.equal(getRfqs({ page: 100 }).page, 16);
assert.equal(getRfqs({ plant: "Unknown plant" }).total, 0);
assert.equal(getRfqs({ q: "rfq-0002" }).total, 1);

const asOf = todayUtc();
const attention = getRfqAttentionCounts(asOf);
assert.equal(getRfqs({ attention: "due-soon", asOf }).total, attention.dueSoon);
assert.equal(getRfqs({ attention: "overdue", asOf }).total, attention.overdue);
assert.equal(
  getRfqs({ attention: "no-response", asOf }).total,
  attention.noResponse,
);
assert.ok(
  getRfqs({ attention: "priority", asOf }).records.every(
    ({ status }) => status === "Open",
  ),
);
assert.equal(getWeeklyRfqActivity("2026-11-29").length, 8);
assert.equal(getWeeklyRfqActivity("2026-11-30").at(-1)?.start, "2026-11-30");
assert.equal(getSuppliers({ q: "SUP-0025" }).records[0]?.code, "SUP-0025");
assert.equal(
  getContracts({ expiry: "soon", asOf }).total,
  getContractRenewalCount(asOf),
);
const firstContract = getContracts({ q: "CTR-0001" }).records[0];
assert.equal(firstContract?.lineCount, 4);
assert.ok(firstContract?.annualAmountMinor > 0);
const steeringDetail = getRfqDetail("RFQ-0002");
assert.equal(steeringDetail?.rfq.supplierResponses, 1);
assert.equal(steeringDetail?.quotes.length, 2);
assert.ok(
  steeringDetail?.contracts.some(({ number }) => number === "CTR-0001"),
);
assert.equal(getRfqDetail("RFQ-unknown"), undefined);

const chennaiOpen = getRfqs({
  plant: "Chennai",
  status: "Open",
  category: "Brakes",
});
assert.deepEqual(
  chennaiOpen.records
    .filter(({ id }) => id <= 8)
    .map(({ number, supplierResponses }) => [number, supplierResponses]),
  [
    ["RFQ-0001", 0],
    ["RFQ-0003", 1],
    ["RFQ-0005", 2],
    ["RFQ-0008", 1],
  ],
);
const steering = getRfqs({
  plant: "Chennai",
  status: "Open",
  category: "Steering",
});
assert.equal(
  steering.records.find(({ number }) => number === "RFQ-0002")
    ?.supplierResponses,
  1,
);

const date = "2026-11-29";
const db = new DatabaseSync(":memory:");
seedSourcing(db, new Date(date));
const demoQuery = db.prepare(`
  SELECT rfqs.id,
    (SELECT COUNT(DISTINCT supplier_id) FROM quotes WHERE rfq_id = rfqs.id) AS responses
  FROM rfqs
  JOIN plants ON plants.id = rfqs.plant_id
  WHERE plants.city = ?
    AND rfqs.status = 'Open'
    AND rfqs.due_on BETWEEN ? AND date(?, '+' || ? || ' days')
    AND EXISTS (
      SELECT 1 FROM rfq_lines
      JOIN parts ON parts.id = rfq_lines.part_id
      WHERE rfq_lines.rfq_id = rfqs.id AND parts.category IN ('Brakes', 'Steering')
    )
    AND responses < ?
  ORDER BY rfqs.id
`);
const search = (city, days = 30, maxResponses = 2) =>
  demoQuery
    .all(city, date, date, days, maxResponses)
    .map(({ id, responses }) => [id, responses]);

assert.deepEqual(search("Chennai"), [
  [1, 0],
  [2, 1],
  [3, 1],
]);
assert.deepEqual(search("Pune"), [
  [9, 0],
  [10, 1],
  [11, 1],
]);
assert.ok(search("Chennai", 31).some(([id]) => id === 4));
assert.ok(
  search("Chennai", 30, 3).some(
    ([id, responses]) => id === 5 && responses === 2,
  ),
);
assert.equal(
  db.prepare("SELECT COUNT(*) AS count FROM quotes WHERE rfq_id = 2").get()
    .count,
  2,
);

const linkedContract = db
  .prepare(
    `
  SELECT contracts.contract_number
  FROM quotes
  JOIN rfqs ON rfqs.id = quotes.rfq_id
  JOIN contracts ON contracts.supplier_id = quotes.supplier_id
  JOIN contract_lines ON contract_lines.contract_id = contracts.id
    AND contract_lines.part_id = quotes.part_id
    AND contract_lines.plant_id = rfqs.plant_id
  WHERE rfqs.id = 2 AND contracts.contract_number = 'CTR-0001'
`,
  )
  .get();
assert.equal(linkedContract?.contract_number, "CTR-0001");
db.close();
