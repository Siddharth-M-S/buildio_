import { db } from "./database.ts";
import { todayUtc } from "./sourcing-format.ts";

export type Rfq = {
  id: number;
  number: string;
  title: string;
  plant: string;
  buyer: string;
  status: string;
  dueOn: string;
  supplierResponses: number;
  invitedSuppliers: number;
};

const pageSize = 50;

export const attentionOptions = [
  { value: "overdue", label: "Overdue" },
  { value: "due-soon", label: "Due within 7 days" },
  { value: "no-response", label: "No supplier response" },
  { value: "priority", label: "Needs attention" },
] as const;

type Attention = (typeof attentionOptions)[number]["value"];
const supplierResponses =
  "(SELECT COUNT(DISTINCT supplier_id) FROM quotes WHERE rfq_id = rfqs.id)";
const dueSoon =
  "rfqs.due_on BETWEEN calendar.today AND date(calendar.today, '+7 days')";
const overdue = "rfqs.due_on < calendar.today";
const noResponse = `${supplierResponses} = 0`;

export function getRfqStatusCounts() {
  return db
    .prepare(
      "SELECT status, COUNT(*) AS count FROM rfqs GROUP BY status ORDER BY status",
    )
    .all() as { status: string; count: number }[];
}

export function getRfqAttentionCounts(asOf: string) {
  return db
    .prepare(
      `
    SELECT COUNT(CASE WHEN ${overdue} THEN 1 END) AS overdue,
           COUNT(CASE WHEN ${dueSoon} THEN 1 END) AS dueSoon,
           COUNT(CASE WHEN ${noResponse} THEN 1 END) AS noResponse
    FROM rfqs
    CROSS JOIN (SELECT ? AS today) AS calendar
    WHERE rfqs.status = 'Open'
  `,
    )
    .get(asOf) as { overdue: number; dueSoon: number; noResponse: number };
}

export function getRfqPlants() {
  return db
    .prepare("SELECT city AS name FROM plants ORDER BY city")
    .all()
    .map(({ name }) => String(name));
}

export function getRfqCategories() {
  return db
    .prepare("SELECT DISTINCT category FROM parts ORDER BY category")
    .all()
    .map(({ category }) => String(category));
}

export function getRfqs({
  plant,
  plants,
  dueFrom,
  dueTo,
  maxSupplierResponses,
  status,
  category,
  attention,
  q = "",
  page = 1,
  asOf = todayUtc(),
}: {
  plant?: string;
  plants?: string[];
  dueFrom?: string;
  dueTo?: string;
  maxSupplierResponses?: number;
  status?: string;
  category?: string;
  attention?: Attention;
  q?: string;
  page?: number;
  asOf?: string;
} = {}) {
  const attentionConditions = {
    overdue,
    "due-soon": dueSoon,
    "no-response": noResponse,
    priority: `(${overdue} OR ${dueSoon} OR ${noResponse})`,
  };
  const source = `
    FROM rfqs
    JOIN plants ON plants.id = rfqs.plant_id
    CROSS JOIN (SELECT ? AS today) AS calendar
    WHERE plants.city = COALESCE(?, plants.city)
      AND (? IS NULL OR plants.city IN (SELECT value FROM json_each(?)))
      AND rfqs.due_on >= COALESCE(?, rfqs.due_on)
      AND rfqs.due_on <= COALESCE(?, rfqs.due_on)
      ${maxSupplierResponses !== undefined ? `AND ${supplierResponses} <= $maxResponses` : ""}
      AND rfqs.status = COALESCE(?, rfqs.status)
      AND (? IS NULL OR EXISTS (
        SELECT 1 FROM rfq_lines
        JOIN parts ON parts.id = rfq_lines.part_id
        WHERE rfq_lines.rfq_id = rfqs.id AND parts.category = ?
      ))
      AND (instr(lower(rfqs.title), lower($q)) > 0 OR instr(lower(rfqs.rfq_number), lower($q)) > 0)
      ${attention ? `AND rfqs.status = 'Open' AND ${attentionConditions[attention]}` : ""}
  `;
  const selectedPlants = plants?.length ? JSON.stringify(plants) : null;
  const bindings = [
    asOf,
    plant || null,
    selectedPlants,
    selectedPlants,
    dueFrom ?? null,
    dueTo ?? null,
    status || null,
    category || null,
    category || null,
  ];
  const term = {
    q: q.trim(),
    ...(maxSupplierResponses !== undefined && {
      maxResponses: maxSupplierResponses,
    }),
  };
  const total = Number(
    db.prepare(`SELECT COUNT(*) AS count ${source}`).get(term, ...bindings)
      ?.count,
  );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Number.isSafeInteger(page)
    ? Math.min(pageCount, Math.max(1, page))
    : 1;
  const records = db
    .prepare(
      `
      SELECT rfqs.id, rfqs.rfq_number AS number, rfqs.title, plants.city AS plant,
        rfqs.buyer, rfqs.status, rfqs.due_on AS dueOn,
        ${supplierResponses} AS supplierResponses,
        (SELECT COUNT(*) FROM rfq_suppliers WHERE rfq_id = rfqs.id) AS invitedSuppliers
      ${source}
      ORDER BY ${attention ? "rfqs.due_on, " : ""}rfqs.id
      LIMIT ? OFFSET ?
    `,
    )
    .all(term, ...bindings, pageSize, (currentPage - 1) * pageSize) as Rfq[];

  return { records, total, page: currentPage, pageSize, pageCount };
}
