"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Trash2 } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryState } from "nuqs";
import * as React from "react";

import { useInfiniteDocuments } from "@/api/documents/query";
import { useIngestDocuments } from "@/api/ingest/query";
import { CortexSwitch } from "@/components/cortex-switch";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { DocumentDetailsPanel } from "@/components/documents/document-details-panel";
import { DocumentExtractionRouteDialog } from "@/components/documents/document-extraction-route-dialog";
import { DocumentLoadingRows } from "@/components/documents/document-loading-rows";
import { DocumentsBulkBar } from "@/components/documents/documents-bulk-bar";
import { documentsColumns } from "@/components/documents/documents-data-table-columns";
import { DocumentsTableFooter } from "@/components/documents/documents-table-footer";
import { DocumentsTableRow } from "@/components/documents/documents-table-row";
import { ExtractDocumentsDialog } from "@/components/documents/extract-dialog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const DEFAULT_SORT = "createdAt";
const DEFAULT_SORT_DIR = "desc";

export function DocumentsDataTable() {
  const [search] = useQueryState("search", parseAsString.withDefault(""));
  const [sort, setSort] = useQueryState(
    "sort",
    parseAsString.withDefault(DEFAULT_SORT),
  );
  const [sortDir, setSortDir] = useQueryState(
    "sortDir",
    parseAsString.withDefault(DEFAULT_SORT_DIR),
  );
  const [showDeleted, setShowDeleted] = useQueryState(
    "deleted",
    parseAsBoolean.withDefault(false),
  );
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [activeDocumentId, setActiveDocumentId] = React.useState<string | null>(null);
  const detailsPanelRef = React.useRef<HTMLDivElement | null>(null);
  const [extractOpen, setExtractOpen] = React.useState(false);
  const ingestDocuments = useIngestDocuments();

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isFetching,
  } = useInfiniteDocuments({
    pageSize: PAGE_SIZE,
    sort: sort as DocumentSort,
    sortDir: sortDir as "asc" | "desc",
    search: search || undefined,
    status: showDeleted ? "deleted" : undefined,
  });

  const flatData = React.useMemo(
    () => data?.pages.flatMap((p) => p.documents) ?? [],
    [data],
  );
  const total = data?.pages[0]?.total ?? 0;
  const activeDocument = flatData.find((doc) => doc.id === activeDocumentId) ?? flatData[0] ?? null;
  const selectDocument = (id: string) => {
    setActiveDocumentId(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        detailsPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };

  React.useEffect(() => {
    if (!flatData.some((doc) => doc.id === activeDocumentId)) {
      setActiveDocumentId(flatData[0]?.id ?? null);
    }
  }, [activeDocumentId, flatData]);

  // Selection is keyed by row id; intersect with loaded rows so stale keys
  // (e.g. after filtering or switching to the deleted view) don't count.
  const selectedDocIds = React.useMemo(
    () => flatData.filter((doc) => rowSelection[doc.id]).map((doc) => doc.id),
    [flatData, rowSelection],
  );
  const clearSelection = React.useCallback(() => setRowSelection({}), []);

  // TanStack sorting state synced to URL
  const sorting = React.useMemo<SortingState>(
    () => (sort ? [{ id: sort, desc: sortDir === "desc" }] : []),
    [sort, sortDir],
  );

  const onSortingChange = React.useCallback(
    (updater: SortingState | ((old: SortingState) => SortingState)) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      const first = next?.[0];
      if (first) {
        setSort(first.id);
        setSortDir(first.desc ? "desc" : "asc");
      } else {
        setSort(DEFAULT_SORT);
        setSortDir(DEFAULT_SORT_DIR);
      }
    },
    [sorting, setSort, setSortDir],
  );

  const table = useReactTable({
    data: flatData,
    columns: documentsColumns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    enableRowSelection: true,
    state: { sorting, rowSelection },
    onRowSelectionChange: setRowSelection,
    onSortingChange,
    getRowId: (row) => row.id,
  });

  // Infinite scroll sentinel
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    if (!hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          void fetchNextPage();
        }
      },
      { rootMargin: "400px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, flatData.length]);

  const visibleColumns = table.getVisibleLeafColumns().length;

  return (
    <div className={cn("flex w-full flex-col gap-2.5 overflow-hidden")}>
      {selectedDocIds.length > 0 && (
        <DocumentsBulkBar
          selectedCount={selectedDocIds.length}
          onClear={clearSelection}
          onExtract={() => setExtractOpen(true)}
          onIngest={() => {
            ingestDocuments.mutate({ documentIds: selectedDocIds });
            clearSelection();
          }}
          ingestPending={ingestDocuments.isPending}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <DataTableSearch placeholder="Search documents…" />
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <Trash2 className="size-4" />
          Deleted only
          <CortexSwitch
            checked={showDeleted}
            onCheckedChange={(checked) => {
              void setShowDeleted(checked || null);
            }}
          />
        </label>
      </div>

      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={visibleColumns} className="h-24 p-0">
                  <DocumentLoadingRows rows={PAGE_SIZE} />
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <DocumentsTableRow
                  key={row.id}
                  row={row}
                  active={row.original.id === activeDocument?.id}
                  onSelect={selectDocument}
                />
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={visibleColumns}
                  className="h-24 text-center text-muted-foreground"
                >
                  {showDeleted
                    ? "No deleted documents."
                    : "No documents found."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div ref={detailsPanelRef}>
        <DocumentDetailsPanel document={activeDocument} />
      </div>
      </div>

      <DocumentsTableFooter
        total={total}
        loadedCount={flatData.length}
        isLoading={isLoading}
        isFetching={isFetching}
        isFetchingNextPage={isFetchingNextPage}
        hasNextPage={hasNextPage}
        sentinelRef={sentinelRef}
        onLoadMore={() => void fetchNextPage()}
      />

      <ExtractDocumentsDialog
        open={extractOpen}
        onOpenChange={setExtractOpen}
        documentIds={selectedDocIds}
        onQueued={clearSelection}
      />
      <DocumentExtractionRouteDialog />
    </div>
  );
}

type DocumentSort =
  "filename" | "filepath" | "fileHash" | "ingested" | "createdAt" | "updatedAt";
