import { randomUUID } from "node:crypto";

import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema/documents";
import { extractions } from "@/lib/db/schema/extractions";
import { enqueueExtractions, getExtractionQueue } from "@/lib/extraction/queue";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspaces";

type Params = { params: Promise<{ id: string }> };

/** Queue a new run after the previous job finishes. */
export async function POST(_request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const workspace = await getActiveWorkspace(user.id);
    if (!workspace)
      return NextResponse.json(
        { error: "No active workspace" },
        { status: 400 },
      );
    const { id } = await params;

    return await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ id: extractions.id })
        .from(extractions)
        .innerJoin(documents, eq(extractions.documentId, documents.id))
        .where(
          and(
            eq(extractions.id, id),
            eq(documents.workspaceId, workspace.id),
            isNull(extractions.deletedAt),
            isNull(documents.deletedAt),
          ),
        )
        .for("update", { of: extractions });
      if (!row)
        return NextResponse.json(
          { error: "Extraction not found" },
          { status: 404 },
        );

      const boss = await getExtractionQueue();
      const queued = await enqueueExtractions(boss, tx, [
        {
          id: randomUUID(),
          data: { extractionId: id, userId: user.id, workspaceId: workspace.id },
        },
      ]);
      if (!queued?.length)
        return NextResponse.json(
          { error: "Extraction is already queued or running" },
          { status: 409 },
        );

      const [extraction] = await tx
        .update(extractions)
        .set({ status: "pending", error: null })
        .where(eq(extractions.id, id))
        .returning();

      return NextResponse.json({ extraction, ingestion: null }, { status: 202 });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
