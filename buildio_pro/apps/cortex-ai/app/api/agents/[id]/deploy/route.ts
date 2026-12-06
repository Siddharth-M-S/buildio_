import { and, eq, isNull, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { getAgentDeployReadiness } from "@/lib/agents/deploy-readiness";
import { db } from "@/lib/db";
import { agents } from "@/lib/db/schema/agents";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspaces";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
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
    const activeAgent = and(
      eq(agents.id, id),
      eq(agents.workspaceId, workspace.id),
      isNull(agents.deletedAt),
    );

    return await db.transaction(async (tx) => {
      const [agent] = await tx
        .select({ status: agents.status })
        .from(agents)
        .where(activeAgent)
        .for("update");
      if (!agent)
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      if (agent.status === "deployed")
        return NextResponse.json(
          { error: "Agent is already deployed" },
          { status: 409 },
        );

      const readiness = await getAgentDeployReadiness(id, workspace.id, tx);
      if (!readiness)
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      if (!readiness.hasTopics)
        return NextResponse.json(
          { error: "Attach at least one topic before deploying" },
          { status: 400 },
        );
      if (!readiness.hasInstructions)
        return NextResponse.json(
          { error: "Add instructions before deploying" },
          { status: 400 },
        );
      if (!readiness.hasCurrentPlaygroundRun)
        return NextResponse.json(
          {
            error:
              "Run a successful playground test with the current setup before deploying",
          },
          { status: 400 },
        );

      const [updatedAgent] = await tx
        .update(agents)
        .set({ status: "deployed", lastDeployedAt: sql`now()` })
        .where(activeAgent)
        .returning();
      return NextResponse.json({ agent: updatedAgent });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
