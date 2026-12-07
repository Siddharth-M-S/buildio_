import { z } from "zod";

const currencies = ["USD", "EUR", "GBP", "INR"] as const;
const quoteSchema = z.object({
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(500),
        currency: z.enum(currencies),
        quantity: z.string().regex(/^[0-9]{1,12}(\.[0-9]{1,3})?$/),
        unitPrice: z.string().regex(/^[0-9]{1,12}(\.[0-9]{1,2})?$/),
        sourcePage: z.number().int().positive().optional().nullable(),
      }),
    )
    .min(1)
    .max(500),
});

function property(value: unknown, key: string): unknown {
  if (value === null || typeof value !== "object" || !Object.hasOwn(value, key))
    return undefined;
  return (value as Record<string, unknown>)[key];
}

export function isSupplierQuoteTemplate(snapshot: unknown) {
  const schema = property(snapshot, "outputSchema");
  return property(property(schema, "properties"), "lineItems") !== undefined;
}

function scaledInteger(decimal: string, scale: number) {
  const [whole, fraction = ""] = decimal.split(".");
  return BigInt(whole + fraction.padEnd(scale, "0"));
}

export function calculateSupplierQuote(content: string) {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    return {
      error: "Save the line items as a JSON object before calculating.",
    };
  }

  const parsed = quoteSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const [, index, field] = issue.path;
    return {
      error:
        typeof index === "number"
          ? `Line ${index + 1} has an invalid or missing ${String(field ?? "line item")}.`
          : "Supply 1 to 500 line items.",
    };
  }

  const { lineItems } = parsed.data;
  const { currency } = lineItems[0];
  let totalMinor = 0n;
  for (const [index, item] of lineItems.entries()) {
    const line = index + 1;
    if (item.currency !== currency)
      return { error: `Line ${line} must use ${currency}.` };

    const quantity = scaledInteger(item.quantity, 3);
    if (quantity === 0n)
      return { error: `Line ${line} must have a positive quantity.` };

    const product = quantity * scaledInteger(item.unitPrice, 2);
    if (product % 1000n !== 0n)
      return {
        error: `Line ${line} has a fractional minor unit. Check the quantity and unit price.`,
      };
    totalMinor += product / 1000n;
  }

  const total = `${totalMinor / 100n}.${String(totalMinor % 100n).padStart(2, "0")}`;
  return { currency, total, lineItems };
}
