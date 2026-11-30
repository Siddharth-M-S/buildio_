import { gateway, generateText, jsonSchema, Output, type StepResult } from "ai";
import { NextResponse } from "next/server";

import { aiErrorDiagnostics, startAiAudit } from "@/lib/ai-audit";
import { applyRfqFilters } from "@/lib/rfq-filter-views";
import { todayUtc } from "@/lib/sourcing-format";
import {
  resolveLocalVoiceCommand,
  resolveVoiceAction,
  type VoiceAction,
} from "@/lib/voice-command";
import type { VoiceCommandOutcome } from "@/lib/voice-command-history";
import { getVoiceModel } from "@/lib/voice-model-catalog";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";
import { getVoicePages } from "@/lib/workspace-filters";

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
      advancedRfq: {
        anyOf: [
          { type: "null" },
          {
            type: "object",
            additionalProperties: false,
            properties: {
              plants: { type: "array", items: { type: "string" } },
              dueFrom: { type: ["string", "null"] },
              dueTo: { type: ["string", "null"] },
              maxSupplierResponses: { type: ["integer", "null"] },
            },
            required: ["plants", "dueFrom", "dueTo", "maxSupplierResponses"],
          },
        ],
      },
      question: { type: ["string", "null"] },
    },
    required: ["action", "page", "filters", "advancedRfq", "question"],
  }),
});

export function commandError(
  error: string,
  status: number,
  outcome: VoiceCommandOutcome = "error",
) {
  return { outcome, response: NextResponse.json({ error }, { status }) };
}

export async function resolveSubmittedCommand({
  text,
  pathname,
  source,
  userId,
  signal,
}: {
  text: string;
  pathname: unknown;
  source: string;
  userId: string;
  signal: AbortSignal;
}): Promise<{ outcome: VoiceCommandOutcome; response: NextResponse }> {
  signal.throwIfAborted();
  const pages = getVoicePages();
  const localHref = resolveLocalVoiceCommand(text, pages);
  if (localHref)
    return {
      outcome: "success",
      response: NextResponse.json({ href: localHref }),
    };
  if (!process.env.AI_GATEWAY_API_KEY?.trim())
    return commandError(
      "Cloud voice commands are unavailable. Try a page name or an RFQ filter.",
      503,
    );

  const { command: model } = await getVoiceSettings(userId);
  const { option, catalogUnavailable } = await getVoiceModel("command", model);
  if (!option) {
    return commandError(
      catalogUnavailable
        ? "The voice model catalog is temporarily unavailable. Try again."
        : "Choose an available model in Settings → Voice actions.",
      catalogUnavailable ? 503 : 409,
    );
  }
  const currentPage = pages.find(({ path }) => path === pathname)?.path;
  const context = JSON.stringify(pages);
  const instructions = [
    "Interpret a sourcing workspace navigation or filter request.",
    "Supported pages and filter definitions appear below. Select an exact page path and exact filter names.",
    "For choice filters use an exact allowed option value. If a requested choice does not match an allowed option, ask a short clarification. Keep unmatched choice values out of free-text filters.",
    "Use free-text filters only for search terms described by that filter's placeholder. Do not use a free-text filter for other requested values or entities.",
    "Return all intended filters for the destination and use an empty array for unfiltered navigation.",
    "For RFQs, use advancedRfq for multiple plants, inclusive due-date bounds (YYYY-MM-DD), or a maximum count of distinct responding suppliers. No responses means maxSupplierResponses is 0.",
    "Use the exact plant options in advancedRfq.plants and omit the ordinary plant filter when that array is populated. Use [] for unused plants and null for unused bounds. Set advancedRfq to null for other pages or commands without advanced filters.",
    `Today's UTC date is ${todayUtc()}. Clarify dates that cannot be resolved unambiguously.`,
    "Use the current page only if it resolves the destination. Ask a short question if a filter or destination is unknown or ambiguous.",
    "Use clarify for unsupported actions. Do not guess filter values or silently drop a requested filter.",
    `Current page: ${currentPage ?? "other workspace page"}`,
    context,
  ].join("\n");
  const finish = await startAiAudit({
    userId,
    operation: "voice-command",
    model,
    details: {
      source,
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
      abortSignal: AbortSignal.any([signal, timeout]),
      reasoning: model === "openai/gpt-5-mini" ? "minimal" : "none",
      onStepEnd: (value) => {
        step = value;
      },
    });
    result = resolveVoiceAction(generation.output, pages);
    if (result.rfqFilters)
      result.href = await applyRfqFilters(result.rfqFilters);
  } catch (error) {
    const outcome = timeout.aborted
      ? "timeout"
      : signal.aborted
        ? "cancelled"
        : "error";
    await finish(
      outcome,
      { ...aiErrorDiagnostics(error), finishReason: step?.finishReason },
      step?.usage,
      step?.providerMetadata,
    );
    return commandError(
      outcome === "timeout"
        ? "The voice command timed out. Try again."
        : "Could not interpret the voice command. Try again.",
      outcome === "timeout" ? 504 : 502,
      outcome,
    );
  }

  const outcome = result.href ? "success" : "clarification";
  await finish(
    outcome,
    {
      responseModel: step?.response.modelId,
      responseId: step?.response.id,
      finishReason: step?.finishReason,
      action: result.audit,
    },
    step?.usage,
    step?.providerMetadata,
  );
  return {
    outcome,
    response: NextResponse.json(
      result.href
        ? { href: result.href }
        : { clarification: result.clarification },
    ),
  };
}
