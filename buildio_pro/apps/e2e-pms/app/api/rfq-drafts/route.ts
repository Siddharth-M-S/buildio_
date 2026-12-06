import { NextResponse } from "next/server";

import {
  draftTranscriptLimit,
  isDraftId,
  isSequence,
  readDraftFields,
  type ApprovalTarget,
} from "@/lib/rfq-draft";
import { approveDraft, mutateDraft } from "@/lib/rfq-draft-mutations";
import { interpretDraftTurn } from "@/lib/rfq-draft-voice";
import { getSession } from "@/lib/session";
import { isCrossOrigin, readBoundedBody } from "@/lib/voice-request";

export const runtime = "nodejs";

const errorResponse = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

function isTarget(
  value: unknown,
): value is Record<string, unknown> & ApprovalTarget {
  if (!value || typeof value !== "object") return false;
  return (
    "id" in value &&
    isDraftId(value.id) &&
    "sequence" in value &&
    isSequence(value.sequence)
  );
}

export async function POST(request: Request) {
  if (isCrossOrigin(request))
    return errorResponse("Cross-origin request denied.", 403);
  const session = await getSession();
  if (!session) return errorResponse("Sign in to edit RFQ drafts.", 401);

  let input: Record<string, unknown>;
  try {
    const body = await readBoundedBody(request, 32 * 1024);
    if (!body) return errorResponse("This request is too large.", 413);
    const value: unknown = JSON.parse(new TextDecoder().decode(body));
    if (!value || typeof value !== "object" || Array.isArray(value))
      return errorResponse("Invalid draft request.", 400);
    input = value as Record<string, unknown>;
  } catch {
    return errorResponse("Invalid draft request.", 400);
  }

  if (input.kind === "approve") {
    const { targets } = input;
    if (
      !Array.isArray(targets) ||
      !targets.length ||
      targets.length > 25 ||
      !targets.every(isTarget) ||
      new Set(targets.map(({ id }) => id)).size !== targets.length
    )
      return errorResponse("Choose valid drafts to approve.", 400);
    const results = await Promise.all(
      targets.map(async (target) => {
        try {
          return await approveDraft(session.user, target);
        } catch {
          return {
            id: target.id,
            approved: false,
            message:
              "Approval could not be confirmed. Refresh the queue and try again.",
          };
        }
      }),
    );
    return NextResponse.json({ results });
  }

  if (!isTarget(input) || !isDraftId(input.operationId))
    return errorResponse("Invalid draft version.", 400);
  const { id, sequence, operationId } = input;
  const base = { id, sequence, operationId };
  const fields =
    input.kind === "manual" ? readDraftFields(input.fields) : undefined;
  const transcript =
    typeof input.transcript === "string" ? input.transcript.trim() : "";
  const change = fields
    ? { ...base, kind: "manual" as const, fields }
    : input.kind === "voice" &&
        transcript &&
        transcript.length <= draftTranscriptLimit
      ? { ...base, kind: "voice" as const, transcript }
      : input.kind === "restore" && isSequence(input.revision)
        ? { ...base, kind: "restore" as const, revision: input.revision }
        : undefined;
  if (!change) return errorResponse("Invalid draft fields or transcript.", 400);

  const result = await mutateDraft(session.user, change, (draft, message) =>
    interpretDraftTurn(session.user.id, draft, message, request.signal),
  );
  if (result.error) return errorResponse(result.error, result.status);
  return NextResponse.json(result);
}
