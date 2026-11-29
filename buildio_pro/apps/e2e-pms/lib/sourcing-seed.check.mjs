import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

import { db as appDb } from "./database.ts";
import { seedSourcing } from "./sourcing-seed.ts";
import { getTasks } from "./tasks.ts";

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
assert.equal(getTasks().length, 6);
assert.equal(
  getTasks("Product launch", "Done")[0]?.title,
  "Write launch checklist",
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
