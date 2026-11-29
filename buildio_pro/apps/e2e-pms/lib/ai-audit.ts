import type { LanguageModelUsage, ProviderMetadata } from "ai";

import { db } from "./database.ts";

db.exec(`
  CREATE TABLE IF NOT EXISTS ai_calls (
    id INTEGER PRIMARY KEY,
    user_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    model TEXT NOT NULL,
    started_at TEXT NOT NULL,
    outcome TEXT NOT NULL DEFAULT 'pending',
    latency_ms INTEGER,
    provider TEXT,
    input_tokens INTEGER,
    output_tokens INTEGER,
    total_tokens INTEGER,
    cost_usd TEXT,
    details TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ai_calls_user ON ai_calls(user_id, id DESC);
`);

type Outcome =
  "success" | "clarification" | "no-speech" | "timeout" | "cancelled" | "error";
type Detail = string | number | null | Record<string, unknown> | undefined;

function metadataText(value: unknown) {
  return typeof value === "string" && value.length <= 200 ? value : undefined;
}

export function gatewayDiagnostics(metadata?: ProviderMetadata) {
  const { generationId, cost, routing } = metadata?.gateway ?? {};
  const provider =
    routing && typeof routing === "object" && "finalProvider" in routing
      ? metadataText(routing.finalProvider)
      : undefined;
  return {
    generationId: metadataText(generationId),
    provider,
    costUsd:
      (typeof cost === "number" || typeof cost === "string") &&
      /^\d+(\.\d+)?([eE][+-]?\d+)?$/.test(String(cost))
        ? String(cost)
        : undefined,
  };
}

export function aiErrorDiagnostics(error: unknown) {
  if (!(error instanceof Error)) return {};
  return {
    errorType: error.name,
    httpStatus:
      "statusCode" in error && typeof error.statusCode === "number"
        ? error.statusCode
        : undefined,
    gatewayErrorId:
      "generationId" in error ? metadataText(error.generationId) : undefined,
  };
}

export function startAiAudit({
  userId,
  operation,
  model,
  details,
}: {
  userId: string;
  operation: "transcription" | "voice-command";
  model: string;
  details: Record<string, Detail>;
}) {
  const { lastInsertRowid } = db
    .prepare(
      `
    INSERT INTO ai_calls (user_id, operation, model, started_at, details)
    VALUES (?, ?, ?, ?, ?)
  `,
    )
    .run(
      userId,
      operation,
      model,
      new Date().toISOString(),
      JSON.stringify(details),
    );
  const started = performance.now();

  return (
    outcome: Outcome,
    result: Record<string, Detail> = {},
    usage?: LanguageModelUsage,
    metadata?: ProviderMetadata,
  ) => {
    const { generationId, provider, costUsd } = gatewayDiagnostics(metadata);
    db.prepare(
      `
      UPDATE ai_calls SET outcome = ?, latency_ms = ?, provider = ?, input_tokens = ?,
        output_tokens = ?, total_tokens = ?, cost_usd = ?, details = ? WHERE id = ?
    `,
    ).run(
      outcome,
      Math.round(performance.now() - started),
      provider ?? null,
      usage?.inputTokens ?? null,
      usage?.outputTokens ?? null,
      usage?.totalTokens ?? null,
      costUsd ?? null,
      JSON.stringify({
        ...details,
        generationId,
        cachedTokens: usage?.inputTokenDetails.cacheReadTokens,
        cacheWriteTokens: usage?.inputTokenDetails.cacheWriteTokens,
        reasoningTokens: usage?.outputTokenDetails.reasoningTokens,
        ...result,
      }),
      lastInsertRowid,
    );
  };
}

type AuditRow = {
  id: number;
  operation: string;
  model: string;
  started_at: string;
  outcome: string;
  latency_ms: number | null;
  provider: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  cost_usd: string | null;
  details: string;
};

export function getAiAudit(userId: string, requestedPage: number) {
  const pageSize = 25;
  const total = Number(
    db
      .prepare("SELECT COUNT(*) AS count FROM ai_calls WHERE user_id = ?")
      .get(userId)?.count,
  );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(pageCount, Math.max(1, requestedPage))
    : 1;
  const rows = db
    .prepare(
      `
    SELECT id, operation, model, started_at, outcome, latency_ms, provider,
      input_tokens, output_tokens, total_tokens, cost_usd, details
    FROM ai_calls WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?
  `,
    )
    .all(userId, pageSize, (page - 1) * pageSize) as AuditRow[];
  return { rows, total, page, pageCount };
}
