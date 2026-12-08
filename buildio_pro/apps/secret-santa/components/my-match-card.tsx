"use client";

import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Gift className="size-5" />
          My match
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
              <div className="flex w-full min-w-0 items-center justify-between gap-2">
                <span
                  ref={recipientRef}
                  className="min-w-0 max-w-full text-lg font-bold capitalize whitespace-normal wrap-anywhere"
                  aria-label={isRecipientVisible ? recipient : "Hidden match"}
                >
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
                </span>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        aria-label={
                          isRecipientVisible
                            ? "Hide match name"
                            : "Show match name"
                        }
                        aria-pressed={isRecipientVisible}
                        onClick={() =>
                          setIsRecipientVisible((visible) => !visible)
                        }
                      />
                    }
                  >
                    {isRecipientVisible ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    {isRecipientVisible ? "Hide match name" : "Show match name"}
                  </TooltipContent>
                </Tooltip>
              </div>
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
