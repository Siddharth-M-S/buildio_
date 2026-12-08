"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { useQuery } from "convex/react";

import { WishItemRow } from "@/components/wish-item-row";

type Participant = { user_id: Id<"santa_guests">; username: string };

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
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 text-left">
          <DialogTitle className="text-primary">
            {participant ? `${participant.username}'s wishlist 🎁` : "Wishlist"}
          </DialogTitle>
          <DialogDescription>
            Gift ideas shared with everyone in this room.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-5">
          {!participant || items === undefined ? (
            <p role="status" className="text-sm text-muted-foreground">
              Loading wishlist…
            </p>
          ) : items === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              This wishlist is unavailable. They may have left the room.
            </p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No wishlist items yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <WishItemRow key={item._id} item={item} linkLabel="View" />
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
