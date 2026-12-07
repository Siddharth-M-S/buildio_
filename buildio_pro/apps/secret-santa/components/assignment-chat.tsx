"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import { useMutation, useQuery } from "convex/react";
import { MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";

type ChatRole = "santa" | "recipient";

type AssignmentChatProps = Readonly<{
  roomCode: string;
  userToken: string;
  drawnAt: number;
  recipientName: string;
}>;

export function AssignmentChat({
  roomCode,
  userToken,
  drawnAt,
  recipientName,
}: AssignmentChatProps) {
  const [role, setRole] = useState<ChatRole>("santa");
  const [lastRead, setLastRead] = useState<Partial<Record<ChatRole, string>>>({});
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  const santaMessages = useQuery(api.santaChat.list, {
    roomCode,
    userToken,
    role: "santa",
    drawnAt,
  });
  const recipientMessages = useQuery(api.santaChat.list, {
    roomCode,
    userToken,
    role: "recipient",
    drawnAt,
  });
  const sendMessage = useMutation(api.santaChat.send);
  const messages = role === "santa" ? santaMessages : recipientMessages;
  const latestIncoming = {
    santa: santaMessages?.filter((message) => !message.mine).slice(-1)[0]?.id,
    recipient: recipientMessages?.filter((message) => !message.mine).slice(-1)[0]?.id,
  };
  const hasUnread = (tab: ChatRole) =>
    tab !== role && Boolean(latestIncoming[tab] && latestIncoming[tab] !== lastRead[tab]);
  const conversationName = role === "santa" ? recipientName : "your Secret Santa";

  useEffect(() => {
    const panel = messagesRef.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || sending) return;

    setSending(true);
    setError(null);
    try {
      await sendMessage({ roomCode, userToken, role, drawnAt, text: message });
      setText("");
    } catch {
      setError("Your message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Tabs
      value={role}
      onValueChange={(value) => {
        if (sending || (value !== "santa" && value !== "recipient")) return;
        setLastRead((previous) => ({ ...previous, [role]: latestIncoming[role] }));
        setRole(value);
        setText("");
        setError(null);
      }}
      className="gap-0 overflow-hidden rounded-xl border bg-card shadow-sm"
    >
      <header className="border-b p-4">
        <h2 className="flex items-center gap-2 font-semibold text-primary">
          <MessageCircle className="size-4" aria-hidden="true" />
          Private messages
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open My Secret Santa for messages from the person who drew your name.
        </p>
        <TabsList
          className="mt-4 grid w-full grid-cols-2"
          aria-label="Assignment conversations"
        >
          <TabsTrigger value="santa" disabled={sending}>
            My recipient
            {hasUnread("santa") && <UnreadIndicator />}
          </TabsTrigger>
          <TabsTrigger value="recipient" disabled={sending}>
            My Secret Santa
            {hasUnread("recipient") && <UnreadIndicator />}
          </TabsTrigger>
        </TabsList>
      </header>

      <TabsContent value={role}>
        <p className="px-4 pt-3 text-sm font-medium">Chat with {conversationName}</p>
        <div
          ref={messagesRef}
          className="flex h-72 flex-col overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages === undefined ? (
            <p className="m-auto text-sm text-muted-foreground">
              Loading messages…
            </p>
          ) : messages.length === 0 ? (
            <p className="m-auto max-w-xs text-center text-sm text-muted-foreground">
              No messages yet. Say hello to start this conversation.
            </p>
          ) : (
            <div className="mt-auto space-y-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                      message.mine
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm bg-muted"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {message.text}
                    </p>
                    <time
                      className={`mt-1 block text-right text-[10px] ${
                        message.mine
                          ? "text-primary-foreground/70"
                          : "text-muted-foreground"
                      }`}
                      dateTime={new Date(message.createdAt).toISOString()}
                    >
                      {new Intl.DateTimeFormat(undefined, {
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(message.createdAt)}
                    </time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="border-t p-3">
          {error && (
            <p className="mb-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <Textarea
              disabled={sending}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write a message…"
              aria-label={`Message to ${conversationName}`}
              maxLength={1000}
              rows={2}
              className="max-h-28 min-h-10 resize-none"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={!text.trim() || sending}
            >
              <Send className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </TabsContent>
    </Tabs>
  );
}

function UnreadIndicator() {
  return (
    <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
      New
    </span>
  );
}
