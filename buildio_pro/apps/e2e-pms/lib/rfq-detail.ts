import { db } from "./database.ts";

type RfqDetail = {
  id: number;
  number: string;
  title: string;
  plant: string;
  buyer: string;
  status: string;
  issuedOn: string;
  dueOn: string;
  currency: string;
  invitedSuppliers: number;
  supplierResponses: number;
};

type PartLine = {
  code: string;
  name: string;
  category: string;
  quantity: number;
  targetPriceMinor: number;
};

type SupplierQuote = {
  supplierCode: string;
  supplier: string;
  part: string;
  unitPriceMinor: number;
  targetPriceMinor: number;
  leadTimeDays: number;
  submittedOn: string;
  awardedOn: string | null;
};

type RelatedContract = {
  number: string;
  supplier: string;
  status: string;
  endsOn: string;
  matchingParts: number;
};

export function getRfqDetail(number: string) {
  const rfq = db
    .prepare(
      `
    SELECT rfqs.id, rfq_number AS number, title, plants.city AS plant, buyer, status,
      issued_on AS issuedOn, due_on AS dueOn, currency,
      (SELECT COUNT(*) FROM rfq_suppliers WHERE rfq_id = rfqs.id) AS invitedSuppliers,
      (SELECT COUNT(DISTINCT supplier_id) FROM quotes WHERE rfq_id = rfqs.id) AS supplierResponses
    FROM rfqs
    JOIN plants ON plants.id = rfqs.plant_id
    WHERE rfq_number = ?
  `,
    )
    .get(number) as RfqDetail | undefined;
  if (!rfq) return undefined;

  const lines = db
    .prepare(
      `
    SELECT part_number AS code, parts.name, category, requested_quantity AS quantity,
      target_unit_price_minor AS targetPriceMinor
    FROM rfq_lines
    JOIN parts ON parts.id = rfq_lines.part_id
    WHERE rfq_id = ?
    ORDER BY part_number
  `,
    )
    .all(rfq.id) as PartLine[];

  const quotes = db
    .prepare(
      `
    SELECT suppliers.code AS supplierCode, suppliers.name AS supplier, parts.part_number AS part,
      quotes.unit_price_minor AS unitPriceMinor, rfq_lines.target_unit_price_minor AS targetPriceMinor,
      lead_time_days AS leadTimeDays, submitted_on AS submittedOn, awarded_on AS awardedOn
    FROM quotes
    JOIN suppliers ON suppliers.id = quotes.supplier_id
    JOIN parts ON parts.id = quotes.part_id
    JOIN rfq_lines ON rfq_lines.rfq_id = quotes.rfq_id AND rfq_lines.part_id = quotes.part_id
    WHERE quotes.rfq_id = ?
    ORDER BY part, unitPriceMinor, supplierCode
  `,
    )
    .all(rfq.id) as SupplierQuote[];

  const contracts = db
    .prepare(
      `
    SELECT contracts.contract_number AS number, suppliers.name AS supplier,
      contracts.status, contracts.ends_on AS endsOn, COUNT(*) AS matchingParts
    FROM rfqs
    JOIN rfq_suppliers ON rfq_suppliers.rfq_id = rfqs.id
    JOIN suppliers ON suppliers.id = rfq_suppliers.supplier_id
    JOIN contracts ON contracts.supplier_id = suppliers.id
    JOIN contract_lines ON contract_lines.contract_id = contracts.id
      AND contract_lines.plant_id = rfqs.plant_id
    JOIN rfq_lines ON rfq_lines.rfq_id = rfqs.id AND rfq_lines.part_id = contract_lines.part_id
    WHERE rfqs.id = ?
    GROUP BY contracts.id
    ORDER BY contracts.ends_on DESC, contracts.id
  `,
    )
    .all(rfq.id) as RelatedContract[];

  return { rfq, lines, quotes, contracts };
}
