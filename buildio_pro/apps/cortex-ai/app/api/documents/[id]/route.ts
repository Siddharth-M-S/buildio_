import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";

import { recordDocumentAudit } from "@/lib/audit/document-audit";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema/documents";
import { extractions } from "@/lib/db/schema/extractions";
import { topics } from "@/lib/db/schema/topics";
import { softDeleteDocumentChildren } from "@/lib/documents/document-cascade";
import { getCurrentUser } from "@/lib/session";
import { getDocumentObject } from "@/lib/storage/s3";
import { getActiveWorkspace } from "@/lib/workspaces";

type Params = { params: Promise<{ id: string }> };

const ACTIVE_JOB_STATUSES = ["pending", "processing"] as const;

export async function GET(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const workspace = await getActiveWorkspace(user.id);
  if (!workspace)
    return NextResponse.json({ error: "No active workspace" }, { status: 400 });
  const { id } = await params;

  try {
    const [document] = await db
      .select({ filename: documents.filename, filepath: documents.filepath })
      .from(documents)
      .leftJoin(topics, eq(documents.topicId, topics.id))
      .where(
        and(
          eq(documents.id, id),
          eq(documents.workspaceId, workspace.id),
          isNull(documents.deletedAt),
          or(
            isNull(documents.topicId),
            and(eq(topics.workspaceId, workspace.id), isNull(topics.deletedAt)),
          ),
        ),
      )
      .limit(1);
    if (!document)
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );

    const requestedPage = Number(new URL(request.url).searchParams.get("page"));
    const inlinePdf =
      document.filename.toLowerCase().endsWith(".pdf") &&
      Number.isSafeInteger(requestedPage) &&
      requestedPage > 0;
    const cacheHeaders = { "Cache-Control": "private, no-store" };
    const legacyUrl = URL.parse(document.filepath);
    if (legacyUrl?.protocol === "https:" || legacyUrl?.protocol === "http:") {
      if (inlinePdf) legacyUrl.hash = `page=${requestedPage}`;
      return NextResponse.redirect(legacyUrl, { headers: cacheHeaders });
    }
    if (!document.filepath.startsWith(`documents/${workspace.id}/`)) {
      return NextResponse.json(
        { error: "Document file not found" },
        { status: 404 },
      );
    }

    const bytes = await getDocumentObject(document.filepath);
    const filename = encodeURIComponent(document.filename).replace(
      /['()*]/g,
      (character) => `%${character.charCodeAt(0).toString(16)}`,
    );
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...cacheHeaders,
        "Content-Type": inlinePdf
          ? "application/pdf"
          : "application/octet-stream",
        "Content-Disposition": `${inlinePdf ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to open document file", error);
    return NextResponse.json(
      { error: "Could not open document" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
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

    const [running] = await db
      .select({ id: extractions.id })
      .from(extractions)
      .where(
        and(
          eq(extractions.documentId, id),
          inArray(extractions.status, [...ACTIVE_JOB_STATUSES]),
          isNull(extractions.deletedAt),
        ),
      )
      .limit(1);
    if (running)
      return NextResponse.json(
        { error: "An extraction is running for this document" },
        { status: 409 },
      );

    // H5: soft delete the document and cascade to its extractions,
    // resources, and embeddings — one batch tag for a clean restore (H6)
    const batchId = crypto.randomUUID();
    const document = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(documents)
        .set({ deletedAt: new Date(), deletedBatchId: batchId })
        .where(
          and(
            eq(documents.id, id),
            eq(documents.workspaceId, workspace.id),
            isNull(documents.deletedAt),
          ),
        )
        .returning({ id: documents.id });
      if (!row) return null;
      await softDeleteDocumentChildren(tx, [id], batchId);
      return row;
    });
    if (!document)
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );

    // F6: audit the soft delete
    void recordDocumentAudit({
      userId: user.id,
      workspaceId: workspace.id,
      action: "delete",
      documentIds: [id],
      status: "deleted",
    }).catch(console.error);

    return NextResponse.json({ success: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
