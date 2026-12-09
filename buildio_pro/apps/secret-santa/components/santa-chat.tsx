"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { SANTA_CHAT_MESSAGE_LIMIT } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import { useMutation, useQuery } from "convex/react";
import { CheckIcon, MessageCircleIcon } from "lucide-react";
import { type SubmitEvent, useId, useRef, useState } from "react";

import {
  type ChatProps,
  type ChatView,
  ChatHistory,
  chatError,
} from "./santa-chat-history";

const chatTabs = [
  { value: "mySanta", label: "My Secret Santa" },
  { value: "myMatch", label: "My Recipient" },
] as const;

function UnreadBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (!count) return null;
  return (
    <>
      <Badge aria-hidden="true" className={className}>
        {count > 99 ? "99+" : count}
      </Badge>
      <span className="sr-only">{count} unread</span>
    </>
  );
}

export function SantaChat({
  recipientName,
  ...props
}: ChatProps & { recipientName: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ChatView>("mySanta");
  const [drafts, setDrafts] = useState({ mySanta: "", myMatch: "" });
  const draft = drafts[view];
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const composing = useRef(false);
  const shortcutHintId = useId();
  const sendMessage = useMutation(api.santaChat.sendMessage);
  const unread = useQuery(api.santaChat.getUnread, props);
  const santaUnread = unread?.mySanta.count ?? 0;
  const matchUnread = unread?.myMatch.count ?? 0;
  const activeUnread = unread?.[view];

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await sendMessage({ ...props, message: draft, view });
      setDrafts((current) => ({ ...current, [view]: "" }));
    } catch (error) {
      setError(chatError(error, "Could not send your message. Try again."));
    } finally {
      setSending(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setView(matchUnread && !santaUnread ? "myMatch" : "mySanta");
        }
        composing.current = false;
        setOpen(nextOpen);
      }}
    >
      <SheetTrigger
        ref={trigger}
        render={
          <Button
            size="sm"
            className="relative h-9 lg:fixed lg:right-[max(1rem,env(safe-area-inset-right))] lg:bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:z-40 lg:rounded-full lg:shadow-lg"
          />
        }
      >
        <MessageCircleIcon aria-hidden="true" />
        Santa chat
        <UnreadBadge
          count={santaUnread + matchUnread}
          className="absolute -top-2 -right-2 min-w-5 border-2 border-primary bg-primary-foreground px-1 py-0 text-primary tabular-nums"
        />
      </SheetTrigger>
      <SheetContent
        finalFocus={trigger}
        className="w-full gap-0 pb-[env(safe-area-inset-bottom)] sm:max-w-md"
      >
        <SheetTitle className="p-4 pr-12">Santa chat</SheetTitle>
        {open && (
          <Tabs
            value={view}
            onValueChange={(nextView) => {
              if (
                !sending &&
                (nextView === "mySanta" || nextView === "myMatch")
              ) {
                setError("");
                composing.current = false;
                setView(nextView);
              }
            }}
            className="min-h-0 flex-1 gap-0"
          >
            <TabsList
              className="mx-4 mb-3 grid w-auto grid-cols-2 gap-1 group-data-[orientation=horizontal]/tabs:h-auto"
              aria-label="Conversations"
            >
              {chatTabs.map(({ value, label }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  disabled={sending}
                  className="group/chat-tab h-auto min-h-10 whitespace-normal data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
                >
                  <CheckIcon
                    aria-hidden="true"
                    className="hidden group-data-active/chat-tab:block"
                  />
                  <span>{label}</span>
                  <UnreadBadge
                    count={unread?.[value].count ?? 0}
                    className="min-w-5 px-1 py-0 tabular-nums group-data-active/chat-tab:bg-primary-foreground group-data-active/chat-tab:text-primary"
                  />
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent
              key={view}
              value={view}
              className="flex min-h-0 flex-col"
            >
              <p className="px-4 pb-3 text-sm wrap-anywhere">
                Messaging
                <strong>
                  {view === "mySanta" ? "your Secret Santa" : recipientName}
                </strong>
              </p>
              <ChatHistory
                {...props}
                view={view}
                unreadThrough={
                  activeUnread?.count ? activeUnread.latest : undefined
                }
              />
              <form className="shrink-0 space-y-2 border-t p-4" onSubmit={send}>
                <Textarea
                  aria-label={
                    view === "mySanta"
                      ? "Message to your Secret Santa"
                      : "Message to your recipient"
                  }
                  aria-describedby={shortcutHintId}
                  enterKeyHint="send"
                  placeholder="Write a message…"
                  value={draft}
                  maxLength={SANTA_CHAT_MESSAGE_LIMIT}
                  readOnly={sending}
                  onChange={(event) => {
                    const text = event.target.value;
                    setDrafts((current) => ({ ...current, [view]: text }));
                  }}
                  onCompositionStart={() => {
                    composing.current = true;
                  }}
                  onCompositionEnd={() => {
                    composing.current = false;
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key !== "Enter" ||
                      event.shiftKey ||
                      composing.current ||
                      event.nativeEvent.isComposing
                    )
                      return;
                    event.preventDefault();
                    if (!event.repeat)
                      event.currentTarget.form?.requestSubmit();
                  }}
                  className="max-h-[25dvh] resize-none"
                />
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    id={shortcutHintId}
                    className="text-xs text-muted-foreground"
                  >
                    Enter to send · Shift+Enter for a new line
                  </p>
                  <Button disabled={sending || !draft.trim()} type="submit">
                    {sending ? "Sending…" : "Send"}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}
