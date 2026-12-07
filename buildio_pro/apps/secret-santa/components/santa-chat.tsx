"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { SANTA_CHAT_MESSAGE_LIMIT } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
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
import { useMutation } from "convex/react";
import { MessageCircleIcon } from "lucide-react";
import { type SubmitEvent, useRef, useState } from "react";

import {
  type ChatProps,
  type ChatView,
  ChatHistory,
  chatError,
} from "./santa-chat-history";

export function SantaChat({
  recipientName,
  ...props
}: ChatProps & { recipientName: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ChatView>("mySanta");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const sendMessage = useMutation(api.santaChat.sendMessage);

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await sendMessage({ ...props, message: draft });
      setDraft("");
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
        if (nextOpen) setView("mySanta");
        setOpen(nextOpen);
      }}
    >
      <SheetTrigger
        ref={trigger}
        render={
          <Button className="relative self-end rounded-full shadow-lg lg:fixed lg:right-[max(1rem,env(safe-area-inset-right))] lg:bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:z-40" />
        }
      >
        <MessageCircleIcon aria-hidden="true" />
        Santa chat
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
              if (nextView === "mySanta" || nextView === "myMatch")
                setView(nextView);
            }}
            className="min-h-0 flex-1 gap-0"
          >
            <TabsList className="mx-4 mb-3 w-auto" aria-label="Conversations">
              <TabsTrigger value="mySanta">Message my Santa</TabsTrigger>
              <TabsTrigger value="myMatch">My match</TabsTrigger>
            </TabsList>
            <TabsContent
              key={view}
              value={view}
              className="flex min-h-0 flex-col"
            >
              <p className="px-4 pb-3 text-sm font-medium">
                {view === "mySanta" ? "Your Secret Santa" : recipientName}
              </p>
              <ChatHistory {...props} view={view} />
              {view === "mySanta" && (
                <form className="space-y-2 border-t p-4" onSubmit={send}>
                  <Textarea
                    aria-label="Message to your Secret Santa"
                    placeholder="Write a message…"
                    value={draft}
                    maxLength={SANTA_CHAT_MESSAGE_LIMIT}
                    readOnly={sending}
                    onChange={(event) => setDraft(event.target.value)}
                    className="max-h-[25dvh] resize-none"
                  />
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error}
                    </p>
                  )}
                  <Button disabled={sending || !draft.trim()} type="submit">
                    {sending ? "Sending…" : "Send"}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}
