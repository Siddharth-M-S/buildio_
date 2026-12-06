"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  generateToolDraft,
  getConnectorTools,
  getConnectorToolSchema,
  previewToolDraft,
  saveToolDraft,
} from "./api";
import type { DraftTest, ToolDraftInput } from "./types";

export function useConnectorTools(id: string, page: number) {
  return useQuery({
    queryKey: ["connector-tools", id, "list", page],
    queryFn: ({ signal }) => getConnectorTools(id, page, signal),
  });
}

export function useConnectorToolSchema(id: string) {
  return useQuery({
    queryKey: ["connector-tools", id, "schema"],
    queryFn: ({ signal }) => getConnectorToolSchema(id, signal),
    staleTime: 0,
  });
}

export function useConnectorToolEditor(id: string) {
  const client = useQueryClient();
  const draft = useMutation({
    mutationFn: (input: ToolDraftInput) => generateToolDraft(id, input),
  });
  const preview = useMutation({
    mutationFn: (input: DraftTest) => previewToolDraft(id, input),
  });
  const save = useMutation({
    mutationFn: (input: DraftTest & { toolId?: string }) =>
      saveToolDraft(id, input),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["connector-tools", id, "list"] }),
  });
  return { draft, preview, save };
}
