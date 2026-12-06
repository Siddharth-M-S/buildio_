import { gateway, transcribe } from "ai";
import { NextResponse } from "next/server";

import { aiErrorDiagnostics, startAiAudit } from "@/lib/ai-audit";
import { getSession } from "@/lib/session";
import { getVoiceModel } from "@/lib/voice-model-catalog";
import { isCrossOrigin, readBoundedBody } from "@/lib/voice-request";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";
import {
  draftVoiceClipSeconds,
  isVoiceWav,
  voiceClipSeconds,
  voiceWavDuration,
} from "@/lib/voice-wav";

export const runtime = "nodejs";

const maxFileBytes = 1024 * 1024;
const maxRequestBytes = maxFileBytes + 16 * 1024;

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  if (isCrossOrigin(request)) {
    return errorResponse("Cross-origin requests are not allowed.", 403);
  }
  const session = await getSession();
  if (!session)
    return errorResponse("Please sign in to transcribe audio.", 401);
  if (!process.env.AI_GATEWAY_API_KEY?.trim()) {
    return errorResponse(
      "Audio transcription is not configured on this server.",
      503,
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBytes) {
    return errorResponse(
      "Audio upload is too large. Maximum file size is 1 MiB.",
      413,
    );
  }
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("multipart/form-data;")
  ) {
    return errorResponse(
      "Upload one audio file using multipart form data.",
      400,
    );
  }

  let body: Uint8Array<ArrayBuffer> | null;
  try {
    body = await readBoundedBody(request, maxRequestBytes);
  } catch {
    return errorResponse("Could not read the audio upload.", 400);
  }
  if (!body)
    return errorResponse(
      "Audio upload is too large. Maximum file size is 1 MiB.",
      413,
    );

  let form: FormData;
  try {
    form = await new Request(request.url, {
      method: "POST",
      headers: { "content-type": request.headers.get("content-type")! },
      body,
    }).formData();
  } catch {
    return errorResponse("Could not read the audio upload.", 400);
  }

  const files = [...form.values()].filter(
    (value): value is File => value instanceof File,
  );
  const file = files[0];
  if (files.length !== 1 || !file || file.size === 0) {
    return errorResponse("Upload exactly one non-empty audio file.", 400);
  }
  if (file.type.toLowerCase().split(";")[0] !== "audio/wav") {
    return errorResponse("Upload audio in WAV format.", 415);
  }
  if (file.size > maxFileBytes) {
    return errorResponse(
      "Audio upload is too large. Maximum file size is 1 MiB.",
      413,
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const purpose = form.get("purpose");
  const clipSeconds =
    purpose === "rfq-draft" ? draftVoiceClipSeconds : voiceClipSeconds;
  if (!isVoiceWav(bytes, clipSeconds)) {
    return errorResponse(
      `The recording must be 16 kHz mono PCM WAV and at most ${clipSeconds} seconds.`,
      400,
    );
  }

  const { transcription: model } = await getVoiceSettings(session.user.id);
  const { option: selectedModel, catalogUnavailable } = await getVoiceModel(
    "transcription",
    model,
  );
  if (!selectedModel) {
    return errorResponse(
      catalogUnavailable
        ? "The transcription model catalog is temporarily unavailable. Try again."
        : "Choose an available model in Settings → AI transcript.",
      catalogUnavailable ? 503 : 409,
    );
  }
  const finish = await startAiAudit({
    userId: session.user.id,
    operation: "transcription",
    model,
    details: {
      audioBytes: bytes.byteLength,
      audioSeconds: voiceWavDuration(bytes),
    },
  });
  const timeout = AbortSignal.timeout(10_000);
  let result;
  try {
    result = await transcribe({
      model: gateway.transcriptionModel(model),
      audio: bytes,
      maxRetries: 0,
      abortSignal: AbortSignal.any([request.signal, timeout]),
    });
  } catch (error) {
    const outcome = timeout.aborted
      ? "timeout"
      : request.signal.aborted
        ? "cancelled"
        : "error";
    await finish(outcome, aiErrorDiagnostics(error));
    if (outcome === "timeout") {
      return errorResponse("Transcription timed out. Please try again.", 504);
    }
    return errorResponse("Transcription failed. Please try again.", 502);
  }

  const text = result.text.trim();
  await finish(
    text ? "success" : "no-speech",
    {
      language: result.language,
      responseModel: result.responses[0]?.modelId,
      transcriptCharacters: text.length,
      warnings: result.warnings.length,
    },
    undefined,
    result.providerMetadata,
  );
  if (!text)
    return errorResponse("No speech was detected. Try recording again.", 422);
  return NextResponse.json({ text, modelLabel: selectedModel.label });
}
