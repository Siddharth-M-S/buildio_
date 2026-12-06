"use client";

import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@workspace/ui/components/message-scroller";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useCallback, useMemo } from "react";

import { agentKeys } from "@/api/agents/query";
import { chatKeys } from "@/api/chat/query";
import type { ChatMessageMetadata, ChatMessageRecord } from "@/api/chat/types";
import { endpoints } from "@/api/endpoints";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatMessage } from "@/components/chat/chat-message";
import { MessageFeedback } from "@/components/chat/message-feedback";
import { toDocumentSourcePart } from "@/lib/agents/grounding";

function toUIMessages(
  records: ChatMessageRecord[],
): UIMessage<ChatMessageMetadata>[] {
  return records.map((record) => ({
    id: record.id,
    role: record.role,
    metadata: { createdAt: record.createdAt },
    parts: [
      { type: "text", text: record.content },
      ...(record.sources ?? []).map(toDocumentSourcePart),
    ],
  }));
}

export function AgentPlaygroundChat({
  agentId,
  threadId,
  initialMessages,
}: {
  agentId: string;
  threadId: string;
  initialMessages: ChatMessageRecord[];
}) {
  const queryClient = useQueryClient();
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `/api${endpoints.chat.stream}`,
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { messages, threadId },
        }),
      }),
    [threadId],
  );

  const onFinish = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: chatKeys.thread(threadId) });
    void queryClient.invalidateQueries({ queryKey: agentKeys.detail(agentId) });
  }, [agentId, queryClient, threadId]);

  const { messages, sendMessage, status, stop, error } = useChat<
    UIMessage<ChatMessageMetadata>
  >({
    id: threadId,
    messages: toUIMessages(initialMessages),
    transport,
    onFinish,
  });

  const isStreaming = status === "submitted" || status === "streaming";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <MessageScrollerProvider autoScroll defaultScrollPosition="last-anchor">
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent className="gap-4 p-4">
              {messages.length === 0 && (
                <p className="m-auto text-sm text-muted-foreground">
                  Send a message to test this agent.
                </p>
              )}
              {messages.map((message) => {
                const sources = message.parts.filter(
                  (part) => part.type === "source-url",
                );
                return (
                  <div key={message.id}>
                    <ChatMessage message={message}>
                      {message.role === "assistant" && (
                        <MessageFeedback
                          threadId={threadId}
                          messageId={message.id}
                        />
                      )}
                    </ChatMessage>
                    {sources.length > 0 && (
                      <ul
                        aria-label="Sources"
                        className="mt-2 flex flex-wrap gap-2"
                      >
                        {sources.map((source) => (
                          <li
                            key={source.sourceId}
                            className="min-w-0 max-w-full"
                          >
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              title={source.title}
                              className="block truncate rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              {source.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {status === "submitted" && (
                <p role="status" className="text-xs text-muted-foreground">
                  Preparing reply…
                </p>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-destructive">
          The playground could not complete this reply. Try sending your message
          again.
        </p>
      )}
      <ChatComposer
        isStreaming={isStreaming}
        onSend={(text) =>
          sendMessage({
            text,
            metadata: { createdAt: new Date().toISOString() },
          })
        }
        onStop={stop}
      />
    </div>
  );
}
