import { db } from "./database.ts";
import { todayUtc } from "./sourcing-format.ts";

const pageSize = 50;
const renewalCondition =
  "contracts.status = 'Signed' AND contracts.ends_on BETWEEN $asOf AND date($asOf, '+30 days')";

export function getSupplierRiskCounts() {
  return db
    .prepare(
      "SELECT risk_rating AS risk, COUNT(*) AS count FROM suppliers GROUP BY risk_rating ORDER BY risk",
    )
    .all() as { risk: string; count: number }[];
}

export function getSuppliers({
  q = "",
  risk = "",
  page = 1,
  asOf = todayUtc(),
}: { q?: string; risk?: string; page?: number; asOf?: string } = {}) {
  const source = `
    FROM suppliers
    JOIN supplier_groups ON supplier_groups.id = suppliers.group_id
    WHERE (instr(lower(suppliers.name), $term) > 0 OR instr(lower(suppliers.code), $term) > 0)
      AND ($risk = '' OR suppliers.risk_rating = $risk)
  `;
  const bindings = { term: q.trim().toLowerCase(), risk };
  const total = Number(
    db.prepare(`SELECT COUNT(*) AS count ${source}`).get(bindings)?.count,
  );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Number.isSafeInteger(page)
    ? Math.min(pageCount, Math.max(1, page))
    : 1;
  const records = db
    .prepare(
      `WITH matching AS (
        SELECT suppliers.id, suppliers.code, suppliers.name, supplier_groups.name AS groupName,
          suppliers.region, suppliers.approval_status AS approval, suppliers.risk_rating AS risk
        ${source}
        ORDER BY suppliers.name, suppliers.code LIMIT ? OFFSET ?
       )
       SELECT matching.*, cert.certification, cert.valid_through AS validThrough
       FROM matching
       LEFT JOIN supplier_certifications cert ON cert.supplier_id = matching.id
         AND cert.certification = (
           SELECT c.certification FROM supplier_certifications c WHERE c.supplier_id = matching.id
           ORDER BY CASE WHEN c.valid_through >= $asOf THEN 0 ELSE 1 END,
             CASE WHEN c.valid_through >= $asOf THEN c.valid_through END ASC,
             c.valid_through DESC, c.certification LIMIT 1
         )
       ORDER BY matching.name, matching.code`,
    )
    .all({ ...bindings, asOf }, pageSize, (currentPage - 1) * pageSize) as {
    id: number;
    code: string;
    name: string;
    groupName: string;
    region: string;
    approval: string;
    risk: string;
    certification: string | null;
    validThrough: string | null;
  }[];
  return { records, total, page: currentPage, pageSize, pageCount };
}

export function getContracts({
  q = "",
  expiry = "",
  page = 1,
  asOf = todayUtc(),
}: { q?: string; expiry?: "" | "soon"; page?: number; asOf?: string } = {}) {
  const source = `
    FROM contracts
    JOIN suppliers ON suppliers.id = contracts.supplier_id
    WHERE (instr(lower(contracts.contract_number), $term) > 0
      OR instr(lower(suppliers.name), $term) > 0 OR instr(lower(suppliers.code), $term) > 0)
      AND ($expiry = '' OR (${renewalCondition}))
  `;
  const bindings = { term: q.trim().toLowerCase(), expiry, asOf };
  const total = Number(
    db.prepare(`SELECT COUNT(*) AS count ${source}`).get(bindings)?.count,
  );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Number.isSafeInteger(page)
    ? Math.min(pageCount, Math.max(1, page))
    : 1;
  const records = db
    .prepare(
      `SELECT contracts.id, contracts.contract_number AS number, suppliers.name AS supplier,
        suppliers.code AS supplierCode, contracts.status, contracts.starts_on AS startsOn,
        contracts.ends_on AS endsOn, contracts.currency, (${renewalCondition}) AS renewsSoon,
        (SELECT COUNT(*) FROM contract_lines l WHERE l.contract_id = contracts.id) AS lineCount,
        (SELECT COALESCE(SUM(l.unit_price_minor * l.annual_quantity), 0)
          FROM contract_lines l WHERE l.contract_id = contracts.id) AS annualAmountMinor
       ${source}
       ORDER BY renewsSoon DESC,
         CASE WHEN contracts.ends_on >= $asOf THEN 0 ELSE 1 END,
         CASE WHEN contracts.ends_on >= $asOf THEN contracts.ends_on END,
         contracts.ends_on DESC, contracts.contract_number
       LIMIT ? OFFSET ?`,
    )
    .all(bindings, pageSize, (currentPage - 1) * pageSize) as {
    id: number;
    number: string;
    supplier: string;
    supplierCode: string;
    status: string;
    startsOn: string;
    endsOn: string;
    currency: string;
    lineCount: number;
    annualAmountMinor: number;
    renewsSoon: 0 | 1;
  }[];
  return { records, total, page: currentPage, pageSize, pageCount };
}

export function getContractRenewalCount(asOf: string) {
  const result = db
    .prepare(
      `SELECT COUNT(*) AS count FROM contracts WHERE ${renewalCondition}`,
    )
    .get({ asOf });
  return Number(result?.count ?? 0);
}
