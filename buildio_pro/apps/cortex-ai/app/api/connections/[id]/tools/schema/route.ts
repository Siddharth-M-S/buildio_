import { NextResponse } from "next/server";

import { ConnectorToolError } from "@/lib/connectors/query/contract";
import { loadToolSchema } from "@/lib/connectors/query/tool-editor-schema";
import { getCurrentUser } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const schema = await loadToolSchema({
      userId: user.id,
      connectionId: (await params).id,
    });
    return NextResponse.json(schema, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const known = error instanceof ConnectorToolError;
    return NextResponse.json(
      { error: known ? error.message : "Unable to load the tool schema." },
      { status: known && error.code === "forbidden" ? 403 : 502 },
    );
  }
}
