"use client";

import { getEmojiForUserId } from "@workspace/game-ui/lib/emoji";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { Crown, Eye, X } from "lucide-react";

export function ParticipantCard({
  name,
  emojiId,
  emoji,
  online,
  isHost,
  actionsDisabled,
  onViewWishlist,
  onTransferHost,
  onKick,
}: Readonly<{
  name: string;
  emojiId: string;
  emoji?: string;
  online?: boolean;
  isHost?: boolean;
  actionsDisabled?: boolean;
  onViewWishlist?: () => void;
  onTransferHost?: () => void;
  onKick?: () => void;
}>) {
  return (
    <li className="flex w-full flex-row items-center justify-between gap-2 overflow-hidden py-2">
      <div className="flex min-w-0 flex-row items-center gap-2">
        <div
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full border-2 bg-accent text-base",
            online === true
              ? "border-green-600 dark:border-green-400"
              : online === false
                ? "border-muted-foreground/40"
                : "border-border",
          )}
          title={
            online === undefined ? "Joined" : online ? "Online" : "Offline"
          }
        >
          {emoji ?? getEmojiForUserId(emojiId)}
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <p className="truncate text-xs font-semibold capitalize text-primary">
              {name}
            </p>
            {isHost && (
              <>
                <Crown
                  aria-hidden="true"
                  className="size-3 shrink-0 text-yellow-500 fill-yellow-500"
                />
                <span className="sr-only">Host</span>
              </>
            )}
          </div>
          <span className="sr-only">
            {online === undefined ? "Joined" : online ? "Online" : "Offline"}
          </span>
        </div>
      </div>
      {(onViewWishlist || onTransferHost || onKick) && (
        <div className="flex shrink-0 items-center gap-1">
          {onViewWishlist && (
            <Button
              size="icon-xs"
              variant="outline"
              onClick={onViewWishlist}
              aria-haspopup="dialog"
              aria-label={`View ${name}'s wishlist`}
              title="View wishlist"
            >
              <Eye className="size-3.5" />
            </Button>
          )}
          {onTransferHost && (
            <Button
              size="icon-xs"
              variant="outline"
              onClick={onTransferHost}
              disabled={actionsDisabled}
              aria-label={`Make ${name} host`}
              title={`Make ${name} host`}
            >
              <Crown className="size-3.5" />
            </Button>
          )}
          {onKick && (
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={onKick}
              disabled={actionsDisabled}
              aria-label={`Kick ${name}`}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
