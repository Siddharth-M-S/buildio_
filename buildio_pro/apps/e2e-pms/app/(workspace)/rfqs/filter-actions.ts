"use server";

import { redirect } from "next/navigation";

import { applyRfqFilters } from "@/lib/rfq-filter-views";
import { parseRfqFilters, type RfqFilterFormState } from "@/lib/rfq-filters";
import { requireSession } from "@/lib/session";

export async function applyRfqFilterForm(
  _previous: RfqFilterFormState,
  form: FormData,
): Promise<RfqFilterFormState> {
  await requireSession();
  const input = {
    q: form.get("q"),
    status: form.get("status"),
    category: form.get("category"),
    attention: form.get("attention"),
    dueFrom: form.get("dueFrom"),
    dueTo: form.get("dueTo"),
    maxSupplierResponses: form.get("maxSupplierResponses"),
  };
  const plants = form.getAll("plant");
  const parsed = parseRfqFilters({ ...input, plants });
  const submitted = {
    fields: Object.fromEntries(
      Object.entries(input).map(([key, value]) => [
        key,
        typeof value === "string" ? value.slice(0, 201) : "",
      ]),
    ),
    plants: plants
      .filter((plant): plant is string => typeof plant === "string")
      .slice(0, 50)
      .map((plant) => plant.slice(0, 100)),
  };
  if (!parsed.values) return { ...submitted, fieldErrors: parsed.fields };

  let destination;
  try {
    destination = await applyRfqFilters(parsed.values);
  } catch (error) {
    console.error("Could not save RFQ filters.", error);
    return { ...submitted, error: "Could not save the RFQ view. Try again." };
  }
  redirect(destination);
}
