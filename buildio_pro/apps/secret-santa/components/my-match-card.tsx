"use client";

import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useChangeEmphasis } from "@workspace/ui/hooks/use-change-emphasis";
import { Eye, EyeOff, Gift, Snowflake } from "lucide-react";
import { useState } from "react";

import { RecipientWishlist } from "@/components/recipient-wishlist";

export function MyMatchCard({
  status,
  myRecipientUsername,
}: Readonly<{
  status: "lobby" | "drawn";
  myRecipientUsername?: string;
}>) {
  return (
    <MatchCard
      key={`${status}:${myRecipientUsername ?? ""}`}
      status={status}
      myRecipientUsername={myRecipientUsername}
    />
  );
}

function MatchCard({
  status,
  myRecipientUsername,
}: Readonly<{
  status: "lobby" | "drawn";
  myRecipientUsername?: string;
}>) {
  const [isRecipientVisible, setIsRecipientVisible] = useState(false);
  const isDrawn = status === "drawn";
  const recipient = isDrawn ? myRecipientUsername : undefined;
  const recipientRef = useChangeEmphasis<HTMLSpanElement>(
    recipient ? "assigned" : null,
  );

  return (
    <Card className="border-red-300/50 bg-gradient-to-br from-red-50 to-green-50 dark:border-primary/30 dark:from-red-950/40 dark:to-green-950/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Gift className="size-5" />
          My match 🎁
        </CardTitle>
        <CardDescription>
          Your match is private unless everyone agrees to share the draw with
          the host.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AutoHeight deps={[status, recipient]}>
          {recipient ? (
            <div className="flex flex-col items-start gap-2">
              <p className="text-sm text-muted-foreground">
                You&apos;re the Secret Santa for
              </p>
              <div className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-primary/20 bg-background/70 p-2">
                <Badge
                  ref={recipientRef}
                  variant="default"
                  className="min-w-0 max-w-full rounded-full px-3 py-1 text-lg font-bold capitalize whitespace-normal wrap-anywhere"
                  aria-label={isRecipientVisible ? recipient : "Hidden match"}
                >
                  🎁{" "}
                  <span
                    aria-hidden={!isRecipientVisible}
                    className={
                      isRecipientVisible
                        ? "transition-[filter] duration-200 motion-reduce:transition-none"
                        : "blur-sm select-none"
                    }
                  >
                    {recipient}
                  </span>
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label={
                    isRecipientVisible ? "Hide match name" : "Show match name"
                  }
                  aria-pressed={isRecipientVisible}
                  onClick={() => setIsRecipientVisible((visible) => !visible)}
                >
                  {isRecipientVisible ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Check their wishlist below before you shop!
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Snowflake className="size-4" />
              <p>
                {isDrawn
                  ? "Waiting for your match… ❄️"
                  : "The draw hasn't happened yet — nudge the host! ✨"}
              </p>
            </div>
          )}
          {recipient ? (
            <RecipientWishlist myRecipientUsername={recipient} />
          ) : null}
        </AutoHeight>
      </CardContent>
    </Card>
  );
}
