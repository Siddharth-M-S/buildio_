"use client";

import { flexRender, type Row } from "@tanstack/react-table";
import { TableCell, TableRow } from "@workspace/ui/components/table";

import type { Document } from "@/api/documents/types";

export function DocumentsTableRow({
  row,
  active,
  onSelect,
}: {
  row: Row<Document>;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const select = () => onSelect(row.original.id);
  return (
    <TableRow
      data-state={(row.getIsSelected() || active) && "selected"}
      aria-selected={active}
      tabIndex={0}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("button,a,input,[role=checkbox],[role=menuitem]")) return;
        select();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        select();
      }}
      className="cursor-pointer"
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  );
}
