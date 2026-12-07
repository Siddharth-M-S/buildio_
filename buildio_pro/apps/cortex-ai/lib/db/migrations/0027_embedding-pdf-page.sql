ALTER TABLE "embeddings" ADD COLUMN "page" integer;--> statement-breakpoint

-- Runs left over from the browser-driven extractor have no durable job to resume.
UPDATE "extractions"
SET "status" = 'failed',
    "error" = 'This extraction was interrupted during the worker upgrade. Run the extraction again.',
    "updated_at" = now()
WHERE "status" IN ('pending', 'processing');
