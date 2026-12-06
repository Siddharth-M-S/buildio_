import { createHash } from "node:crypto";

import { and, eq, isNull, sql } from "drizzle-orm";

import {
  type AgentChatContext,
  getAgentChatContext,
} from "@/lib/agents/chat-context";
import { db } from "@/lib/db";
import { agents } from "@/lib/db/schema/agents";
import { chatMessages } from "@/lib/db/schema/messages";
import { chatThreads } from "@/lib/db/schema/threads";

// Update the parent before its attachments so deploy and configuration edits
// serialize on the same row.
export async function touchAgentConfiguration(
  database: Pick<typeof db, "update">,
  agentId: string,
  workspaceId: string,
) {
  const [agent] = await database
    .update(agents)
    .set({ updatedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(agents.id, agentId),
        eq(agents.workspaceId, workspaceId),
        isNull(agents.deletedAt),
      ),
    )
    .returning({ id: agents.id });
  return Boolean(agent);
}

// Keep the exact timestamp so a run cannot qualify after an edit or undeploy,
// even when the edited values were later restored.
export function getAgentConfigHash(context: AgentChatContext): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        context.configUpdatedAt,
        context.name,
        context.instructions,
        [...context.topicRevisions].sort(),
        [...context.toolKeys].sort(),
      ]),
    )
    .digest("hex");
}

export async function getAgentDeployReadiness(
  agentId: string,
  workspaceId: string,
  database: Pick<typeof db, "select"> = db,
) {
  const context = await getAgentChatContext(agentId, workspaceId, database);
  if (!context) return null;

  const [playgroundRun] = await database
    .select({ id: chatMessages.id })
    .from(chatMessages)
    .innerJoin(chatThreads, eq(chatMessages.threadId, chatThreads.id))
    .where(
      and(
        eq(chatThreads.workspaceId, workspaceId),
        eq(chatThreads.agentId, agentId),
        isNull(chatThreads.deletedAt),
        eq(chatMessages.role, "assistant"),
        eq(chatMessages.agentConfigHash, getAgentConfigHash(context)),
      ),
    )
    .limit(1);

  return {
    hasInstructions: Boolean(context.instructions.trim()),
    hasTopics: context.topicIds.length > 0,
    hasCurrentPlaygroundRun: Boolean(playgroundRun),
  };
}
