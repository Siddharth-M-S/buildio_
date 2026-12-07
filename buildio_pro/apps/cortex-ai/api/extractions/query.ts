"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import {
  createExtractions,
  deleteExtraction,
  getExtraction,
  getExtractedDocuments,
  getExtractionVersions,
  getExtractions,
  restoreExtraction,
  runExtraction,
  updateExtraction,
} from "./api";
import type {
  CreateExtractionsInput,
  ExtractionStatus,
  UpdateExtractionInput,
} from "./types";

export const extractionKeys = {
  all: ["extractions"] as const,
  list: (documentIds: string[] = []) =>
    ["extractions", "list", documentIds] as const,
  detail: (id: string) => ["extractions", "detail", id] as const,
  versions: (id: string) => ["extractions", "versions", id] as const,
  documents: (page: number) => ["extractions", "documents", page] as const,
};

export const EXTRACTION_POLL_INTERVAL_MS = 3000;

function hasActiveJob(rows: { status: ExtractionStatus }[] | undefined) {
  return (
    rows?.some(
      (row) => row.status === "pending" || row.status === "processing",
    ) ?? false
  );
}

/**
 * Extraction statuses for the workspace (optionally scoped to documents).
 * Polls every 3s while any extraction is pending or processing.
 */
export function useExtractionStatuses(documentIds: string[] = []) {
  return useQuery({
    queryKey: extractionKeys.list(documentIds),
    queryFn: () => getExtractions(documentIds),
    refetchInterval: (query) =>
      hasActiveJob(query.state.data?.extractions)
        ? EXTRACTION_POLL_INTERVAL_MS
        : false,
  });
}

/** Paginated list of extractions with document/template info. */
export function useExtractedDocuments(page: number, pageSize = 10) {
  return useQuery({
    queryKey: extractionKeys.documents(page),
    queryFn: () => getExtractedDocuments(page, pageSize),
    refetchInterval: (query) =>
      hasActiveJob(query.state.data?.extractions)
        ? EXTRACTION_POLL_INTERVAL_MS
        : false,
  });
}

/** Queue extractions for the selected documents and refresh document state */
export function useCreateExtractions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateExtractionsInput) => createExtractions(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: extractionKeys.all });
    },
  });
}

/** Queue another run and let the extraction queries track its status. */
export function useRunExtraction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => runExtraction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extractionKeys.all });
    },
  });
}

/**
 * Full extraction detail for the review dialog. Polls while the job is
 * pending/processing so a re-run updates the dialog in place.
 */
export function useExtraction(id: string | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: extractionKeys.detail(id ?? ""),
    queryFn: () => getExtraction(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.extraction.status;
      return status === "pending" || status === "processing"
        ? EXTRACTION_POLL_INTERVAL_MS
        : false;
    },
  });
  const extraction = query.data?.extraction;
  const completedAt =
    extraction?.status === "completed" ? extraction.updatedAt : null;
  useEffect(() => {
    if (id && completedAt)
      void queryClient.invalidateQueries({
        queryKey: extractionKeys.versions(id),
      });
  }, [id, completedAt, queryClient]);
  return query;
}

/** Immutable version history for an extraction (newest first). */
export function useExtractionVersions(id: string | null) {
  return useQuery({
    queryKey: extractionKeys.versions(id ?? ""),
    queryFn: () => getExtractionVersions(id!),
    enabled: !!id,
  });
}

/** Save an edited output and/or toggle approval; refreshes detail + versions */
export function useUpdateExtraction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateExtractionInput }) =>
      updateExtraction(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extractionKeys.all });
    },
  });
}

/** Soft-delete an extraction (versions stay intact); badges drop the row */
export function useDeleteExtraction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteExtraction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extractionKeys.all });
    },
  });
}

/** Restore a soft-deleted extraction */
export function useRestoreExtraction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => restoreExtraction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extractionKeys.all });
    },
  });
}
