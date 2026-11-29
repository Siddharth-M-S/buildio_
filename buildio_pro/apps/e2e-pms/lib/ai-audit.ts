import { createHash, randomUUID } from "node:crypto";

import type { LanguageModelUsage, ProviderMetadata } from "ai";

import { db } from "./database.ts";
import { getSharedStore } from "./shared-storage.ts";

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

function auditPrefix(userId: string) {
  return createHash("sha256").update(userId).digest("hex") + "/";
}

export async function startAiAudit({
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
  const store = getSharedStore("e2e-pms-ai-audit");
  const startedAt = new Date();
  const id = randomUUID();
  const key = `${auditPrefix(userId)}${startedAt.toISOString()}-${id}`;
  const row: AuditRow = {
    id,
    operation,
    model,
    started_at: startedAt.toISOString(),
    outcome: "pending",
    latency_ms: null,
    provider: null,
    input_tokens: null,
    output_tokens: null,
    total_tokens: null,
    cost_usd: null,
    details: JSON.stringify(details),
  };
  if (store) {
    await store.setJSON(key, row);
  } else {
    row.id = Number(
      db
        .prepare(
          `
    INSERT INTO ai_calls (user_id, operation, model, started_at, details)
    VALUES (?, ?, ?, ?, ?)
  `,
        )
        .run(userId, operation, model, row.started_at, row.details)
        .lastInsertRowid,
    );
  }
  const modelStarted = performance.now();

  return async (
    outcome: Outcome,
    result: Record<string, Detail> = {},
    usage?: LanguageModelUsage,
    metadata?: ProviderMetadata,
  ) => {
    const { generationId, provider, costUsd } = gatewayDiagnostics(metadata);
    const completed: AuditRow = {
      ...row,
      outcome,
      latency_ms: Math.round(performance.now() - modelStarted),
      provider: provider ?? null,
      input_tokens: usage?.inputTokens ?? null,
      output_tokens: usage?.outputTokens ?? null,
      total_tokens: usage?.totalTokens ?? null,
      cost_usd: costUsd ?? null,
      details: JSON.stringify({
        ...details,
        generationId,
        cachedTokens: usage?.inputTokenDetails.cacheReadTokens,
        cacheWriteTokens: usage?.inputTokenDetails.cacheWriteTokens,
        reasoningTokens: usage?.outputTokenDetails.reasoningTokens,
        ...result,
      }),
    };
    if (store) {
      await store.setJSON(key, completed);
      return;
    }
    db.prepare(
      `
      UPDATE ai_calls SET outcome = ?, latency_ms = ?, provider = ?, input_tokens = ?,
        output_tokens = ?, total_tokens = ?, cost_usd = ?, details = ? WHERE id = ?
    `,
    ).run(
      completed.outcome,
      completed.latency_ms,
      completed.provider,
      completed.input_tokens,
      completed.output_tokens,
      completed.total_tokens,
      completed.cost_usd,
      completed.details,
      completed.id,
    );
  };
}

type AuditRow = {
  id: number | string;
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

export async function getAiAudit(userId: string, requestedPage: number) {
  const pageSize = 25;
  const store = getSharedStore("e2e-pms-ai-audit");
  // ponytail: list keys for the demo's exact count. Use an indexed database
  // if audit history grows large enough for key listing to affect latency.
  const keys = store
    ? (await store.list({ prefix: auditPrefix(userId) })).blobs
        .map(({ key }) => key)
        .sort()
        .reverse()
    : [];
  const total = store
    ? keys.length
    : Number(
        db
          .prepare("SELECT COUNT(*) AS count FROM ai_calls WHERE user_id = ?")
          .get(userId)?.count,
      );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(pageCount, Math.max(1, requestedPage))
    : 1;
  const offset = (page - 1) * pageSize;
  if (store) {
    const rows = await Promise.all(
      keys
        .slice(offset, offset + pageSize)
        .map(
          async (key) =>
            (await store.get(key, { type: "json" })) as AuditRow | null,
        ),
    );
    return { rows: rows.filter((row) => row !== null), total, page, pageCount };
  }
  const rows = db
    .prepare(
      `
    SELECT id, operation, model, started_at, outcome, latency_ms, provider,
      input_tokens, output_tokens, total_tokens, cost_usd, details
    FROM ai_calls WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?
  `,
    )
    .all(userId, pageSize, offset) as AuditRow[];
  return { rows, total, page, pageCount };
}
