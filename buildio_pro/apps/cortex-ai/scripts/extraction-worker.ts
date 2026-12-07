import { register } from "node:module";

import { config } from "dotenv";

import type { ExtractionJob } from "@/lib/extraction/queue";

config({ path: [".env.local", ".env"], quiet: true });

// Next.js resolves this marker away in server builds. Apply the same
// resolution only to the storage module when running this Node entrypoint.
register("./extraction-worker-loader.mjs", import.meta.url);

const { db } = await import("@/lib/db");
const {
  EXTRACTION_QUEUE,
  EXTRACTION_FAILURE_QUEUE,
  getExtractionQueue,
} = await import("@/lib/extraction/queue");
const { processExtraction, recordExtractionFailure } = await import(
  "@/lib/extraction/process-extraction"
);
const boss = await getExtractionQueue(true);
const concurrency = 3;

try {
  await boss.work<ExtractionJob>(
    EXTRACTION_QUEUE,
    { localConcurrency: concurrency, groupConcurrency: concurrency },
    async ([job]) => processExtraction(boss, job),
  );
  await boss.work<ExtractionJob, void, { includeMetadata: true }>(
    EXTRACTION_FAILURE_QUEUE,
    { includeMetadata: true },
    async ([job]) => recordExtractionFailure(boss, job),
  );
} catch (error) {
  await boss.stop();
  await db.$client.end();
  throw error;
}

console.log(`[extraction worker] Ready (concurrency ${concurrency})`);

function shutdown() {
  void boss
    .stop({ graceful: true, timeout: 25_000 })
    .finally(() => db.$client.end())
    .catch((error) => {
      console.error("[extraction worker] Shutdown failed", error);
      process.exitCode = 1;
    });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
