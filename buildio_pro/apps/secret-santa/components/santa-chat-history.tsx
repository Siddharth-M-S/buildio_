"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { santaChatReactions } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
import { Button } from "@workspace/ui/components/button";
import { useMutation, usePaginatedQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useRef, useState } from "react";

export type ChatProps = {
  roomCode: string;
  userToken: string;
  assignmentId: Id<"santa_room_assignments">;
};

type ChatReaction = (typeof santaChatReactions)[number];
export type ChatView = "mySanta" | "myMatch";

const PAGE_SIZE = 20;
const reactionLabels: Record<ChatReaction, string> = {
  "👍": "Thumbs up",
  "❤️": "Heart",
  "👀": "Eyes",
  "🎁": "Gift",
};

export function chatError(error: unknown, fallback: string) {
  return error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : fallback;
}

export function ChatHistory({ view, ...args }: ChatProps & { view: ChatView }) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.santaChat.listMessages,
    { ...args, view },
    { initialNumItems: PAGE_SIZE },
  );
  const setReaction = useMutation(api.santaChat.setReaction);
  const scroller = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [reacting, setReacting] = useState(false);
  const [error, setError] = useState("");
  const latestId = results[0]?.id;

  useEffect(() => {
    const pane = scroller.current;
    if (latestId && pane && following.current) {
      pane.scrollTop = pane.scrollHeight;
    }
  }, [latestId]);

  async function react(
    messageId: Id<"santa_room_messages">,
    reaction: ChatReaction | null,
  ) {
    if (reacting) return;
    setReacting(true);
    setError("");
    try {
      await setReaction({ ...args, messageId, reaction });
    } catch (error) {
      setError(chatError(error, "Could not update your reaction. Try again."));
    } finally {
      setReacting(false);
    }
  }

  return (
    <>
      <div
        ref={scroller}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-4"
        onScroll={(event) => {
          const pane = event.currentTarget;
          following.current =
            pane.scrollHeight - pane.scrollTop - pane.clientHeight < 48;
        }}
        aria-label="Chat history"
        role="region"
        tabIndex={0}
      >
        {status === "LoadingFirstPage" && (
          <p className="text-sm text-muted-foreground" role="status">
            Loading messages…
          </p>
        )}
        {status === "Exhausted" && results.length === 0 && (
          <p className="text-sm text-muted-foreground">No messages yet.</p>
        )}
        {(status === "CanLoadMore" || status === "LoadingMore") && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            aria-disabled={status === "LoadingMore"}
            onClick={() => {
              if (status === "CanLoadMore") loadMore(PAGE_SIZE);
            }}
          >
            {status === "LoadingMore" ? "Loading…" : "Load older messages"}
          </Button>
        )}
        <ol className="space-y-3">
          {[...results].reverse().map((message) => (
            <li key={message.id} className="rounded-xl border bg-muted/40 p-3">
              <p className="text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">
                {message.text}
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                <time
                  className="text-xs text-muted-foreground"
                  dateTime={new Date(message.createdAt).toISOString()}
                >
                  {new Date(message.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
                {view === "myMatch" ? (
                  <div className="flex flex-wrap gap-1">
                    {santaChatReactions.map((reaction) => {
                      const selected = message.reaction === reaction;
                      return (
                        <Button
                          key={reaction}
                          type="button"
                          variant={selected ? "secondary" : "ghost"}
                          size="icon"
                          aria-label={`React with ${reactionLabels[reaction]}`}
                          aria-pressed={selected}
                          aria-disabled={reacting}
                          onClick={() =>
                            void react(message.id, selected ? null : reaction)
                          }
                        >
                          <span aria-hidden="true">{reaction}</span>
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  message.reaction && (
                    <span
                      className="rounded-full bg-background px-2 py-1 text-sm"
                      aria-label={`Your Secret Santa reacted with ${reactionLabels[message.reaction]}`}
                      role="img"
                    >
                      {message.reaction}
                    </span>
                  )
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {error && (
        <p role="alert" className="px-4 text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
