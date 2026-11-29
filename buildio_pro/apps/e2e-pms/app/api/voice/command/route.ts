import { gateway, generateText, jsonSchema, Output, type StepResult } from "ai";
import { NextResponse } from "next/server";

import { aiErrorDiagnostics, startAiAudit } from "@/lib/ai-audit";
import { getSession } from "@/lib/session";
import {
  resolveLocalVoiceCommand,
  resolveVoiceAction,
  voiceSources,
  type VoiceAction,
} from "@/lib/voice-command";
import { getVoiceModel } from "@/lib/voice-model-catalog";
import { isCrossOrigin, readBoundedBody } from "@/lib/voice-request";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";
import { getVoicePages } from "@/lib/workspace-filters";

export const runtime = "nodejs";

const actionOutput = Output.object({
  schema: jsonSchema<VoiceAction>({
    type: "object",
    additionalProperties: false,
    properties: {
      action: { type: "string", enum: ["navigate", "clarify"] },
      page: { type: ["string", "null"] },
      filters: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: { name: { type: "string" }, value: { type: "string" } },
          required: ["name", "value"],
        },
      },
      question: { type: ["string", "null"] },
    },
    required: ["action", "page", "filters", "question"],
  }),
});

export async function POST(request: Request) {
  if (isCrossOrigin(request))
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403 },
    );

  const session = await getSession();
  if (!session)
    return NextResponse.json(
      { error: "Please sign in to run voice commands." },
      { status: 401 },
    );
  let input: unknown;
  try {
    const body = await readBoundedBody(request, 8_192);
    if (!body)
      return NextResponse.json(
        { error: "Voice command is too long." },
        { status: 413 },
      );
    input = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return NextResponse.json(
      { error: "Could not read the voice command." },
      { status: 400 },
    );
  }

  if (
    !input ||
    typeof input !== "object" ||
    !("text" in input) ||
    typeof input.text !== "string" ||
    !input.text.trim() ||
    input.text.length > 1500 ||
    !("source" in input) ||
    !voiceSources.some((source) => source === input.source)
  ) {
    return NextResponse.json(
      { error: "Enter a voice command of up to 1,500 characters." },
      { status: 400 },
    );
  }

  const text = input.text.trim();
  const pages = getVoicePages();
  const localHref = resolveLocalVoiceCommand(text, pages);
  if (localHref) return NextResponse.json({ href: localHref });
  if (!process.env.AI_GATEWAY_API_KEY?.trim())
    return NextResponse.json(
      {
        error:
          "Cloud voice commands are unavailable. Try a page name or an RFQ filter.",
      },
      { status: 503 },
    );

  const { command: model } = await getVoiceSettings(session.user.id);
  const { option, catalogUnavailable } = await getVoiceModel("command", model);
  if (!option) {
    return NextResponse.json(
      {
        error: catalogUnavailable
          ? "The voice model catalog is temporarily unavailable. Try again."
          : "Choose an available voice action model in AI audit → Config.",
      },
      { status: catalogUnavailable ? 503 : 409 },
    );
  }
  const currentPage =
    "pathname" in input && typeof input.pathname === "string"
      ? pages.find(({ path }) => path === input.pathname)?.path
      : undefined;
  const context = JSON.stringify(pages);
  const instructions = [
    "Interpret a sourcing workspace navigation or filter request.",
    "Supported pages and filter definitions appear below. Select an exact page path and exact filter names.",
    "For choice filters use an exact allowed option value. If a requested choice does not match an allowed option, ask a short clarification. Keep unmatched choice values out of free-text filters.",
    "Use free-text filters only for search terms described by that filter's placeholder. Do not use a free-text filter for other requested values or entities.",
    "Return all intended filters for the destination and use an empty array for unfiltered navigation.",
    "Use the current page only if it resolves the destination. Ask a short question if a filter or destination is unknown or ambiguous.",
    "Use clarify for unsupported actions. Do not guess filter values or silently drop a requested filter.",
    `Current page: ${currentPage ?? "other workspace page"}`,
    context,
  ].join("\n");
  const finish = startAiAudit({
    userId: session.user.id,
    operation: "voice-command",
    model,
    details: {
      source: String(input.source),
      currentPage,
      transcriptCharacters: text.length,
      contextCharacters: instructions.length,
      filterContext: { pages },
    },
  });
  const timeout = AbortSignal.timeout(15_000);
  let step:
    | Pick<
        StepResult<Record<string, never>>,
        "finishReason" | "usage" | "providerMetadata" | "response"
      >
    | undefined;

  let result;
  try {
    const generation = await generateText({
      model: gateway.languageModel(model),
      instructions,
      prompt: text,
      output: actionOutput,
      maxOutputTokens: 1_024,
      maxRetries: 0,
      abortSignal: AbortSignal.any([request.signal, timeout]),
      reasoning: model === "openai/gpt-5-mini" ? "minimal" : "none",
      onStepEnd: (value) => {
        step = value;
      },
    });
    result = resolveVoiceAction(generation.output, pages);
  } catch (error) {
    const outcome = timeout.aborted
      ? "timeout"
      : request.signal.aborted
        ? "cancelled"
        : "error";
    finish(
      outcome,
      { ...aiErrorDiagnostics(error), finishReason: step?.finishReason },
      step?.usage,
      step?.providerMetadata,
    );
    return NextResponse.json(
      {
        error:
          outcome === "timeout"
            ? "The voice command timed out. Try again."
            : "Could not interpret the voice command. Try again.",
      },
      { status: outcome === "timeout" ? 504 : 502 },
    );
  }

  finish(
    result.href ? "success" : "clarification",
    {
      responseModel: step?.response.modelId,
      responseId: step?.response.id,
      finishReason: step?.finishReason,
      action: result.audit,
    },
    step?.usage,
    step?.providerMetadata,
  );
  return NextResponse.json(
    result.href
      ? { href: result.href }
      : { clarification: result.clarification },
  );
}
