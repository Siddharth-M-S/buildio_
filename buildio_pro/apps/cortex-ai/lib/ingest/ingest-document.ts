import path from "node:path";

import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";

import { generateChunks, generateEmbeddings } from "@/lib/ai/embedding";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema/documents";
import { embeddings } from "@/lib/db/schema/embeddings";
import { extractions } from "@/lib/db/schema/extractions";
import { resources } from "@/lib/db/schema/resources";
import { getDocumentObject } from "@/lib/storage/s3";

import { chunkReviewedPdf, readPdfPages } from "./pdf-pages";

const SUPPORTED_EXTENSIONS = new Set([".txt", ".md", ".mdx", ".csv"]);

export type IngestDocumentOutcome =
  | {
      success: true;
      chunksCount: number;
      resourceId: string;
      source: "extraction" | "file";
      /** Embedding tokens reported by the provider, when available. */
      embeddingTokens: number | null;
    }
  | { success: false; error: string };

/**
 * Ingest a single document and persist the outcome's error state on the
 * document row (`lastIngestError`, cleared on success) so failures stay
 * visible in the UI.
 */
export async function ingestDocument(
  document: {
    id: string;
    filename: string;
    filepath: string;
    updatedAt?: string;
  },
  workspaceId: string,
): Promise<IngestDocumentOutcome> {
  // Unexpected throws (bugs, provider failures) are converted into a
  // failed outcome so `lastIngestError` always reflects the latest attempt.
  let outcome: IngestDocumentOutcome;
  try {
    outcome = await runIngest(document, workspaceId);
  } catch (error) {
    outcome = {
      success: false,
      error: error instanceof Error ? error.message : "Unknown ingest error",
    };
  }
  if (!outcome.success) {
    await db.transaction(async (tx) => {
      await tx
        .update(documents)
        .set({
          lastIngestError: outcome.error,
          updatedAt: sql`${documents.updatedAt}`,
        })
        .where(
          and(
            eq(documents.id, document.id),
            eq(documents.workspaceId, workspaceId),
            isNull(documents.deletedAt),
            ...(document.updatedAt
              ? [sql`${documents.updatedAt}::text = ${document.updatedAt}`]
              : []),
          ),
        );
    });
  }
  return outcome;
}

/**
 * Chunk + embed a document's content and store a resource.
 *
 * Content resolution (E2): the latest approved completed extraction's
 * `currentContent` wins; otherwise fall back to the raw uploaded file
 * (text formats only — PDFs and images need an extraction first).
 *
 * Embed before swapping resources. The final transaction serializes swaps
 * per workspace/document and keeps the previous index active on failure.
 */
async function runIngest(
  document: {
    id: string;
    filename: string;
    filepath: string;
    updatedAt?: string;
  },
  workspaceId: string,
): Promise<IngestDocumentOutcome> {
  // 1. Latest approved completed extraction for this document
  const [extraction] = await db
    .select({
      id: extractions.id,
      currentContent: extractions.currentContent,
      rawOutput: extractions.rawOutput,
    })
    .from(extractions)
    .where(
      and(
        eq(extractions.documentId, document.id),
        eq(extractions.status, "completed"),
        eq(extractions.approved, true),
        isNull(extractions.deletedAt),
      ),
    )
    .orderBy(desc(extractions.createdAt), desc(extractions.updatedAt))
    .limit(1);

  let content: string | null = null;
  let source: "extraction" | "file" = "file";

  if (extraction) {
    content = extraction.currentContent ?? extraction.rawOutput;
    if (content && content.trim()) source = "extraction";
  }

  // 2. Fallback to the raw uploaded file
  if (!content?.trim()) {
    const ext = path.extname(document.filename).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return {
        success: false,
        error: `No approved extraction and unsupported file format: ${ext}. Run an extraction first.`,
      };
    }
    try {
      content = new TextDecoder().decode(
        await getDocumentObject(document.filepath),
      );
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch file",
      };
    }
  }

  // 3. Chunk and embed before changing the currently searchable resource.
  const pages =
    source === "extraction" &&
    path.extname(document.filename).toLowerCase() === ".pdf"
      ? await getDocumentObject(document.filepath)
          .then(readPdfPages)
          .catch(() => [])
      : [];
  const chunks = pages.length
    ? chunkReviewedPdf(content, pages, generateChunks)
    : generateChunks(content).map((content) => ({ content, page: null }));
  if (!content.trim() || chunks.length === 0) {
    return {
      success: false,
      error: "No indexable content found in this document.",
    };
  }
  const { vectors, tokens: embeddingTokens } = await generateEmbeddings(
    chunks.map(({ content }) => content),
  );

  // Locking the document row serializes swaps and deletion/restore updates.
  const resourceId = await db.transaction(async (tx) => {
    const [activeDocument] = await tx
      .select({ id: documents.id })
      .from(documents)
      .where(
        and(
          eq(documents.id, document.id),
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
          ...(document.updatedAt
            ? [sql`${documents.updatedAt}::text = ${document.updatedAt}`]
            : []),
        ),
      )
      .for("update");
    if (!activeDocument) throw new Error("Document is no longer active");

    const [latestExtraction] = await tx
      .select({
        id: extractions.id,
        currentContent: extractions.currentContent,
        rawOutput: extractions.rawOutput,
      })
      .from(extractions)
      .where(
        and(
          eq(extractions.documentId, document.id),
          eq(extractions.status, "completed"),
          eq(extractions.approved, true),
          isNull(extractions.deletedAt),
        ),
      )
      .orderBy(desc(extractions.createdAt), desc(extractions.updatedAt))
      .limit(1)
      .for("share");
    if (
      latestExtraction?.id !== extraction?.id ||
      (latestExtraction?.currentContent ?? latestExtraction?.rawOutput) !==
        (extraction?.currentContent ?? extraction?.rawOutput)
    ) {
      throw new Error(
        "Approved extraction changed during indexing; retry the index.",
      );
    }

    const [resource] = await tx
      .insert(resources)
      .values({ workspaceId, content, documentId: document.id })
      .returning({ id: resources.id });

    await tx.insert(embeddings).values(
      chunks.map((chunk, i) => ({
        workspaceId,
        resourceId: resource.id,
        ...chunk,
        embedding: vectors[i],
      })),
    );

    await tx
      .update(resources)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(resources.documentId, document.id),
          eq(resources.workspaceId, workspaceId),
          isNull(resources.deletedAt),
          // Keep the newly-created resource active.
          ne(resources.id, resource.id),
        ),
      );
    if (extraction) {
      await tx
        .update(extractions)
        .set({ resourceId: resource.id })
        .where(
          and(
            eq(extractions.id, extraction.id),
            eq(extractions.documentId, document.id),
          ),
        );
    }
    await tx
      .update(documents)
      .set({ ingested: true, lastIngestError: null })
      .where(
        and(
          eq(documents.id, document.id),
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
        ),
      );
    return resource.id;
  });

  return {
    success: true,
    chunksCount: chunks.length,
    resourceId,
    source,
    embeddingTokens,
  };
}
