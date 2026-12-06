import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";

import type { ToolDefinition } from "@/lib/connectors/query/contract";
import type { ConnectorToolResult } from "@/lib/connectors/query/postgres-query";

export function ToolPreview({
  result,
  definition,
}: {
  result: ConnectorToolResult;
  definition: ToolDefinition;
}) {
  return (
    <div className="max-w-full space-y-4 overflow-x-auto">
      {result.truncated && (
        <p className="text-sm text-muted-foreground" role="status">
          The result was truncated to fit the preview limit.
        </p>
      )}
      {result.sections.map((section) => {
        const fields =
          definition.sections
            .find(({ name }) => name === section.name)
            ?.fields.map(({ name }) => name) ?? [];

        return (
          <section key={section.name} className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="font-medium">{section.name}</h3>
              <span className="text-sm text-muted-foreground">
                {section.rowCount} {section.rowCount === 1 ? "row" : "rows"}
                {section.truncated && " · truncated"}
              </span>
            </div>
            {section.rows.length === 0 ? (
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>Fields: {fields.join(", ")}</p>
                <p>
                  {section.truncated
                    ? "No rows fit within the preview limit."
                    : "No rows returned."}
                </p>
              </div>
            ) : (
              <div className="max-w-full overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {fields.map((field) => (
                        <TableHead key={field} className="whitespace-nowrap">
                          {field}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {section.rows.map((row, index) => (
                      <TableRow key={index}>
                        {fields.map((field) => (
                          <TableCell key={field} className="max-w-80 align-top">
                            <span className="block whitespace-pre-wrap break-words">
                              {formatValue(row[field])}
                            </span>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  return typeof value === "string" ? value : String(value);
}
