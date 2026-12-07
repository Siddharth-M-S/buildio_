import { Button } from "@workspace/ui/components/button";
import { useState } from "react";

import { calculateSupplierQuote } from "@/lib/extraction/supplier-quote";

export function SupplierQuoteTotal({
  content,
  unavailable,
}: {
  content: string;
  unavailable?: string;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const result =
    confirmed && !unavailable ? calculateSupplierQuote(content) : null;

  return (
    <section className="grid gap-2 rounded-md border p-3">
      <h3 className="text-sm font-medium">Supplier quote subtotal</h3>
      {unavailable ? (
        <p className="text-sm text-muted-foreground">{unavailable}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Check quantities, unit prices, currency, and page references against
            the quote before confirming. The subtotal sums quantities × unit
            prices.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="w-fit"
            onClick={() => setConfirmed(true)}
            disabled={confirmed}
          >
            Confirm reviewed line items
          </Button>
        </>
      )}
      {result && (
        <div role="status" className="space-y-2 text-sm">
          {result.error ? (
            <p className="text-destructive">{result.error}</p>
          ) : (
            <>
              <p className="font-semibold">
                {result.currency} {result.total}
              </p>
              <ol className="list-decimal space-y-1 pl-5">
                {result.lineItems?.map((item, index) => (
                  <li key={index} className="break-words">
                    {item.description} · {item.quantity} × {result.currency}{" "}
                    {item.unitPrice} ·{" "}
                    {item.sourcePage == null
                      ? "Page reference unavailable"
                      : `Source page ${item.sourcePage}`}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
    </section>
  );
}
