import type { DatabaseSync } from "node:sqlite";

import {
  categories,
  groupTypes,
  itemAt,
  partsPerCategory,
  partVariants,
  plants,
  supplierPrefixes,
  suppliersPerCategory,
} from "./sourcing-catalog.ts";
import { seedRfqs } from "./sourcing-rfq-seed.ts";
import { sourcingSchema } from "./sourcing-schema.ts";

export function seedSourcing(db: DatabaseSync, today = new Date()) {
  const startOfDay = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  const date = (offset: number) =>
    new Date(startOfDay + offset * 86_400_000).toISOString().slice(0, 10);
  let state = 20261129;
  const random = (limit: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return Math.floor((state / 2_147_483_647) * limit);
  };

  db.exec("PRAGMA foreign_keys = ON; BEGIN IMMEDIATE;");
  try {
    const initialized = db
      .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'supplier_groups'")
      .get();
    if (!initialized) {
      db.exec(sourcingSchema);
      seedCatalog(db, date, random);
      seedContracts(db, date, random);
      seedRfqs(db, date, random);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function seedCatalog(
  db: DatabaseSync,
  date: (offset: number) => string,
  random: (limit: number) => number,
) {
  const insertGroup = db.prepare("INSERT INTO supplier_groups VALUES (?, ?)");
  const insertSupplier = db.prepare(
    "INSERT INTO suppliers VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const insertCert = db.prepare(
    "INSERT INTO supplier_certifications VALUES (?, ?, ?)",
  );
  const insertPart = db.prepare("INSERT INTO parts VALUES (?, ?, ?, ?)");
  const insertPlant = db.prepare("INSERT INTO plants VALUES (?, ?, ?, ?)");
  const regions = ["North", "South", "West", "East", "Central"];
  const approvals = [
    "Approved",
    "Approved",
    "Approved",
    "Approved",
    "Conditional",
    "Pending",
    "Suspended",
  ];
  const risks = ["Low", "Low", "Medium", "Medium", "High"];
  const supplierCount = categories.length * suppliersPerCategory;

  plants.forEach(([code, city], index) => {
    insertPlant.run(index + 1, code, `${city} Plant`, city);
  });

  categories.forEach(([category, ...parts], categoryIndex) => {
    groupTypes.forEach((type, groupIndex) => {
      const groupId = categoryIndex * groupTypes.length + groupIndex + 1;
      insertGroup.run(groupId, `${category} ${type}`);
      supplierPrefixes.forEach((prefix, supplierIndex) => {
        const id = (groupId - 1) * supplierPrefixes.length + supplierIndex + 1;
        const isDemoSupplier = id === suppliersPerCategory + 1;
        insertSupplier.run(
          id,
          groupId,
          `SUP-${String(id).padStart(4, "0")}`,
          `${prefix} ${category} ${type}`,
          isDemoSupplier ? "South" : itemAt(regions, random(regions.length)),
          isDemoSupplier
            ? "Approved"
            : itemAt(approvals, random(approvals.length)),
          isDemoSupplier ? "Low" : itemAt(risks, random(risks.length)),
        );
        insertCert.run(
          id,
          "ISO 9001",
          date(isDemoSupplier ? 32 : random(730) - 90),
        );
        if ((id * 73) % supplierCount < 190) {
          const certification = random(2) === 0 ? "IATF 16949" : "ISO 14001";
          insertCert.run(id, certification, date(random(730) - 90));
        }
      });
    });

    parts.forEach((part, partIndex) => {
      partVariants.forEach((variant, variantIndex) => {
        const id =
          categoryIndex * partsPerCategory +
          partIndex * partVariants.length +
          variantIndex +
          1;
        insertPart.run(
          id,
          `PT-${String(id).padStart(4, "0")}`,
          `${part} ${variant}`,
          category,
        );
      });
    });
  });
}

function seedContracts(
  db: DatabaseSync,
  date: (offset: number) => string,
  random: (limit: number) => number,
) {
  const insertContract = db.prepare(
    "INSERT INTO contracts VALUES (?, ?, ?, ?, ?, ?, 'INR')",
  );
  const insertLine = db.prepare(
    "INSERT INTO contract_lines VALUES (?, ?, ?, ?, ?)",
  );
  const supplierCount = categories.length * suppliersPerCategory;

  for (let id = 1; id <= 480; id++) {
    const isDemoContract = id <= 2;
    const supplierId = isDemoContract
      ? suppliersPerCategory + 1
      : random(supplierCount) + 1;
    const category = Math.floor((supplierId - 1) / suppliersPerCategory);
    const status =
      isDemoContract || id % 10 < 8
        ? "Signed"
        : id % 10 === 8
          ? "Draft"
          : "Cancelled";
    const ends = isDemoContract ? (id === 1 ? 25 : 60) : random(581) - 150;
    const starts = ends - (180 + random(360));
    insertContract.run(
      id,
      `CTR-${String(id).padStart(4, "0")}`,
      supplierId,
      status,
      date(starts),
      date(ends),
    );

    const lineCount = id <= 360 ? 4 : 3;
    const partOffset = isDemoContract ? 0 : random(partsPerCategory);
    for (let line = 0; line < lineCount; line++) {
      const partId =
        category * partsPerCategory +
        ((partOffset + line) % partsPerCategory) +
        1;
      const plantId = isDemoContract ? id : random(plants.length) + 1;
      insertLine.run(
        id,
        partId,
        plantId,
        100 * (150 + random(12_500)),
        100 * (5 + random(850)),
      );
    }
  }
}
