import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  toUIMessageStream,
  type TextStreamPart,
  type ToolSet,
  type UIMessage,
} from "ai";

import type { ChatDocumentSource, ChatMessageMetadata } from "@/api/chat/types";
import type { AgentChatContext } from "@/lib/agents/chat-context";
import { getAgentConfigHash } from "@/lib/agents/deploy-readiness";
import { addDocumentSources, getCitedSources } from "@/lib/agents/grounding";
import { GUARDRAIL_REFUSAL } from "@/lib/chat/guardrail";
import { getMessageText, persistAssistantMessage } from "@/lib/chat/messages";
import { touchThread } from "@/lib/chat/threads";

export function buildRefusalStream(messageId: string) {
  return createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({ type: "start", messageId });
      writer.write({ type: "text-start", id: messageId });
      writer.write({
        type: "text-delta",
        id: messageId,
        delta: GUARDRAIL_REFUSAL,
      });
      writer.write({ type: "text-end", id: messageId });
      writer.write({ type: "finish", finishReason: "content-filter" });
    },
  });
}

export function createChatStreamResponse<TOOLS extends ToolSet>({
  stream,
  messages,
  sources = [],
  agentContext,
  userQuery,
  thread,
  userId,
  workspaceId,
}: {
  stream: ReadableStream<TextStreamPart<TOOLS>>;
  messages: UIMessage<ChatMessageMetadata>[];
  sources?: ChatDocumentSource[];
  agentContext: AgentChatContext | null;
  userQuery: string;
  thread: { id: string; agentId: string | null } | null;
  userId: string;
  workspaceId: string;
}) {
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: sources.length ? addDocumentSources(stream, sources) : stream,
      sendSources: sources.length > 0,
      originalMessages: messages,
      generateMessageId: generateId,
      messageMetadata: agentContext
        ? ({ part }) =>
            part.type === "start"
              ? { createdAt: new Date().toISOString() }
              : undefined
        : undefined,
      onEnd: async ({ finishReason, outcome, responseMessage }) => {
        if (!thread) return;
        const content = getMessageText(responseMessage);
        if (!content) return;
        try {
          const completed =
            outcome.status === "completed" && finishReason === "stop";
          await persistAssistantMessage(
            thread.id,
            responseMessage.id,
            content,
            {
              sources: completed
                ? getCitedSources(content, sources)
                : undefined,
              agentConfigHash:
                completed && userQuery && thread.agentId && agentContext
                  ? getAgentConfigHash(agentContext)
                  : undefined,
            },
          );
          await touchThread({ threadId: thread.id, userId, workspaceId });
        } catch (error) {
          console.error("Failed to persist assistant message", error);
        }
      },
    }),
  });
}
