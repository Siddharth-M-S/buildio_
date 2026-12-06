import { NextResponse } from "next/server";
import { z } from "zod";

import { ConnectorToolError } from "@/lib/connectors/query/contract";
import {
  previewConnectorTool,
  saveConnectorToolRevision,
} from "@/lib/connectors/query/saved-tools";
import {
  draftConnectorTool,
  listConnectorTools,
} from "@/lib/connectors/query/tool-editor";
import { getCurrentUser } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };
const actions = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("draft"),
    prompt: z.string().trim().min(1).max(2000),
    relationshipIds: z.array(z.string().regex(/^\d{1,10}$/)).max(100),
    selection: z
      .array(
        z.strictObject({
          tableId: z.uuid(),
          columns: z.array(z.string().min(1).max(63)).min(1).max(100),
        }),
      )
      .min(1)
      .max(12)
      .refine(
        (tables) =>
          new Set(tables.map(({ tableId }) => tableId)).size === tables.length,
      ),
  }),
  z.strictObject({
    action: z.literal("preview"),
    definition: z.unknown(),
    arguments: z.unknown(),
  }),
  z.strictObject({
    action: z.literal("save"),
    definition: z.unknown(),
    arguments: z.unknown(),
    toolId: z.uuid().optional(),
  }),
]);
const noStore = { "Cache-Control": "no-store" };
const status = {
  forbidden: 403,
  invalid_definition: 400,
  invalid_arguments: 400,
  unavailable: 404,
  timed_out: 504,
  execution_failed: 502,
};

function toolError(error: unknown) {
  return error instanceof ConnectorToolError
    ? NextResponse.json(
        { error: error.message },
        { status: status[error.code], headers: noStore },
      )
    : NextResponse.json(
        { error: "Unable to process the connector tool." },
        { status: 500, headers: noStore },
      );
}

export async function GET(request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const input = z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .safeParse(new URL(request.url).searchParams.get("page") ?? 1);
    if (!input.success)
      return NextResponse.json({ error: "Invalid page." }, { status: 400 });
    const tools = await listConnectorTools(
      { userId: user.id, connectionId: (await params).id },
      input.data,
    );
    return NextResponse.json(tools, { headers: noStore });
  } catch (error) {
    return toolError(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = actions.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return NextResponse.json(
        { error: "Invalid tool request." },
        { status: 400 },
      );
    const owner = { userId: user.id, connectionId: (await params).id };
    const input = parsed.data;
    if (input.action === "draft")
      return NextResponse.json(
        await draftConnectorTool({ ...owner, ...input }, request.signal),
        { headers: noStore },
      );
    if (input.action === "preview")
      return NextResponse.json(
        { result: await previewConnectorTool({ ...owner, ...input }) },
        { headers: noStore },
      );
    return NextResponse.json(
      await saveConnectorToolRevision({
        ...owner,
        toolId: input.toolId,
        definition: input.definition,
        test: { arguments: input.arguments },
      }),
      { status: 201, headers: noStore },
    );
  } catch (error) {
    return toolError(error);
  }
}
