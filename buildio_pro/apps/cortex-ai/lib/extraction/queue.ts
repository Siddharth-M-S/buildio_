import { sql } from "drizzle-orm";
import { fromDrizzle, PgBoss } from "pg-boss";

import type { db } from "@/lib/db";

export const EXTRACTION_QUEUE = "cortex-extraction";
export const EXTRACTION_FAILURE_QUEUE = "cortex-extraction-failure";
const EXTRACTION_GROUP = "cortex-extraction-workers";
const JOB_RETENTION_SECONDS = 30 * 24 * 60 * 60;

export type ExtractionJob = {
  extractionId: string;
  userId: string;
  workspaceId: string;
};

export type ExtractionTransaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

let queue: Promise<PgBoss> | undefined;

export function getExtractionQueue(worker = false) {
  queue ??= startQueue(worker).catch((error) => {
    queue = undefined;
    throw error;
  });
  return queue;
}

async function startQueue(worker: boolean) {
  const boss = new PgBoss({
    connectionString: process.env.DATABASE_URL,
    supervise: worker,
    schedule: false,
  });
  boss.on("error", (error) => console.error("[extraction queue]", error));

  try {
    await boss.start();
    await boss.createQueue(EXTRACTION_FAILURE_QUEUE);
    await boss.createQueue(EXTRACTION_QUEUE, {
      policy: "exclusive",
      retryLimit: 2,
      retryDelay: 15,
      retryBackoff: true,
      heartbeatSeconds: 60,
      expireInSeconds: 900,
      retentionSeconds: JOB_RETENTION_SECONDS,
      deleteAfterSeconds: JOB_RETENTION_SECONDS,
      deadLetter: EXTRACTION_FAILURE_QUEUE,
    });
    return boss;
  } catch (error) {
    await boss.stop().catch(console.error);
    throw error;
  }
}

export function enqueueExtractions(
  boss: PgBoss,
  tx: ExtractionTransaction,
  jobs: { id: string; data: ExtractionJob }[],
) {
  return boss.insert(
    EXTRACTION_QUEUE,
    jobs.map((job) => ({
      ...job,
      singletonKey: job.data.extractionId,
      group: { id: EXTRACTION_GROUP },
    })),
    { db: fromDrizzle(tx, sql), returnId: true },
  );
}
