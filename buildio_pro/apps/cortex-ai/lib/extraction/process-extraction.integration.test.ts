import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema/documents";
import { extractions } from "@/lib/db/schema/extractions";
import { folders } from "@/lib/db/schema/folders";
import { topics } from "@/lib/db/schema/topics";
import { workspaces } from "@/lib/db/schema/workspaces";
import {
  restoreFolderCascade,
  softDeleteFolderCascade,
} from "@/lib/documents/container-cascade";

import {
  enqueueExtractions,
  EXTRACTION_QUEUE,
  getExtractionQueue,
  type ExtractionJob,
} from "./queue";

test("restoring a folder makes skipped extractions rerunnable", async () => {
  assert.match(
    new URL(process.env.DATABASE_URL!).pathname,
    /^\/cortex_extraction_test(?:_|$)/,
  );
  register("../../scripts/extraction-worker-loader.mjs", import.meta.url);
  const { processExtraction } = await import("./process-extraction");
  const boss = await getExtractionQueue();

  try {
    const workspaceId = crypto.randomUUID();
    const topicId = crypto.randomUUID();
    const folderId = crypto.randomUUID();
    const documentId = crypto.randomUUID();
    const extractionId = crypto.randomUUID();
    const data = { extractionId, workspaceId, userId: crypto.randomUUID() };

    await db.transaction(async (tx) => {
      await tx.insert(workspaces).values({
        id: workspaceId,
        name: "Extraction test",
        slug: workspaceId,
      });
      await tx.insert(topics).values({
        id: topicId,
        workspaceId,
        name: "Documents",
        slug: "documents",
      });
      await tx
        .insert(folders)
        .values({ id: folderId, workspaceId, topicId, name: "Quotes" });
      await tx.insert(documents).values({
        id: documentId,
        workspaceId,
        topicId,
        folderId,
        filename: "quote.txt",
        filepath: "quote.txt",
        fileHash: "fixture",
      });
      await tx.insert(extractions).values({ id: extractionId, documentId });
      await enqueueExtractions(boss, tx, [{ id: extractionId, data }]);
    });

    await db.transaction((tx) => softDeleteFolderCascade(tx, folderId));
    const [job] = await boss.fetch<ExtractionJob>(EXTRACTION_QUEUE);
    assert.equal(job?.id, extractionId);
    await processExtraction(boss, {
      ...job,
      signal: new AbortController().signal,
    });
    await boss.complete(EXTRACTION_QUEUE, job);

    await db.transaction((tx) => restoreFolderCascade(tx, folderId));
    const [restored] = await db
      .select()
      .from(extractions)
      .where(eq(extractions.id, extractionId));
    assert.equal(restored.deletedAt, null);
    assert.equal(restored.status, "failed");
    assert.match(restored.error ?? "", /run the extraction again/);

    const rerunId = crypto.randomUUID();
    const queued = await db.transaction((tx) =>
      enqueueExtractions(boss, tx, [{ id: rerunId, data }]),
    );
    assert.deepEqual(queued, [rerunId]);
  } finally {
    await boss.stop();
    await db.$client.end();
  }
});
