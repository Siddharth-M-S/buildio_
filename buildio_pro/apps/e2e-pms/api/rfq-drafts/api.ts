import axios from "axios";

import { endpoints } from "@/api/endpoints";
import { e2ePmsClient } from "@/lib/axios";
import type {
  ApprovalResult,
  ApprovalTarget,
  DraftMutation,
  RfqDraft,
} from "@/lib/rfq-draft";

export function draftRequestError(error: unknown) {
  if (
    axios.isAxiosError<{ error?: string }>(error) &&
    error.response?.data?.error
  )
    return error.response.data.error;
  return "Could not reach the draft service. Try again.";
}

export function draftConflict(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 409;
}

export async function updateRfqDraft(change: DraftMutation) {
  const { data } = await e2ePmsClient.post<{ draft: RfqDraft; reply?: string }>(
    endpoints.rfqDrafts,
    change,
  );
  return data;
}

export async function approveRfqDrafts(targets: ApprovalTarget[]) {
  const { data } = await e2ePmsClient.post<{ results: ApprovalResult[] }>(
    endpoints.rfqDrafts,
    { kind: "approve", targets },
  );
  return data.results;
}
