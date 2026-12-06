"use client";

import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { useEffect, useRef } from "react";

import type { AgentTopic } from "@/api/agents/types";
import { useChatThread, useCreateOrGetEmptyThread } from "@/api/chat/query";
import { AgentPlaygroundChat } from "@/components/agents/agent-playground-chat";
import { AppBreadcrumb } from "@/components/app-breadcrumb";

export function AgentPlayground({
  agentId,
  agentName,
  topics,
}: {
  agentId: string;
  agentName: string;
  topics: AgentTopic[];
}) {
  const {
    mutate: prepareThread,
    data: prepared,
    isError: prepareError,
  } = useCreateOrGetEmptyThread();
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    prepareThread(agentId);
  }, [agentId, prepareThread]);

  const threadId = prepared?.thread.id;
  const {
    data: thread,
    isError: threadError,
    refetch: refetchThread,
  } = useChatThread(threadId ?? "");

  return (
    <>
      <AppBreadcrumb
        segments={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Agent", href: "/dashboard/agent/builder" },
          { label: agentName, href: `/dashboard/agent/${agentId}` },
          { label: "Playground" },
        ]}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <h1 className="text-sm font-medium">{agentName} · Playground</h1>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={
              <Link href={`/dashboard/agent/${agentId}`}>Back to agent</Link>
            }
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <aside
            aria-labelledby="playground-topics"
            className="max-h-32 overflow-y-auto border-b bg-muted/30 px-4 py-3 lg:order-last lg:max-h-none lg:w-56 lg:shrink-0 lg:border-b-0 lg:border-l"
          >
            <h2 id="playground-topics" className="text-sm font-medium">
              Attached topics
            </h2>
            {topics.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-2 lg:flex-col">
                {topics.map((topic) => (
                  <li
                    key={topic.id}
                    className="text-sm break-words text-muted-foreground"
                  >
                    {topic.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                No topics attached.
              </p>
            )}
          </aside>
          {threadId && thread ? (
            <AgentPlaygroundChat
              key={threadId}
              agentId={agentId}
              threadId={threadId}
              initialMessages={thread.messages}
            />
          ) : (
            <div className="m-auto p-4 text-center text-sm text-muted-foreground">
              {prepareError || threadError ? (
                <>
                  <p role="alert">Could not load the playground.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      if (threadError) void refetchThread();
                      else prepareThread(agentId);
                    }}
                  >
                    Retry
                  </Button>
                </>
              ) : (
                <p role="status">Preparing playground…</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
