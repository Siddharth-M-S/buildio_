"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { useQuery } from "convex/react";

import { GiftIllustration } from "@/components/atoms/festive-art";
import { LetterStamp } from "@/components/atoms/letter-stamp";
import { WishlistLoading } from "@/components/atoms/wishlist-loading";
import { WishItemRow } from "@/components/wish-item-row";

type Participant = { user_id: Id<"users">; username: string };

export function ParticipantWishlistDialog({
  roomCode,
  participant,
  onClose,
}: Readonly<{
  roomCode: string;
  participant: Participant | null;
  onClose: () => void;
}>) {
  const { userToken } = useUserStore();
  const items = useQuery(
    api.secretSanta.getParticipantWishlist,
    participant && userToken
      ? {
          roomCode,
          userToken,
          targetUserId: participant.user_id,
        }
      : "skip",
  );

  return (
    <Dialog
      animated
      open={participant !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="santa-letter flex h-[min(36rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 text-left">
          <DialogTitle className="santa-card-heading min-w-0 wrap-anywhere">
            <LetterStamp />
            {participant ? `${participant.username}'s wishlist 🎁` : "Wishlist"}
          </DialogTitle>
          <DialogDescription>
            Gift ideas shared with everyone in this room.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5" tabIndex={0} aria-label="Wishlist items">
          {!participant || items === undefined ? (
            <WishlistLoading />
          ) : items === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              This wishlist is unavailable. They may have left the room.
            </p>
          ) : items.length === 0 ? (
            <div className="santa-wishlist-empty">
              <GiftIllustration className="mx-auto mb-2 size-16" />
              <p>No wishlist items yet.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <WishItemRow key={item._id} item={item} linkLabel="View" />
              ))}
            </ul>
          )}
        </div>
        <DialogFooter className="shrink-0 border-t p-4" showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
