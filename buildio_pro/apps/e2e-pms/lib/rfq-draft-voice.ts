import { gateway, generateText, jsonSchema, Output } from "ai";

import { aiErrorDiagnostics, startAiAudit } from "@/lib/ai-audit";
import {
  changedDraftFields,
  draftCategories,
  draftFieldLabels,
  type DraftField,
  draftFieldNames,
  draftPlants,
  isDraftFieldValue,
  missingDraftFields,
  type DraftFields,
  type RfqDraft,
} from "@/lib/rfq-draft";
import { todayUtc } from "@/lib/sourcing-format";
import { getVoiceModel } from "@/lib/voice-model-catalog";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";

type DraftVoiceOutput = {
  [K in keyof DraftFields]: DraftFields[K] | null;
} & { question: string | null };

const voiceOutput = Output.object({
  schema: jsonSchema<DraftVoiceOutput>({
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: ["string", "null"] },
      category: { type: ["string", "null"] },
      plants: { type: ["array", "null"], items: { type: "string" } },
      dueDate: { type: ["string", "null"] },
      urgent: { type: ["boolean", "null"] },
      instructions: { type: ["string", "null"] },
      question: { type: ["string", "null"] },
    },
    required: [...draftFieldNames, "question"],
  }),
});

const prompts = {
  title: "What should I call this RFQ?",
  category: "Which category should I use?",
  plants: "Which plants should I include?",
  dueDate: "When are quotes due?",
};

function validatedVoiceChanges(before: DraftFields, output: DraftVoiceOutput) {
  const fields = { ...before };
  const invalid = [];
  for (const key of draftFieldNames) {
    const value = output[key];
    if (value === null) continue;
    if (!isDraftFieldValue(key, value)) {
      invalid.push(draftFieldLabels[key]);
      continue;
    }
    // Validation above uses the same field key as this assignment.
    Object.assign(fields, { [key]: value });
  }
  fields.plants = [...new Set(fields.plants)].sort();
  return { fields, invalid };
}

function describeChanges(
  before: DraftFields,
  after: DraftFields,
  changes: DraftField[],
) {
  const list = new Intl.ListFormat("en");
  const details = [];
  if (changes.includes("plants")) {
    const removed = before.plants.filter(
      (plant) => !after.plants.includes(plant),
    );
    const added = after.plants.filter(
      (plant) => !before.plants.includes(plant),
    );
    if (removed.length) details.push(`removed ${list.format(removed)}`);
    if (added.length) details.push(`added ${list.format(added)}`);
  }
  if (changes.includes("urgent")) {
    details.push(
      after.urgent ? "marked the RFQ urgent" : "cleared the urgent flag",
    );
  }
  const otherFields = changes.filter(
    (key) => key !== "plants" && key !== "urgent",
  );
  if (otherFields.length) {
    details.push(
      `set ${list.format(otherFields.map((key) => `the ${draftFieldLabels[key].toLowerCase()}`))}`,
    );
  }
  const message = list.format(details);
  return message.charAt(0).toUpperCase() + message.slice(1) + ".";
}

export async function interpretDraftTurn(
  userId: string,
  draft: RfqDraft,
  transcript: string,
  signal: AbortSignal,
) {
  const failed = (reply: string) => ({
    fields: draft.fields,
    reply,
    question: undefined,
    voiceOutcome: "failed" as const,
  });
  if (!process.env.AI_GATEWAY_API_KEY?.trim())
    return failed(
      "Voice interpretation needs AI Gateway. You can still edit the form.",
    );
  const { command: model } = await getVoiceSettings(userId);
  const { option } = await getVoiceModel("command", model);
  if (!option)
    return failed(
      "The voice action model is unavailable. Check Settings and try again.",
    );

  const recentConversation = draft.events
    .filter(
      (event) => event.kind === "voice" && event.voiceOutcome !== "failed",
    )
    .slice(-4)
    .map(({ transcript, question }) => ({ transcript, question }));
  const instructions = [
    "Interpret the latest user message as edits to one request-for-quote draft.",
    "Return null for every field the user did not ask to edit. Use empty text or an empty list only when the user asks to clear that field.",
    "The current form is authoritative. To add or remove plants, return the final list after the requested edit. Return only exact category and plant names from the lists.",
    "When starting a draft, the item or service being sourced is the title if there is no explicit title. For example, 'Draft an electrical RFQ for control panel assemblies at Pune and Chennai' sets title 'Control Panel Assemblies', category 'Electrical', and plants 'Pune' and 'Chennai'. All other fields and the question are null.",
    "Supplier instructions are explicit requests directed at suppliers, such as 'ask suppliers to include lead times'. The item being sourced and where it is needed belong to the title and plants, respectively. Match urgency only when explicitly expressed. Never perform approval, submission, or navigation.",
    "Resolve terse replies using the latest unanswered question and current form. If a requested choice, date, or change is ambiguous, omit that edit and return one short question. Keep other clear edits.",
    "Set question to null when the instructions are clear. The app will ask for missing required fields.",
    `Today is ${todayUtc()} UTC. Dates must be YYYY-MM-DD. Ask when the date cannot be inferred unambiguously.`,
    `Categories: ${JSON.stringify(draftCategories)}`,
    `Plants: ${JSON.stringify(draftPlants)}`,
  ].join("\n");
  const finish = await startAiAudit({
    userId,
    operation: "voice-command",
    model,
    details: {
      currentPage: "/drafts",
      source: "rfq-draft",
      transcriptCharacters: transcript.length,
    },
  });
  const timeout = AbortSignal.timeout(15_000);
  try {
    const result = await generateText({
      model: gateway.languageModel(model),
      instructions,
      prompt: JSON.stringify({
        fields: draft.fields,
        recentConversation,
        latestMessage: transcript,
      }),
      output: voiceOutput,
      maxOutputTokens: 1024,
      maxRetries: 0,
      abortSignal: AbortSignal.any([signal, timeout]),
      reasoning: model === "openai/gpt-5-mini" ? "minimal" : "none",
    });
    const { fields, invalid } = validatedVoiceChanges(
      draft.fields,
      result.output,
    );
    const changes = changedDraftFields(draft.fields, fields);
    const missing = missingDraftFields(fields)[0];
    const question =
      result.output.question?.trim().slice(0, 280) ||
      (invalid.length
        ? `What should I use for ${invalid[0]?.toLowerCase()}?`
        : undefined) ||
      (missing ? prompts[missing] : undefined);
    const reply =
      changes.length === draftFieldNames.length && !question
        ? "Filled six fields. Your RFQ is ready to review."
        : changes.length
          ? [
              describeChanges(draft.fields, fields, changes),
              question ?? "Your RFQ is ready to review.",
            ].join(" ")
          : (question ??
            "The draft already contains those values. Try another change or review the draft.");
    await finish(
      question ? "clarification" : "success",
      {
        changedFields: { fields: changes },
        responseModel: result.finalStep.response.modelId,
      },
      result.usage,
      result.finalStep.providerMetadata,
    );
    return {
      fields,
      reply,
      question,
      voiceOutcome: question
        ? ("clarification" as const)
        : changes.length
          ? ("applied" as const)
          : ("no-change" as const),
    };
  } catch (error) {
    const diagnostics = aiErrorDiagnostics(error);
    await finish(
      timeout.aborted ? "timeout" : signal.aborted ? "cancelled" : "error",
      diagnostics,
    );
    if (
      diagnostics.errorType === "GatewayAuthenticationError" ||
      diagnostics.httpStatus === 401
    ) {
      return failed(
        "AI Gateway rejected the configured credentials. Update the Gateway key or edit the form manually.",
      );
    }
    if (
      diagnostics.httpStatus === 404 ||
      diagnostics.errorType === "GatewayModelNotFoundError"
    ) {
      return failed(
        "This voice action model is unavailable. Choose another model in Settings → Voice actions.",
      );
    }
    return failed(
      timeout.aborted
        ? "The voice action timed out. Try again."
        : "I couldn't interpret that. Try again or edit the form.",
    );
  }
}
