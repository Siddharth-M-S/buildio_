import assert from "node:assert/strict";
import { test } from "node:test";

import {
  calculateSupplierQuote,
  isSupplierQuoteTemplate,
} from "./supplier-quote";

const lineItems = [
  {
    description: "Fasteners",
    quantity: "3",
    unitPrice: "0.10",
    currency: "USD",
    sourcePage: 2,
  },
  {
    description: "Cable",
    quantity: "1.25",
    unitPrice: "0.40",
    currency: "USD",
  },
];

test("totals the reviewed JSON exactly and preserves available page references", () => {
  assert.deepEqual(calculateSupplierQuote(JSON.stringify({ lineItems })), {
    currency: "USD",
    total: "0.80",
    lineItems,
  });
  assert.deepEqual(
    calculateSupplierQuote(
      JSON.stringify({
        lineItems: [
          {
            ...lineItems[0],
            quantity: "999999999999",
            unitPrice: "999999999999.99",
          },
        ],
      }),
    ).total,
    "999999999998990000000000.01",
  );
});

test("fails the entire subtotal for incomplete, mixed, or inexact line items", () => {
  for (const invalidLine of [
    { unitPrice: undefined },
    { unitPrice: 0.1 },
    { currency: "EUR" },
    { quantity: "0" },
    { quantity: "0.001" },
    { sourcePage: 0 },
  ]) {
    const result = calculateSupplierQuote(
      JSON.stringify({
        lineItems: [lineItems[0], { ...lineItems[1], ...invalidLine }],
      }),
    );
    assert.match(result.error ?? "", /Line 2/);
    assert.equal(result.total, undefined);
  }
  assert.ok(calculateSupplierQuote('{"lineItems":[]}').error);
  assert.ok(calculateSupplierQuote("Pending review").error);
});

test("opts in through the saved extraction template schema", () => {
  assert.equal(
    isSupplierQuoteTemplate({
      outputSchema: { properties: { lineItems: {} } },
    }),
    true,
  );
  assert.equal(isSupplierQuoteTemplate({ name: "Supplier quote" }), false);
});
