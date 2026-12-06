import { isAxiosError } from "axios";

import apiClient from "@/api/client";
import { endpoints } from "@/api/endpoints";

import type {
  DraftPreviewResponse,
  DraftTest,
  GeneratedToolDraft,
  SaveToolResponse,
  ToolList,
  ToolSchema,
  ToolDraftInput,
} from "./types";

export async function getConnectorTools(
  id: string,
  page: number,
  signal: AbortSignal,
) {
  const { data } = await apiClient.get<ToolList>(
    endpoints.connectorTools.list(id),
    { params: { page }, signal },
  );
  return data;
}

export async function getConnectorToolSchema(id: string, signal: AbortSignal) {
  const { data } = await apiClient.get<ToolSchema>(
    endpoints.connectorTools.schema(id),
    { signal },
  );
  return data;
}

export async function generateToolDraft(id: string, input: ToolDraftInput) {
  const { data } = await apiClient.post<GeneratedToolDraft>(
    endpoints.connectorTools.list(id),
    { action: "draft", ...input },
  );
  return data;
}

export async function previewToolDraft(id: string, input: DraftTest) {
  const { data } = await apiClient.post<DraftPreviewResponse>(
    endpoints.connectorTools.list(id),
    { action: "preview", ...input },
  );
  return data.result;
}

export async function saveToolDraft(
  id: string,
  input: DraftTest & { toolId?: string },
) {
  const { data } = await apiClient.post<SaveToolResponse>(
    endpoints.connectorTools.list(id),
    { action: "save", ...input },
  );
  return data;
}

export function toolRequestError(error: unknown, fallback: string) {
  return isAxiosError<{ error?: string }>(error)
    ? error.response?.data.error || fallback
    : fallback;
}
