import type { ToolDefinition, ToolSection } from "./contract";

export function recommendationTool(tableIds: Map<string, string>) {
  const section = (
    name: string,
    table: string,
    columns: string[],
    limit: number,
  ): ToolSection => ({
    name,
    tableId: tableIds.get(table)!,
    fields: columns.map((column) => ({ name: column, column })),
    filters: [],
    sort: [],
    limit,
  });
  const from = (section: string, column: string) => ({
    section,
    on: [{ column, parentColumn: "id" }],
  });
  const definition: ToolDefinition = {
    name: "Recommendations and orders",
    description:
      "Compare recommendations with the ten latest orders for a customer.",
    inputs: [{ name: "email", type: "email" }],
    sections: [
      {
        ...section("customer", "customers", [], 1),
        filters: [
          {
            column: "email",
            operator: "eq",
            value: { kind: "input", name: "email" },
          },
        ],
      },
      {
        ...section(
          "recommendations",
          "recommendations",
          ["id", "product_id", "shown_at"],
          10,
        ),
        from: from("customer", "customer_id"),
      },
      {
        ...section(
          "clicks",
          "recommendation_click_events",
          ["recommendation_id", "clicked_at"],
          20,
        ),
        from: from("recommendations", "recommendation_id"),
      },
      {
        ...section(
          "recent_orders",
          "orders",
          ["id", "status", "placed_at"],
          10,
        ),
        from: from("customer", "customer_id"),
        sort: [{ column: "placed_at", direction: "desc" }],
      },
      {
        ...section(
          "line_items",
          "order_items",
          ["order_id", "product_id"],
          100,
        ),
        from: from("recent_orders", "order_id"),
      },
    ],
  };
  return { definition, section };
}
