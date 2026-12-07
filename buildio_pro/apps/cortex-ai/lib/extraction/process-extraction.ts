import { and, eq, inArray, sql } from "drizzle-orm";
import {
  fromDrizzle,
  type Job,
  type JobWithMetadata,
  type PgBoss,
} from "pg-boss";

import { recordDocumentAudit } from "@/lib/audit/document-audit";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { documents } from "@/lib/db/schema/documents";
import { extractionVersions } from "@/lib/db/schema/extraction-versions";
import { extractions } from "@/lib/db/schema/extractions";
import { exposeUserExtractionModelChoice } from "@/lib/extraction/model-config";
import {
  EXTRACTION_QUEUE,
  type ExtractionJob,
  type ExtractionTransaction,
} from "@/lib/extraction/queue";
import {
  runExtraction,
  type TemplateSnapshot,
} from "@/lib/extraction/run-extraction";
import { ingestDocument } from "@/lib/ingest/ingest-document";

async function lockExtraction(tx: ExtractionTransaction, job: ExtractionJob) {
  const [row] = await tx
    .select({
      extraction: extractions,
      document: {
        id: documents.id,
        filename: documents.filename,
        filepath: documents.filepath,
        deletedAt: documents.deletedAt,
        updatedAt: sql<string>`${documents.updatedAt}::text`,
      },
    })
    .from(extractions)
    .innerJoin(documents, eq(extractions.documentId, documents.id))
    .where(
      and(
        eq(extractions.id, job.extractionId),
        eq(documents.workspaceId, job.workspaceId),
      ),
    )
    .for("update", { of: extractions });
  return row;
}

async function hasVersion(tx: ExtractionTransaction, id: string) {
  const [version] = await tx
    .select({ id: extractionVersions.id })
    .from(extractionVersions)
    .where(eq(extractionVersions.id, id));
  return Boolean(version);
}

async function isCurrentAttempt(
  boss: PgBoss,
  tx: ExtractionTransaction,
  job: Job<ExtractionJob>,
) {
  job.signal.throwIfAborted();
  const [current] = await boss.findJobs(EXTRACTION_QUEUE, {
    id: job.id,
    db: fromDrizzle(tx, sql),
  });
  return current?.state === "active" && current.retryCount === job.retryCount;
}

async function lockRunnableExtraction(
  boss: PgBoss,
  tx: ExtractionTransaction,
  job: Job<ExtractionJob>,
) {
  const row = await lockExtraction(tx, job.data);
  if (!row || !(await isCurrentAttempt(boss, tx, job))) return;
  if (!row.extraction.deletedAt && !row.document.deletedAt) return row;

  // Finish the interrupted run before the queue acknowledges the skipped job.
  await tx
    .update(extractions)
    .set({
      status: "failed",
      error: "Extraction was interrupted by deletion. Restore the item and run the extraction again.",
    })
    .where(
      and(
        eq(extractions.id, row.extraction.id),
        inArray(extractions.status, ["pending", "processing"]),
      ),
    );
}

export async function processExtraction(boss: PgBoss, job: Job<ExtractionJob>) {
  const { extractionId, userId, workspaceId } = job.data;
  const startedAt = Date.now();

  const pending = await db.transaction(async (tx) => {
    const row = await lockRunnableExtraction(boss, tx, job);
    if (!row) return;
    const completed = await hasVersion(tx, job.id);
    if (!completed) {
      await tx
        .update(extractions)
        .set({ status: "processing", error: null })
        .where(eq(extractions.id, extractionId));
    }
    return { ...row, completed };
  });
  if (!pending) return;

  const { extraction, document } = pending;
  const audit = {
    userId,
    workspaceId,
    action: "extract" as const,
    documentIds: [document.id],
    extractionId,
    templateSnapshot: extraction.templateSnapshot,
  };

  if (!pending.completed) {
    const template = extraction.templateSnapshot as TemplateSnapshot | null;
    if (!template?.instructions)
      throw new Error("Extraction has no template instructions");
    const result = await runExtraction({
      template,
      filename: document.filename,
      filepath: document.filepath,
      model: exposeUserExtractionModelChoice() ? extraction.model : null,
      signal: job.signal,
    });

    const saved = await db.transaction(async (tx) => {
      const row = await lockRunnableExtraction(boss, tx, job);
      if (!row) return false;
      if (row.document.updatedAt !== document.updatedAt)
        throw new Error(
          "Document changed during extraction. Run the extraction again.",
        );
      if (await hasVersion(tx, job.id)) return false;

      const [{ nextVersion }] = await tx
        .select({
          nextVersion: sql<number>`coalesce(max(${extractionVersions.version}), 0) + 1`,
        })
        .from(extractionVersions)
        .where(eq(extractionVersions.extractionId, extractionId));

      await tx.insert(extractionVersions).values({
        id: job.id,
        extractionId,
        version: nextVersion,
        source: "ai",
        content: result.rawOutput,
        structuredOutput: result.structuredOutput,
        createdBy: sql`(select ${user.id} from ${user} where ${user.id} = ${userId})`,
      });
      await tx
        .update(extractions)
        .set({
          status: "completed",
          rawOutput: result.rawOutput,
          currentContent: result.rawOutput,
          structuredOutput: result.structuredOutput,
          model: result.model,
          provider: result.provider,
          usage: result.usage,
          error: result.structuredError,
          approved: false,
        })
        .where(eq(extractions.id, extractionId));
      return true;
    });
    if (!saved) return;

    await recordDocumentAudit({
      ...audit,
      instructionsSnapshot: template.instructions,
      rawAiOutput: result.rawOutput,
      finalOutput: result.rawOutput,
      model: result.model,
      provider: result.provider,
      usage: result.usage,
      durationMs: Date.now() - startedAt,
      status: "completed",
    }).catch(console.error);
  }

  if (!extraction.autoIngest) return;
  job.signal.throwIfAborted();

  const ingestStartedAt = Date.now();
  const outcome = await ingestDocument(document, workspaceId);
  await recordDocumentAudit({
    userId,
    workspaceId,
    action: "ingest",
    documentIds: [document.id],
    usage: outcome.success
      ? {
          chunksCount: outcome.chunksCount,
          resourceId: outcome.resourceId,
          source: outcome.source,
          embeddingTokens: outcome.embeddingTokens,
        }
      : null,
    durationMs: Date.now() - ingestStartedAt,
    status: outcome.success ? "completed" : "failed",
    error: outcome.success ? null : outcome.error,
  }).catch(console.error);
}

/** Mirror terminal pg-boss failures, including jobs abandoned by a crashed worker. */
export async function recordExtractionFailure(
  boss: PgBoss,
  job: JobWithMetadata<ExtractionJob>,
) {
  if (!job.sourceId) return;
  const sourceId = job.sourceId;
  const output = job.sourceOutput as {
    message?: unknown;
    value?: { message?: unknown };
  } | null;
  const message = output?.message ?? output?.value?.message;
  const error = typeof message === "string" ? message : "Extraction job failed";
  const failed = await db.transaction(async (tx) => {
    const row = await lockExtraction(tx, job.data);
    if (!row || (await hasVersion(tx, sourceId))) return;
    const connection = fromDrizzle(tx, sql);
    const [source] = await boss.findJobs(EXTRACTION_QUEUE, {
      id: sourceId,
      db: connection,
    });
    if (!source) return;
    const [newerRun] = await boss.findJobs(EXTRACTION_QUEUE, {
      key: job.data.extractionId,
      after: sourceId,
      limit: 1,
      db: connection,
    });
    if (newerRun || row.extraction.status === "failed") return;

    await tx
      .update(extractions)
      .set({ status: "failed", error })
      .where(eq(extractions.id, job.data.extractionId));
    return row.extraction;
  });
  if (!failed) return;

  await recordDocumentAudit({
    userId: job.data.userId,
    workspaceId: job.data.workspaceId,
    action: "extract",
    documentIds: [failed.documentId],
    extractionId: failed.id,
    templateSnapshot: failed.templateSnapshot,
    instructionsSnapshot: (failed.templateSnapshot as TemplateSnapshot | null)
      ?.instructions,
    model: failed.model,
    status: "failed",
    error,
  }).catch(console.error);
}
