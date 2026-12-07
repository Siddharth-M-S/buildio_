"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { santaChatReactions } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
import {
  Bubble,
  BubbleContent,
  BubbleReactions,
} from "@workspace/ui/components/bubble";
import { Button } from "@workspace/ui/components/button";
import {
  Message,
  MessageContent,
  MessageFooter,
} from "@workspace/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@workspace/ui/components/message-scroller";
import { useMutation, usePaginatedQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useState } from "react";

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

export function ChatHistory({
  roomCode,
  userToken,
  assignmentId,
  view,
  unreadThrough,
}: ChatProps & { view: ChatView; unreadThrough?: number }) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.santaChat.listMessages,
    { roomCode, userToken, assignmentId, view },
    { initialNumItems: PAGE_SIZE },
  );
  const markRead = useMutation(api.santaChat.markRead);
  const setReaction = useMutation(api.santaChat.setReaction);
  const [reacting, setReacting] = useState(false);
  const [error, setError] = useState("");
  const loaded = status !== "LoadingFirstPage";
  const outgoing = view === "mySanta";

  useEffect(() => {
    if (!loaded || unreadThrough === undefined) return;

    const acknowledge = () => {
      if (document.visibilityState !== "visible") return;
      void markRead({
        roomCode,
        userToken,
        assignmentId,
        view,
        through: unreadThrough,
      }).catch(() => {
        // Leave the badge visible so opening the conversation again can retry.
      });
    };

    acknowledge();
    document.addEventListener("visibilitychange", acknowledge);
    return () => document.removeEventListener("visibilitychange", acknowledge);
  }, [
    assignmentId,
    loaded,
    markRead,
    roomCode,
    unreadThrough,
    userToken,
    view,
  ]);

  async function react(
    messageId: Id<"santa_room_messages">,
    reaction: ChatReaction | null,
  ) {
    if (reacting) return;
    setReacting(true);
    setError("");
    try {
      await setReaction({
        roomCode,
        userToken,
        assignmentId,
        messageId,
        reaction,
      });
    } catch (error) {
      setError(chatError(error, "Could not update your reaction. Try again."));
    } finally {
      setReacting(false);
    }
  }

  return (
    <>
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <div className="shrink-0 px-4 pb-2">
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
        </div>
      )}
      <MessageScrollerProvider
        autoScroll
        defaultScrollPosition="end"
        scrollEdgeThreshold={48}
      >
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport aria-label="Chat history">
            <MessageScrollerContent className="gap-4 px-4 pb-4">
              {!loaded && (
                <p className="text-sm text-muted-foreground" role="status">
                  Loading messages…
                </p>
              )}
              {loaded && results.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No messages yet.
                </p>
              )}
              {[...results].reverse().map((message) => {
                const date = new Date(message.createdAt);
                const shownReaction = outgoing ? message.reaction : undefined;
                return (
                  <MessageScrollerItem key={message.id} messageId={message.id}>
                    <Message align={outgoing ? "end" : "start"}>
                      <MessageContent className="gap-1">
                        <Bubble
                          variant={outgoing ? "tinted" : "secondary"}
                          className={shownReaction ? "mb-3" : undefined}
                        >
                          <BubbleContent className="wrap-anywhere whitespace-pre-wrap">
                            {message.text}
                          </BubbleContent>
                          {shownReaction && (
                            <BubbleReactions
                              aria-label={`Your Secret Santa reacted with ${reactionLabels[shownReaction]}`}
                              role="img"
                            >
                              {shownReaction}
                            </BubbleReactions>
                          )}
                        </Bubble>
                        <MessageFooter>
                          <time dateTime={date.toISOString()}>
                            {date.toLocaleString(undefined, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </time>
                        </MessageFooter>
                        {!outgoing && (
                          <div className="flex flex-wrap gap-1">
                            {santaChatReactions.map((reaction) => {
                              const selected = message.reaction === reaction;
                              return (
                                <Button
                                  key={reaction}
                                  type="button"
                                  variant={selected ? "outline" : "ghost"}
                                  size="icon-sm"
                                  aria-label={`React with ${reactionLabels[reaction]}`}
                                  aria-pressed={selected}
                                  aria-disabled={reacting}
                                  onClick={() =>
                                    void react(
                                      message.id,
                                      selected ? null : reaction,
                                    )
                                  }
                                >
                                  <span aria-hidden="true">{reaction}</span>
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                );
              })}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton aria-label="Jump to latest messages" />
        </MessageScroller>
      </MessageScrollerProvider>
      {error && (
        <p role="alert" className="px-4 text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
