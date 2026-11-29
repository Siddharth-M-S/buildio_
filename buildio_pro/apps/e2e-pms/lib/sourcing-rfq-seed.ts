import type { DatabaseSync } from "node:sqlite";

import {
  categories,
  itemAt,
  partsPerCategory,
  partVariants,
  plants,
  suppliersPerCategory,
} from "./sourcing-catalog.ts";

const buyers = [
  "Aditi Rao",
  "Arjun Menon",
  "Divya Shah",
  "Karan Joshi",
  "Meera Nair",
  "Nikhil Sen",
  "Priya Iyer",
  "Vikram Sethi",
];
const purposes = [
  "Volume ramp-up",
  "Annual sourcing",
  "Service spares",
  "Alternate supplier",
];
const rfqCount = 800;
const quoteCycle = [0, 1, 2, 3, 5, 6, 6, 7];
const demoRfqs = [
  {
    category: 0,
    title: "Brake caliper capacity expansion",
    status: "Open",
    due: 9,
    quotes: 0,
  },
  {
    category: 1,
    title: "Steering rack renewal",
    status: "Open",
    due: 18,
    quotes: 2,
  },
  {
    category: 0,
    title: "Front brake service kits",
    status: "Open",
    due: 30,
    quotes: 1,
  },
  {
    category: 1,
    title: "Steering service parts",
    status: "Open",
    due: 31,
    quotes: 1,
  },
  {
    category: 0,
    title: "Brake hardware second source",
    status: "Open",
    due: 15,
    quotes: 2,
    splitQuotes: true,
  },
  {
    category: 1,
    title: "Steering pilot build",
    status: "Closed",
    due: 12,
    quotes: 1,
  },
  {
    category: 2,
    title: "Electrical harness capacity",
    status: "Open",
    due: 15,
    quotes: 0,
  },
  {
    category: 0,
    title: "Brake spares replenishment",
    status: "Open",
    due: -1,
    quotes: 1,
  },
];
const demoPlantCount = 2;

export function seedRfqs(
  db: DatabaseSync,
  date: (offset: number) => string,
  random: (limit: number) => number,
) {
  const insertRfq = db.prepare(
    "INSERT INTO rfqs VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR')",
  );
  const insertLine = db.prepare("INSERT INTO rfq_lines VALUES (?, ?, ?, ?)");
  const insertInvite = db.prepare("INSERT INTO rfq_suppliers VALUES (?, ?, ?)");
  const insertQuote = db.prepare(
    "INSERT INTO quotes VALUES (?, ?, ?, ?, ?, ?, ?)",
  );

  const demoCount = demoRfqs.length * demoPlantCount;
  const baseQuoteCount =
    demoPlantCount * demoRfqs.reduce((sum, rfq) => sum + rfq.quotes, 0) +
    Array.from({ length: rfqCount - demoCount }, (_, index) =>
      itemAt(quoteCycle, index % quoteCycle.length),
    ).reduce((sum, count) => sum + count, 0);
  let extraQuotes = 3_000 - baseQuoteCount;

  for (let index = 0; index < rfqCount; index++) {
    const demo =
      index < demoCount ? itemAt(demoRfqs, index % demoRfqs.length) : undefined;
    const id = index + 1;
    const plantIndex = demo
      ? Math.floor(index / demoRfqs.length)
      : random(plants.length);
    const category = demo?.category ?? random(categories.length);
    const lineCount = index < 100 ? 3 : 2;
    let due = demo?.due ?? random(241) - 150;
    if (
      !demo &&
      plantIndex < demoPlantCount &&
      category < 2 &&
      due >= 0 &&
      due <= 30
    ) {
      // Keep the featured search at three matches as the rest of the dataset grows.
      due += 31;
    }

    let quoteCount =
      demo?.quotes ??
      itemAt(quoteCycle, (index - demoCount) % quoteCycle.length);
    if (!demo && quoteCount === 5 && extraQuotes > 0) {
      quoteCount++;
      extraQuotes--;
    }
    const status =
      demo?.status ?? rfqStatus(due, quoteCount, lineCount, random(4));
    const issued = Math.min(due - 14 - random(30), -5);
    const partOffset = demo ? 0 : random(partsPerCategory);
    const supplierOffset = demo ? 0 : random(suppliersPerCategory);
    const firstPartName = itemAt(
      itemAt(categories, category),
      1 + Math.floor(partOffset / partVariants.length),
    );
    const purpose = itemAt(purposes, random(purposes.length));

    insertRfq.run(
      id,
      `RFQ-${String(id).padStart(4, "0")}`,
      demo?.title ?? `${firstPartName} · ${purpose}`,
      plantIndex + 1,
      itemAt(buyers, random(buyers.length)),
      status,
      date(issued),
      date(due),
    );

    const partIds = [];
    const targetPrices = [];
    for (let line = 0; line < lineCount; line++) {
      const partId =
        category * partsPerCategory +
        ((partOffset + line) % partsPerCategory) +
        1;
      const targetPrice = 100 * (150 + random(12_500));
      partIds.push(partId);
      targetPrices.push(targetPrice);
      insertLine.run(id, partId, 50 * (10 + random(500)), targetPrice);
    }

    const supplierIds = [];
    for (let invite = 0; invite < 4; invite++) {
      const supplierId =
        category * suppliersPerCategory +
        ((supplierOffset + invite * 5) % suppliersPerCategory) +
        1;
      supplierIds.push(supplierId);
      insertInvite.run(id, supplierId, date(issued + 1));
    }

    for (let quote = 0; quote < quoteCount; quote++) {
      const line = quote % lineCount;
      const supplier = demo?.splitQuotes
        ? quote
        : Math.floor(quote / lineCount);
      const submitted = Math.min(due - 1, 0) - random(4);
      insertQuote.run(
        id,
        itemAt(partIds, line),
        itemAt(supplierIds, supplier),
        Math.round((itemAt(targetPrices, line) * (85 + random(31))) / 100),
        5 + random(76),
        date(submitted),
        status === "Awarded" && supplier === 0 ? date(due + 1) : null,
      );
    }
  }
}

function rfqStatus(
  due: number,
  quotes: number,
  lines: number,
  variant: number,
) {
  if (due < 0) return quotes >= lines && variant < 2 ? "Awarded" : "Closed";
  if (quotes === 0 && variant < 2) return variant === 0 ? "Draft" : "Cancelled";
  return "Open";
}
